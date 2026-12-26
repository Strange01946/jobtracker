import os
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from urllib.parse import urlsplit

import httpx
from fastapi import HTTPException
from pydantic import BaseModel

from .job_description import JobDescriptionUnavailable, read_job_postings
from .web_search import search_urls


ASHBY_HOST = "jobs.ashbyhq.com"
POSTING_LIMIT = 5
COMPANY_SUFFIXES = {"inc", "llc", "ltd", "limited", "corp", "corporation"}


class RecentJob(BaseModel):
    title: str
    company: str
    posted_on: date
    source_url: str
    source_host: str


def words(value: str) -> list[str]:
    return re.findall(r"[^\W_]+(?:\+\+|#)?", value.casefold())


def company_words(value: str) -> list[str]:
    tokens = words(value)
    while len(tokens) > 1 and tokens[-1] in COMPANY_SUFFIXES:
        tokens.pop()
    return tokens


def source_url(value: str | None):
    if isinstance(value, str):
        try:
            url = urlsplit(value)
            if url.scheme == "https" and url.hostname and url.username is None and url.port in (None, 443):
                if url.hostname == ASHBY_HOST:
                    return url._replace(path=url.path.rstrip("/"), query="", fragment="")
                return url._replace(fragment="")
        except ValueError:
            pass
    return None


def posted_date(value) -> date | None:
    if isinstance(value, str):
        try:
            return date.fromisoformat(value) if len(value) == 10 else datetime.fromisoformat(value).date()
        except ValueError:
            pass
    return None


def ashby_candidates(client, company, role_terms, job_url, earliest, today):
    tokens = company_words(company)
    link = source_url(job_url)
    hinted_board = link.path.strip("/").split("/")[0] if link and link.hostname == ASHBY_HOST else ""
    boards = dict.fromkeys((hinted_board, "-".join(tokens), "".join(tokens)))
    candidates = []
    found_board = False
    for board in boards:
        if not re.fullmatch(r"[a-zA-Z0-9_-]{1,100}", board):
            continue
        try:
            response = client.get(f"https://api.ashbyhq.com/posting-api/job-board/{board}")
            response.raise_for_status()
            jobs = response.json()
        except (httpx.HTTPError, ValueError):
            continue
        if not isinstance(jobs, dict) or not isinstance(jobs.get("jobs"), list):
            continue
        found_board = True
        for job in jobs["jobs"]:
            if not isinstance(job, dict):
                continue
            title = job.get("title")
            published = posted_date(job.get("publishedAt"))
            url = source_url(job.get("jobUrl"))
            if (job.get("isListed") is True and isinstance(title, str) and role_terms.issubset(words(title))
                    and published and earliest <= published <= today and url and url.hostname == ASHBY_HOST):
                candidates.append((published, url.geturl()))

    candidates.sort(reverse=True)
    return [url for _, url in candidates], found_board


def verified_job(url, company_key, role_terms, earliest, today) -> RecentJob | None:
    try:
        for posting in read_job_postings(url):
            title = posting.get("title")
            organization = posting.get("hiringOrganization")
            name = organization.get("name") if isinstance(organization, dict) else None
            posted = posted_date(posting.get("datePosted"))
            expires = posted_date(posting.get("validThrough"))
            if (isinstance(name, str) and "".join(company_words(name)) == company_key
                    and isinstance(title, str) and role_terms.issubset(words(title))
                    and posted and earliest <= posted <= today and (not expires or expires >= today)):
                return RecentJob(title=title.strip(), company=name.strip(), posted_on=posted,
                                 source_url=url, source_host=urlsplit(url).hostname)
    except JobDescriptionUnavailable:
        pass
    return None


def verify_candidates(candidates, job_url, company, role_terms, earliest, today):
    original = source_url(job_url)
    urls = dict.fromkeys(url.geturl() for candidate in candidates if (url := source_url(candidate)) and url != original)
    company_key = "".join(company_words(company))
    with ThreadPoolExecutor(max_workers=5) as pool:
        pending = [pool.submit(verified_job, url, company_key, role_terms, earliest, today) for url in list(urls)[:10]]
        return [job for future in pending if (job := future.result())]


def find_recent_jobs(company: str, role: str, job_url: str | None) -> list[RecentJob]:
    today = datetime.now(timezone.utc).date()
    earliest = today - timedelta(days=29)
    role_terms = set(words(role))
    if not role_terms or not company_words(company):
        return []

    api_key = os.getenv("BRAVE_SEARCH_API_KEY")
    with httpx.Client(timeout=6.0) as client:
        candidates, sources_available = ashby_candidates(client, company, role_terms, job_url, earliest, today)
        results = verify_candidates(candidates, job_url, company, role_terms, earliest, today)
        if api_key and len(results) < POSTING_LIMIT:
            try:
                candidates = search_urls(client, f'"{company}" "{role}" jobs', api_key, freshness="pm")
                sources_available = True
            except (httpx.HTTPError, ValueError):
                candidates = []
            results.extend(verify_candidates(candidates, job_url, company, role_terms, earliest, today))

    if not sources_available:
        raise HTTPException(status_code=503, detail="Recent postings are unavailable for this company right now.")

    unique = {}
    for job in sorted(results, key=lambda job: job.posted_on, reverse=True):
        unique.setdefault(job.source_url, job)
    return list(unique.values())[:POSTING_LIMIT]

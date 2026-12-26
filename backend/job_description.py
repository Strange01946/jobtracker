import json
import socket
from html.parser import HTMLParser
from ipaddress import ip_address
from time import monotonic

import httpx
from fastapi import HTTPException


MAX_PAGE_BYTES = 2 * 1024 * 1024
MAX_REDIRECTS = 3
FETCH_SECONDS = 12
MANUAL_PASTE = "Could not extract the job description. Please paste it manually."


class JobDescriptionUnavailable(HTTPException):
    def __init__(self, detail: str = MANUAL_PASTE):
        super().__init__(status_code=422, detail=detail)


def public_address(url: httpx.URL) -> str:
    host = url.raw_host.decode("ascii")
    if url.scheme not in ("http", "https") or not host or url.userinfo or "%" in host:
        raise JobDescriptionUnavailable()
    port = 443 if url.scheme == "https" else 80
    if url.port not in (None, port):
        raise JobDescriptionUnavailable()

    addresses = {
        ip_address(info[4][0])
        for info in socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
    }
    for address in addresses:
        if (
            not address.is_global
            or address.is_multicast
            or address.is_reserved
            or (address.version == 6 and (address.ipv4_mapped or address.sixtofour or address.teredo))
        ):
            raise JobDescriptionUnavailable()
    if not addresses:
        raise JobDescriptionUnavailable()
    return str(min(addresses, key=lambda address: (address.version, int(address))))


def fetch_job_html(job_url: str) -> str:
    deadline = monotonic() + FETCH_SECONDS
    try:
        url = httpx.URL(job_url)
        for _ in range(MAX_REDIRECTS + 1):
            # Connect to the checked IP and keep the original hostname for TLS and HTTP.
            address = public_address(url)
            remaining = deadline - monotonic()
            if remaining <= 0:
                raise JobDescriptionUnavailable()

            with httpx.Client(trust_env=False, timeout=min(remaining, 5.0)) as client:
                with client.stream(
                    "GET",
                    url.copy_with(host=address),
                    headers={
                        "Host": url.netloc.decode("ascii"),
                        "Accept": "text/html, application/xhtml+xml",
                        "Accept-Encoding": "identity",
                        "User-Agent": "JobTracker/0.1",
                    },
                    extensions={"sni_hostname": url.raw_host.decode("ascii")},
                ) as response:
                    if response.is_redirect and response.headers.get("location"):
                        url = url.join(response.headers["location"])
                        continue

                    media_type = response.headers.get("content-type", "").split(";", 1)[0].strip().lower()
                    encoding = response.headers.get("content-encoding", "identity").strip().lower()
                    if not response.is_success or media_type not in ("text/html", "application/xhtml+xml"):
                        raise JobDescriptionUnavailable()
                    if encoding != "identity":
                        raise JobDescriptionUnavailable()

                    body = bytearray()
                    for chunk in response.iter_raw():
                        if len(body) + len(chunk) > MAX_PAGE_BYTES or monotonic() >= deadline:
                            raise JobDescriptionUnavailable()
                        body.extend(chunk)
                    return body.decode(response.encoding or "utf-8", errors="replace")
    except (httpx.HTTPError, httpx.InvalidURL, OSError, ValueError, LookupError) as error:
        raise JobDescriptionUnavailable() from error
    raise JobDescriptionUnavailable()


class JobPostingMarkup(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.scripts: list[str] = []
        self.script_parts: list[str] | None = None

    def handle_starttag(self, tag, attrs):
        media_type = dict(attrs).get("type") or ""
        if tag == "script" and media_type.strip().lower() == "application/ld+json":
            self.script_parts = []

    def handle_data(self, data):
        if self.script_parts is not None:
            self.script_parts.append(data)

    def handle_endtag(self, tag):
        if tag == "script" and self.script_parts is not None:
            self.scripts.append("".join(self.script_parts))
            self.script_parts = None


class DescriptionText(HTMLParser):
    block_tags = {"br", "div", "p", "section", "li", "ul", "ol", "h1", "h2", "h3", "h4", "h5", "h6"}
    hidden_tags = {"script", "style"}

    def __init__(self) -> None:
        super().__init__()
        self.parts: list[str] = []
        self.hidden = False

    def handle_starttag(self, tag, attrs):
        if tag in self.hidden_tags:
            self.hidden = True
        elif tag in self.block_tags:
            self.parts.append("\n")

    def handle_endtag(self, tag):
        if tag in self.hidden_tags:
            self.hidden = False
        elif tag in self.block_tags:
            self.parts.append("\n")

    def handle_data(self, data):
        if not self.hidden:
            self.parts.append(data)


def job_postings(data):
    # A posting may be a top-level object, an array item, or a node in @graph.
    pending = [data]
    while pending:
        item = pending.pop()
        if isinstance(item, list):
            pending.extend(item)
        elif isinstance(item, dict):
            types = item.get("@type")
            if not isinstance(types, list):
                types = [types]
            if any(kind in ("JobPosting", "https://schema.org/JobPosting", "http://schema.org/JobPosting") for kind in types):
                yield item
            if "@graph" in item:
                pending.append(item["@graph"])


def read_job_postings(job_url: str):
    markup = JobPostingMarkup()
    markup.feed(fetch_job_html(job_url))
    markup.close()
    for script in markup.scripts:
        try:
            data = json.loads(script)
        except (ValueError, RecursionError):
            continue
        yield from job_postings(data)


def extract_job_description(job_url: str) -> str:
    descriptions = set()
    for posting in read_job_postings(job_url):
        raw_description = posting.get("description")
        if not isinstance(raw_description, str):
            continue
        parser = DescriptionText()
        parser.feed(raw_description)
        parser.close()
        lines = (" ".join(line.split()) for line in "".join(parser.parts).splitlines())
        description = "\n".join(line for line in lines if line)
        if description:
            descriptions.add(description)

    if len(descriptions) != 1:
        raise JobDescriptionUnavailable()
    return descriptions.pop()

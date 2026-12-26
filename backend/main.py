import os
from typing import Annotated

from fastapi import APIRouter, Depends, FastAPI, Form, HTTPException, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, field_validator

from .auth import require_user
from .company_reviews import ReviewSource, find_company_reviews
from .job_description import JobDescriptionUnavailable, extract_job_description
from .match import MatchResult, match_resume
from .recent_jobs import RecentJob, find_recent_jobs
from .resume import extract_resume_text


app = FastAPI(title="Job Tracker API")
allowed_origins = os.getenv("ANALYSIS_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip().rstrip("/") for origin in allowed_origins.split(",") if origin.strip()],
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)
analysis = APIRouter(prefix="/analysis", dependencies=[Depends(require_user)])
MAX_MATCH_TEXT_LENGTH = 20_000
MAX_JOB_URL_LENGTH = 4096


class AnalysisInput(BaseModel):
    resume_text: str
    job_description: str

    @field_validator("resume_text", "job_description")
    @classmethod
    def require_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Field must not be blank.")
        return value


class MatchInput(AnalysisInput):
    resume_text: str = Field(max_length=MAX_MATCH_TEXT_LENGTH)
    job_description: str = Field(max_length=MAX_MATCH_TEXT_LENGTH)


class JobDescriptionInput(BaseModel):
    job_url: str = Field(min_length=1, max_length=MAX_JOB_URL_LENGTH)


class ApplicationContextInput(BaseModel):
    company: str = Field(min_length=1, max_length=80, pattern=r"\S")
    role: str = Field(min_length=1, max_length=100, pattern=r"\S")


class RecentJobsInput(ApplicationContextInput):
    job_url: str | None = Field(default=None, max_length=MAX_JOB_URL_LENGTH)


@app.exception_handler(RequestValidationError)
async def validation_error(_request: Request, error: RequestValidationError) -> JSONResponse:
    # Keep submitted resume and job description text out of error responses.
    details = [
        {"loc": item["loc"], "msg": item["msg"], "type": item["type"]}
        for item in error.errors()
    ]
    return JSONResponse(status_code=422, content={"detail": details})


@app.exception_handler(JobDescriptionUnavailable)
async def job_description_unavailable(_request: Request, error: JobDescriptionUnavailable) -> JSONResponse:
    return JSONResponse(
        status_code=error.status_code,
        content={"detail": error.detail, "code": "job_description_unavailable"},
    )


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@analysis.post("/validate")
def validate_analysis(_payload: AnalysisInput) -> dict[str, str]:
    return {"status": "valid"}


@analysis.post("/match")
def analyze_match(payload: MatchInput) -> MatchResult:
    return match_resume(payload.resume_text, payload.job_description)


@analysis.post("/resume-text")
def resume_text(file: UploadFile) -> dict[str, str]:
    return {"resume_text": extract_resume_text(file)}


@analysis.post("/match-resume")
def analyze_resume_pdf(
    file: UploadFile,
    job_description: Annotated[str | None, Form(max_length=MAX_MATCH_TEXT_LENGTH)] = None,
    job_url: Annotated[str | None, Form(max_length=MAX_JOB_URL_LENGTH)] = None,
    company: Annotated[str | None, Form()] = None,
    role: Annotated[str | None, Form()] = None,
) -> MatchResult:
    description = (job_description or "").strip()
    url = (job_url or "").strip()
    if not description and not url:
        raise HTTPException(status_code=422, detail="Provide a job link or paste the job description.")

    text = extract_resume_text(file)
    if len(text) > MAX_MATCH_TEXT_LENGTH:
        raise HTTPException(
            status_code=422,
            detail=f"Extracted resume text exceeds {MAX_MATCH_TEXT_LENGTH:,} characters. Upload a shorter resume.",
        )
    if not description:
        description = extract_job_description(url)
        if len(description) > MAX_MATCH_TEXT_LENGTH:
            raise JobDescriptionUnavailable(
                detail=f"The linked job description exceeds {MAX_MATCH_TEXT_LENGTH:,} characters. Paste a shorter version to continue.",
            )
    return match_resume(text, description, company=company, role=role)


@analysis.post("/job-description")
def job_description_from_url(payload: JobDescriptionInput) -> dict[str, str]:
    return {"job_description": extract_job_description(payload.job_url)}


@analysis.post("/recent-jobs")
def recent_jobs(payload: RecentJobsInput) -> list[RecentJob]:
    return find_recent_jobs(payload.company.strip(), payload.role.strip(), payload.job_url)


@analysis.post("/company-reviews")
def company_reviews(payload: ApplicationContextInput) -> list[ReviewSource]:
    return find_company_reviews(payload.company.strip(), payload.role.strip())


app.include_router(analysis)

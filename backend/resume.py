from io import BytesIO

from fastapi import HTTPException, UploadFile
from pypdf import PdfReader
from pypdf.errors import PyPdfError


MAX_PDF_BYTES = 5 * 1024 * 1024


def extract_resume_text(file: UploadFile) -> str:
    contents = file.file.read(MAX_PDF_BYTES + 1)
    if len(contents) > MAX_PDF_BYTES:
        raise HTTPException(status_code=413, detail="Upload a PDF no larger than 5 MB.")
    if not contents.startswith(b"%PDF-"):
        raise HTTPException(status_code=415, detail="Upload a valid PDF file.")

    try:
        reader = PdfReader(BytesIO(contents))
        if reader.is_encrypted:
            raise HTTPException(status_code=422, detail="This PDF is encrypted. Upload an unlocked copy.")
        pages = [(page.extract_text() or "").strip() for page in reader.pages]
    except (PyPdfError, ValueError) as error:
        raise HTTPException(status_code=422, detail="This PDF could not be read. Upload a readable PDF.") from error

    text = "\n\n".join(page for page in pages if page)
    if not text:
        raise HTTPException(
            status_code=422,
            detail="No selectable text was found. If this is a scanned PDF, run OCR or upload a text-based PDF.",
        )
    return text

import asyncio
import io
import os
import time
from typing import Annotated

import fitz
import pytesseract
import requests
from fastapi import Depends, FastAPI, File, Header, HTTPException, Query, UploadFile
from PIL import Image

app = FastAPI(title="LectureLoop Processing Service", version="1.0.0")
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_MB", "50")) * 1024 * 1024


def verify_service_secret(x_processing_secret: Annotated[str | None, Header()] = None) -> None:
    expected = os.getenv("PROCESSING_SHARED_SECRET", "")
    if not expected or x_processing_secret is None or not __import__("hmac").compare_digest(expected, x_processing_secret):
        raise HTTPException(status_code=401, detail="Invalid processing-service credential.")


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/process-lecture", dependencies=[Depends(verify_service_secret)])
async def process_lecture(
    file: UploadFile = File(...),
    file_type: str = Query(..., alias="fileType"),
):
    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="The lecture file exceeds the configured upload limit.")
    if not data:
        raise HTTPException(status_code=400, detail="The uploaded lecture file is empty.")

    started_at = time.monotonic()
    if file_type == "pdf":
        text = await asyncio.to_thread(extract_pdf_text, data)
        source = "pdf"
    elif file_type == "audio":
        text = await asyncio.to_thread(transcribe_audio, data, file.filename or "lecture-audio")
        source = "audio"
    else:
        raise HTTPException(status_code=400, detail="fileType must be pdf or audio.")

    normalized = "\n".join(line.strip() for line in text.splitlines() if line.strip())
    if len(normalized) < 40:
        raise HTTPException(status_code=422, detail="No usable lecture text was extracted. Check the PDF, OCR installation, or transcription service.")
    return {"text": normalized[:120000], "source": source, "characters": len(normalized), "processingSeconds": round(time.monotonic() - started_at, 2)}


def extract_pdf_text(data: bytes) -> str:
    try:
        document = fitz.open(stream=data, filetype="pdf")
    except Exception as error:
        raise HTTPException(status_code=422, detail="This PDF could not be opened.") from error

    pages = []
    try:
        for page in document:
            page_text = page.get_text("text").strip()
            if len(page_text) < 40:
                try:
                    pixmap = page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
                    image = Image.open(io.BytesIO(pixmap.tobytes("png")))
                    ocr_text = pytesseract.image_to_string(image, lang="eng").strip()
                    page_text = ocr_text or page_text
                except pytesseract.TesseractNotFoundError as error:
                    if not page_text:
                        raise HTTPException(status_code=503, detail="This scanned PDF needs Tesseract OCR. Install Tesseract or configure a PDF with selectable text.") from error
            if page_text:
                pages.append(page_text)
    finally:
        document.close()
    return "\n\n".join(pages)


def transcribe_audio(data: bytes, filename: str) -> str:
    endpoint = os.getenv("WHISPER_API_URL", "").strip()
    api_key = os.getenv("WHISPER_API_KEY", "").strip()
    if not endpoint or not api_key:
        raise HTTPException(status_code=503, detail="Audio transcription is not configured. Set WHISPER_API_URL and WHISPER_API_KEY.")
    try:
        response = requests.post(
            endpoint,
            headers={"Authorization": f"Bearer {api_key}"},
            files={"file": (filename, data, "application/octet-stream")},
            data={"model": "whisper-1", "response_format": "json"},
            timeout=(10, 300),
        )
        response.raise_for_status()
        payload = response.json()
    except requests.Timeout as error:
        raise HTTPException(status_code=504, detail="The transcription service timed out. Try a shorter recording.") from error
    except requests.RequestException as error:
        raise HTTPException(status_code=502, detail="The transcription service could not process this recording. Check its URL and credentials.") from error
    except ValueError as error:
        raise HTTPException(status_code=502, detail="The transcription service returned invalid JSON.") from error
    transcript = payload.get("text")
    if not isinstance(transcript, str) or not transcript.strip():
        raise HTTPException(status_code=422, detail="The transcription service returned no transcript text.")
    return transcript

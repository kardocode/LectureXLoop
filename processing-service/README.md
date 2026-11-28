# LectureLoop processing service

FastAPI accepts an authenticated multipart upload from n8n, extracts selectable PDF text with PyMuPDF, falls back to Tesseract OCR for scanned pages, and transcribes audio through a configured Whisper-compatible endpoint. It never keeps uploads on disk or persists lecture content to a database.

The Docker image installs English Tesseract. `WHISPER_API_URL` and `WHISPER_API_KEY` must point to an endpoint that accepts an OpenAI-compatible transcription request (`multipart file`, `model=whisper-1`, JSON response containing `text`). Missing credentials return an explicit 503.

See the root [README](../README.md) for setup and workflow configuration. For local Python development, install `requirements.txt`, set `PROCESSING_SHARED_SECRET`, then run `uvicorn app:app --reload --port 8000` from this directory.

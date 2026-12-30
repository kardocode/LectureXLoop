# LectureLoop

LectureLoop is a full-stack learning platform that turns lecture PDFs and audio recordings into structured study material. Upload a lecture and the app generates a summary, key concepts, flashcards, and a quiz, then tracks quiz performance and schedules spaced revisions.

[![Watch the LectureLoop project demo](https://img.youtube.com/vi/FpWeF2Zzejo/maxresdefault.jpg)](https://youtu.be/FpWeF2Zzejo)

## Table of Contents

- [Features](#features)
- [Project Screenshots](#project-screenshots)
- [Technology Stack](#technology-stack)
- [How It Works](#how-it-works)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [n8n and AI Configuration](#n8n-and-ai-configuration)
- [Telegram Revision Reminders](#telegram-revision-reminders)
- [Running Tests](#running-tests)
- [Postman Collection](#postman-collection)
- [API Reference](#api-reference)
- [Project Structure](#project-structure)
- [Storage and Limitations](#storage-and-limitations)

## Features

- **Lecture uploads:** accepts PDF, MP3, and WAV files.
- **AI-generated study material:** summaries, key concepts, flashcards, topics, and quizzes.
- **Active recall:** reveal flashcard answers and complete generated quizzes.
- **Topic mastery:** quiz attempts update mastery and weak-topic reporting.
- **Spaced repetition:** SM-2-style review scheduling tracks due and upcoming revisions.
- **Progress dashboard:** lecture counts, quiz activity, averages, recent lectures, and study suggestions.
- **Telegram reminders:** optional n8n workflow for scheduled revision notifications.
- **Owned data:** lecture, quiz, settings, and revision data is restricted to the authenticated student.
- **Transparent processing:** the app displays real processing state and reports workflow failures.

## Project Screenshots

### Student dashboard

![LectureLoop dashboard](project-images/Screenshot%202026-12-30%20130603.png)

The dashboard provides study progress, upcoming revisions, quiz averages, and recently uploaded lectures.

### Lecture summary and key concepts

![Lecture summary and key concepts](project-images/Screenshot%202026-12-30%20133055.png)

Completed lectures display generated summaries, key concepts, topics, and flashcards.

### Flashcards

![LectureLoop flashcards](project-images/Screenshot%202026-12-30%20133112.png)

Students can reveal answers individually and start a lecture quiz when they are ready.

### Interactive quiz

![LectureLoop quiz](project-images/Screenshot%202026-12-30%20133121.png)

The quiz interface tracks progress and lets students move through all questions before submitting.

### Quiz results

![LectureLoop quiz results](project-images/Screenshot%202026-12-30%20133237.png)

After submission, LectureLoop shows the score, explanations, correct answers, and associated topics.

### n8n lecture workflow

![LectureLoop n8n workflow](project-images/Screenshot%202026-12-14%20183406.png)

n8n receives uploads, extracts document content, calls the AI model, structures the generated result, and sends it back to the Express API.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, Vite, JavaScript, Tailwind CSS v4, React Router, Axios |
| Backend | Node.js, Express, Mongoose, MongoDB, JWT, bcryptjs, Multer |
| Processing | Python, FastAPI, PyMuPDF, Tesseract OCR |
| Automation | n8n, Docker Compose |
| Revision | SM-2-style scheduling, Telegram Bot API |

Repository layout:

```text
client/              React and Vite client
server/              Express API and MongoDB models
processing-service/  PDF/OCR and processing API
n8n/                 Docker Compose and workflow definitions
postman/             Postman API collection
project-images/      README screenshots
```

## How It Works

1. A student registers or logs in and uploads a PDF or audio lecture.
2. Express stores the uploaded file locally and creates a lecture processing record.
3. The API sends the lecture to the n8n production webhook.
4. n8n retrieves the file through an authenticated internal endpoint.
5. FastAPI extracts PDF text or OCR data and provides audio transcription support.
6. n8n generates structured study material through the configured AI model.
7. Express validates the result, stores the study material, and creates initial review schedules.
8. The student reads summaries and flashcards, completes quizzes, and reviews due topics.

## Prerequisites

- Node.js 20.19 or newer (22.12+ recommended)
- npm
- MongoDB Atlas or local MongoDB
- Docker Desktop with Docker Compose
- An OpenAI-compatible API credential for n8n
- Optional Whisper-compatible transcription endpoint
- Optional Telegram bot credential

## Quick Start

### 1. Configure the server

From the repository root:

```powershell
Copy-Item server/.env.example server/.env
```

Set `MONGO_URI` to a MongoDB Atlas connection string or use:

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/lectureloop
```

To start MongoDB in Docker:

```powershell
docker run --name lectureloop-mongodb -d -p 27017:27017 mongo:8
```

Generate separate secret values for `JWT_SECRET`, `N8N_SHARED_SECRET`, `N8N_CALLBACK_SECRET`, and `N8N_PROCESSING_SECRET`:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Keep `N8N_WEBHOOK_URL` pointed at:

```dotenv
N8N_WEBHOOK_URL=http://localhost:5678/webhook/lecture-processing
```

Use `API_PUBLIC_URL=http://host.docker.internal:3000` so n8n containers can reach the host-running Express API.

### 2. Install dependencies

```powershell
npm install
npm --prefix server install
npm --prefix client install
```

### 3. Start the application

```powershell
npm run dev
```

Open:

- Client: http://localhost:5173
- API: http://localhost:3000
- Health check: http://localhost:3000/health

If MongoDB is unreachable, the API exits and reports the connection error instead of starting in fake-data mode.

Useful commands:

```powershell
npm run build
npm test
npm --prefix server run test:workflow
```

## n8n and AI Configuration

### Start n8n

```powershell
Copy-Item n8n/.env.example n8n/.env
Set-Location n8n
docker compose --env-file .env up --build -d
Set-Location ..
```

Set unique values in `n8n/.env` for:

- `N8N_ENCRYPTION_KEY`
- `N8N_SHARED_SECRET`
- `N8N_CALLBACK_SECRET`
- `N8N_PROCESSING_SECRET`

The integration secret values must match `server/.env`.

Open the n8n editor at http://localhost:5678, complete local owner setup, and import:

- `n8n/workflows/lecture-processing.json`
- `n8n/workflows/spaced-repetition-telegram.json`

### Configure credentials

1. Create an n8n **HTTP Header Auth** credential named `LectureLoop Webhook Header`.
2. Set the header name to `x-lectureloop-secret` and use `N8N_SHARED_SECRET` as the value.
3. Select this credential on the lecture-processing webhook nodes.
4. Add an **OpenAI API** credential and select it on the AI model nodes.
5. Activate the lecture-processing workflow after saving the credentials.

For audio uploads, set `WHISPER_API_URL` and `WHISPER_API_KEY` in `n8n/.env` to an OpenAI-compatible Whisper endpoint. Audio processing cannot succeed until a valid transcription configuration is provided.

The Express upload endpoint acknowledges an upload immediately, then n8n retrieves the file, processes it, creates the study material, and posts the result back to Express. Failed runs can be inspected in n8n under **Executions**.

## Telegram Revision Reminders

1. Open Telegram and create a bot with **@BotFather**.
2. Copy the bot token into an n8n Telegram API credential.
3. Start a private chat with the bot and send `/start`.
4. Obtain the numeric chat ID and save it in LectureLoop Settings.
5. Activate the `spaced-repetition-telegram` workflow.

The reminder workflow checks due topics and sends scheduled prompts through Telegram. A stored chat ID does not guarantee message delivery; the bot must also have a conversation started by the student.

## Running Tests

Run the API tests from the repository root:

```powershell
npm test
```

To test the n8n upload workflow:

```powershell
npm --prefix server run test:workflow
```

The workflow test requires n8n to be running, the test webhook to be configured, and matching test-header secrets in `server/.env`.

## Postman Collection

Import `postman/LectureLoop.postman_collection.json`.

1. Run **Register** or **Login** first.
2. The Login request saves the bearer token in the collection variable.
3. Use a real local PDF or MP3/WAV file for Upload.
4. Copy returned IDs into the collection variables for lecture, quiz, and revision requests.

Protected n8n internal routes are intentionally excluded from the collection. Do not export integration secrets into shared Postman files.

## API Reference

All JSON responses use:

- Success: `{ "success": true, "data": ... }`
- Error: `{ "success": false, "error": { "code": "...", "message": "...", "fields": ... } }`

Most user routes require `Authorization: Bearer <token>`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account and return a JWT |
| POST | `/api/auth/login` | Verify credentials and return a JWT |
| GET | `/api/auth/me` | Load the current account |
| GET | `/api/dashboard/stats` | Load dashboard counts and progress |
| POST | `/api/lectures/upload` | Upload a PDF, MP3, or WAV lecture |
| GET | `/api/lectures` | List lectures owned by the current student |
| GET | `/api/lectures/:id` | Load a lecture and processing state |
| DELETE | `/api/lectures/:id` | Delete a lecture and its generated records |
| GET | `/api/lectures/:id/material` | Load summary, concepts, flashcards, and topics |
| GET | `/api/lectures/:id/quiz` | Load quiz questions without correct answers |
| POST | `/api/lectures/:id/quiz/submit` | Submit answers and update mastery |
| GET | `/api/quiz/attempts` | Load quiz history |
| GET | `/api/revision/due` | Load due topics |
| GET | `/api/revision/upcoming` | Load future review topics |
| POST | `/api/revision/:id/complete` | Complete a review with a 0–5 quality score |
| PATCH | `/api/settings/profile` | Update profile information |
| PATCH | `/api/settings/telegram` | Save or remove a Telegram chat ID |

## Project Structure

```text
LectureLoop
├── client/                  React frontend
├── server/
│   ├── controllers/         HTTP request handlers
│   ├── models/              Mongoose data models
│   ├── routes/              Express route definitions
│   ├── middleware/          Auth, ownership, validation, uploads
│   ├── tests/               API tests
│   └── uploads/             Local uploaded files
├── processing-service/      FastAPI PDF/OCR processor
├── n8n/
│   ├── compose.yaml
│   └── workflows/
├── postman/                 API collection
└── project-images/          Project screenshots
```

## Storage and Limitations

- Uploaded file bytes are stored in `server/uploads/`; MongoDB stores metadata and generated text.
- Scanned PDFs are processed with English Tesseract OCR. Handwritten or poor-quality scans may return little text.
- AI generation requires an n8n credential and external AI API access.
- Audio transcription requires a configured Whisper-compatible endpoint.
- The default setup uses local disk storage and local Docker services.
- Keep n8n private and use unique secrets. Add HTTPS, managed storage, backups, and production access controls before public deployment.
- Quiz scoring and SM-2 updates are backed by Express. Telegram delivery requires a valid chat ID and started bot conversation.

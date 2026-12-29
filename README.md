# LectureLoop

LectureLoop turns lecture slides and recordings into notes, active-recall flashcards, and quizzes. Quiz attempts update topic mastery and SM-2-style revision dates. The client and Express API run locally; PDFs, audio, AI calls, and Telegram reminders are orchestrated through n8n. Uploaded files stay on local disk and are not stored in MongoDB.

## Stack and layout

- `client/`: React 19, Vite, JavaScript, Tailwind CSS v4, React Router, Axios, Lucide React
- `server/`: Node.js, Express, Mongoose, MongoDB, bcryptjs, JWT, Multer
- `processing-service/`: FastAPI, PyMuPDF, Tesseract OCR, Whisper-compatible transcription
- `n8n/`: Docker Compose and two importable workflows

- `postman/`: API collection

The code is under `lectureloop/` so the repository's hidden IDE metadata remains untouched.

## Prerequisites

- Node.js 20.19+ (22.12+ recommended; tested with Node 24) and npm
- MongoDB Atlas **or** local MongoDB
- Docker Desktop with Compose for n8n and the processing service
- An OpenAI API key added to an n8n credential to generate study material
- Optional Whisper-compatible transcription API URL and key for audio
- Optional Telegram bot credential for revision messages

The app starts without AI or Telegram credentials. Missing workflow/transcription configuration is reported as a processing error; LectureLoop never creates placeholder study material.

## 1. Configure MongoDB and the API

From the `lectureloop/` folder:

```powershell
Copy-Item server/.env.example server/.env
```

Set `MONGO_URI` to your Atlas connection string, or keep `mongodb://127.0.0.1:27017/lectureloop` if MongoDB is installed locally. To run a local database in Docker instead:

```powershell
docker run --name lectureloop-mongodb -d -p 27017:27017 mongo:8
```

In `server/.env`, replace the JWT and three integration-secret placeholders with long, unique random values. For example, generate one in PowerShell:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Use a different value for each of `JWT_SECRET`, `N8N_SHARED_SECRET`, `N8N_CALLBACK_SECRET`, and `N8N_PROCESSING_SECRET`. Leave `N8N_WEBHOOK_URL` set to `http://localhost:5678/webhook/lecture-processing` for Docker Compose. `API_PUBLIC_URL=http://host.docker.internal:3000` lets the n8n container call the host-running Express app. `UPLOAD_DIR` defaults to `./uploads` under the `server/` process working directory.

## 2. Install and start

From `lectureloop/`:

```powershell
npm install
npm --prefix server install
npm --prefix client install
npm run dev
```

The Vite client is at [http://localhost:5173](http://localhost:5173) and Express is at [http://localhost:3000](http://localhost:3000). Verify the API at [http://localhost:3000/health](http://localhost:3000/health). If MongoDB is unreachable, the API exits and prints the connection error rather than starting in a fake-data mode.

Other commands:

```powershell
npm run build
npm test
npm --prefix server run test:workflow
```

The workflow test command requires n8n to be running and its test webhook URL and header secret to be configured in `server/.env`.

## 3. Start n8n and the lecture processor

### n8n agent workflow

![LectureLoop n8n agent workflow](project-images/Screenshot%202026-12-14%20183406.png)

Copy and configure the Compose environment file:

```powershell
Copy-Item n8n/.env.example n8n/.env
```

Set unique values for `N8N_ENCRYPTION_KEY`, `N8N_SHARED_SECRET`, `N8N_CALLBACK_SECRET`, and `N8N_PROCESSING_SECRET`. The last three must match the correspondingly named values in `server/.env`. If you enable audio uploads, set `WHISPER_API_URL` and `WHISPER_API_KEY` in `n8n/.env` to an OpenAI-compatible Whisper transcription endpoint. You can leave them blank for PDF-only use.

Start both containers:

```powershell
Set-Location n8n
docker compose --env-file .env up --build -d
Set-Location ..
```

Open the n8n editor at [http://localhost:5678](http://localhost:5678), finish its local owner-account setup, then import the workflow files:

- `n8n/workflows/lecture-processing.json`
- `n8n/workflows/spaced-repetition-telegram.json`

### Configure workflow credentials

1. Create an n8n **HTTP Header Auth** credential named `LectureLoop Webhook Header`. Header name: `x-lectureloop-secret`; value: the `N8N_SHARED_SECRET` from both environment files. Select it on both Lecture Request webhook nodes (main and test).
2. Add an **OpenAI API** credential with your own API key, select it on the workflow's OpenAI Chat Model node, and save the workflow.
3. For Telegram reminders, create a Telegram bot (steps below), add a **Telegram API** credential with the BotFather token, select it on the Telegram node, and save.
4. Both workflows use environment expressions for the server-side callback and processor secrets. The Compose file enables n8n environment access for its own workflows. Keep the editor local/private and import only trusted workflows; do not expose it publicly without appropriate authentication and deployment hardening.
5. Activate the lecture-processing workflow after credentials are selected. Activate the scheduled reminder workflow only after selecting Telegram credentials and confirming the callback secrets match.

The Express upload endpoint calls the n8n production webhook. n8n acknowledges immediately; it then retrieves the file through an authenticated internal endpoint, hands it to FastAPI, creates material using the n8n OpenAI Chat Model / Structured Output Parser nodes, and posts the material to Express. Express validates the result, stores `StudyMaterial`, marks the `Lecture` completed, and creates initial due review schedules. Workflow callbacks and file retrieval use separate shared secrets. n8n never gets direct MongoDB credentials.

To locate a failed run, open the n8n Executions panel. Express also records a safe processing error on the lecture; the lecture detail page polls until it completes or fails.

## 4. Telegram setup

1. In Telegram, open **@BotFather**, send `/newbot`, follow the prompts, and copy the bot token.
2. In n8n, create a Telegram API credential using that token.
3. Start a private chat with your bot and send `/start`. Telegram does not allow a bot to initiate a private conversation before the student starts it.
4. Obtain the numeric chat ID using a trusted Telegram bot update viewer or the bot's `getUpdates` response; store it in LectureLoop Settings. Treat it as private account data.
5. Activate the Spaced Repetition and Telegram workflow. It checks due topics each day at 15:00 in `TZ`, selects a stored flashcard question, sends the prompt, and records delivery status through the protected Express callback.
6. Completing the lecture quiz records the result and schedules the topic's next review using the SM-2 helper. The Telegram chat ID being saved does not mean message delivery has been verified.

## 5. Workflow test and harmless sample

The processing workflow includes three entry points: the authenticated production upload webhook, an authenticated text-only test webhook, and a manual trigger containing harmless learning-science sample text. The sample path still runs through the OpenAI Chat Model and structured parser but returns its generated result without writing a lecture or material to MongoDB.

To run the sample through the test webhook, make sure n8n is running, configure the `Lecture Test Request` webhook's Header Auth credential, and set this in `server/.env`:

```dotenv
N8N_TEST_WEBHOOK_URL=http://localhost:5678/webhook/lecture-processing-test
```

Then run:

```powershell
npm --prefix server run test:workflow
```

Or open the workflow in n8n and run **Manual Sample Trigger**. No audio, user lecture, or database record is involved. Both paths still need an OpenAI n8n credential. If absent, n8n reports a credential error instead of returning fabricated study material.

## 6. Verify that data is saved and displayed

1. Register a student in the client. Confirm that `GET /api/auth/me` returns a user with no password hash.
2. Upload a text-based PDF (or configured audio file). The API returns `202` and a lecture ID; the detail page shows its actual status while polling.
3. After n8n finishes, open the lecture detail page. It reloads summary, key points, topics, and flashcards from Express.
4. In MongoDB Compass or `mongosh`, inspect the `lectureloop` database and `lectures`, `studymaterials`, `quizattempts`, `topicmasteries`, and `reviewschedules` collections. `studymaterials` is unique per lecture; uploaded file bytes remain under `server/uploads/`.
5. Open **Start lecture quiz**, answer each question, and submit. Confirm score, percentage, explanations, quiz attempt, topic mastery, and next review date. The UI does not reveal correct answers before the submission response.
6. Check **Revision** for due and upcoming topics. Save a Telegram chat ID, activate the reminder workflow, and inspect both n8n execution output and `reviewschedules.deliveryStatus`.

## 7. Postman

Import `postman/LectureLoop.postman_collection.json`. Run **Register** or **Login** first; the Login request saves the returned bearer token in the collection variable. For Upload, choose a real local PDF/MP3/WAV file in Postman. Copy a lecture ID from the List response to the `lectureId` variable. Use all quiz question IDs from Get quiz in Submit quiz, with selected answer indexes `0`–`3`. Copy a schedule ID from Revision Due to `reviewId` before completing it.

The collection deliberately excludes protected n8n internal routes. Do not add secrets to exported Postman files.

## API reference

All JSON responses use `{ success: true, data: ... }` or `{ success: false, error: { code, message, fields? } }`. User routes require `Authorization: Bearer <token>`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create account and return JWT |
| POST | `/api/auth/login` | Verify password and return JWT |
| GET | `/api/auth/me` | Load current account |
| GET | `/api/dashboard/stats` | Real counts, average, due topics, recent lectures |
| POST | `/api/lectures/upload` | Authenticated PDF/MP3/WAV upload; returns `202` |
| GET | `/api/lectures` | Owned lectures |
| GET | `/api/lectures/:id` | Owned lecture and processing state |
| DELETE | `/api/lectures/:id` | Delete owned lecture, material, attempts, and schedules |
| GET | `/api/lectures/:id/material` | Owned summary, concepts, flashcards, topics |
| GET | `/api/lectures/:id/quiz` | Quiz questions without correct answers |
| POST | `/api/lectures/:id/quiz/submit` | Record attempt and update mastery/schedule |
| GET | `/api/quiz/attempts` | Current student's quiz history |
| GET | `/api/revision/due` | Due topics and weak-topic list |
| GET | `/api/revision/upcoming` | Future review topics |
| POST | `/api/revision/:id/complete` | Complete review using a 0–5 quality score |
| PATCH | `/api/settings/profile` | Update name and email |
| PATCH | `/api/settings/telegram` | Save/remove Telegram chat ID |

Protected n8n-only endpoints are under `/api/internal` and require `x-lectureloop-secret`. They are intentionally absent from the public API table.

## Notes and limitations

- Scanned PDFs are OCRed with English Tesseract in the Docker image. Handwritten or very poor scans may produce little text; that failure is surfaced to the student.
- Audio transcription is not bundled as a hosted speech-recognition service. Configure a Whisper-compatible endpoint and credentials; otherwise audio processing returns a clear configuration error.
- AI generation is an external n8n/OpenAI call. API credentials belong in n8n credentials and environment files only, never in frontend variables or source control.
- The Compose file pins integration secrets through `.env`; use unique values and keep n8n editor private. For production, also add HTTPS, stronger session/token handling, managed file storage, backup/retention rules, and trusted n8n user access.
- Files are local disk development storage. Removing the upload folder removes originals; MongoDB contains only file path/metadata and generated text.
- Quiz scoring and SM-2 schedule updates are API-backed. Telegram reminders are sent only for accounts with a stored chat ID, and bot users must start a conversation first.

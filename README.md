# VoiceTask AI — Week 4 Project

> **12 Weeks AI Sprint · Week 4**
> Voice-powered task extraction with AI routing and Kanban display.

## What It Does

Speak a voice note like _"Set up the AWS pipeline — Peter should handle the backend. I need to fix the login bug by Thursday. Actually buy coffee beans too."_ and the system will:

1. **Transcribe** the audio using Whisper-large-v3 via Groq (< 2 seconds)
2. **Extract** all tasks using Llama-3-70b-versatile
3. **Route** them into three categories via LangGraph: Work / Delegated / Personal
4. **Display** a Kanban board with task cards + drafted emails for delegated tasks

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS |
| Audio | Web Audio API (MediaRecorder) |
| Backend | Python / Flask |
| Transcription | Whisper-large-v3 (via Groq) |
| Orchestration | LangGraph |
| LLM | Llama-3-70b-versatile (via Groq) |

---

## Project Structure

```
voice-task-ai/
├── backend/
│   ├── app.py              # Flask API server
│   ├── requirements.txt
│   ├── .env.example
│   └── graph/
│       ├── __init__.py
│       ├── state.py        # TypedDict state schema
│       ├── nodes.py        # LangGraph nodes (transcribe, extract, format)
│       └── workflow.py     # Graph assembly
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── hooks/
        │   └── useAudioRecorder.js
        └── components/
            ├── AudioInput.jsx
            ├── KanbanBoard.jsx
            ├── TaskCard.jsx
            ├── TranscriptPanel.jsx
            └── ProcessingOverlay.jsx
```

---

## Setup

### 1. Get a Groq API Key

Sign up at [console.groq.com](https://console.groq.com) — free tier is sufficient.

### 2. Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env       # Then add your GROQ_API_KEY
python app.py
```

Backend runs at `http://localhost:5000`

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`

---

## Usage

1. Open `http://localhost:5173`
2. Choose **Record Voice** or **Upload File**
3. Speak or upload an audio note describing tasks (mention names for delegation!)
4. Click **Extract Tasks →**
5. View your Kanban board with task cards and email drafts

### Example Voice Note

> "I need to finish the dashboard by Friday. Tell Sarah to write the API docs — she should be done by end of week. Also remind Mike about the deployment pipeline. Oh and I need to pick up groceries and call the dentist."

---

## LangGraph Architecture

```
START
  └─→ transcribe_node  (Whisper-large-v3 via Groq)
        └─→ extract_node  (Llama-3-70b: single-pass JSON extraction)
              └─→ format_node  (fan-out: IDs + email drafting)
                    └─→ END
```

Routing logic: Python-only (no LLM cost), based on `category` field in extracted JSON.

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/process` | Process audio file → returns transcript + tasks |

### POST `/api/process`

**Request:** `multipart/form-data` with `audio` file field  
**Response:**
```json
{
  "transcript": "...",
  "tasks": [
    {
      "id": "abc12345",
      "title": "Finish dashboard",
      "description": "Complete the dashboard before Friday deadline",
      "category": "work",
      "assignee": null,
      "priority": "high",
      "deadline": "Friday",
      "drafted_email": null
    }
  ]
}
```

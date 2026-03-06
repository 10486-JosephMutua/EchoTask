"""
Voice Task AI - Backend
Flask + LangGraph + Groq (Whisper-large-v3 + Llama-3.3-70b)
"""

import os, json, logging, tempfile, operator
from pathlib import Path
from typing import TypedDict, List, Optional, Annotated

from flask import Flask, request, jsonify
from flask_cors import CORS
from groq import Groq
from langgraph.graph import StateGraph, END
from dotenv import load_dotenv

# Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("voice-task-ai")

load_dotenv()
app = Flask(__name__)
CORS(app)

groq_client = Groq(api_key=os.environ.get("GROQ_API_KEY"))


class Task(TypedDict):
    id: str
    title: str
    description: str
    assignee: Optional[str]
    category: str       # work | personal | delegated
    priority: str       # high | medium | low
    deadline: Optional[str]


class Email(TypedDict):
    to: str
    subject: str
    body: str
    task_ref: str


class AgentState(TypedDict):
    audio_path: str
    transcript: str
    cleaned_transcript: str
    tasks: Annotated[List[Task], operator.add]
    emails: Annotated[List[Email], operator.add]
    error: Optional[str]


def transcribe_audio(state: AgentState) -> AgentState:
    logger.info("[NODE:TRANSCRIBE] Starting Whisper-large-v3 transcription")
    try:
        with open(state["audio_path"], "rb") as f:
            result = groq_client.audio.transcriptions.create(
                file=f, model="whisper-large-v3", response_format="text"
            )
        transcript = result if isinstance(result, str) else result.text
        logger.info(f"[NODE:TRANSCRIBE] Done - {len(transcript)} chars")
        return {**state, "transcript": transcript}
    except Exception as e:
        logger.error(f"[NODE:TRANSCRIBE] FAILED - {e}")
        return {**state, "error": str(e)}


def clean_transcript(state: AgentState) -> AgentState:
    if state.get("error"): return state
    logger.info("[NODE:CLEAN] Fixing grammar and filler words")
    resp = groq_client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[{"role": "user", "content":f"Clean this voice transcript. Fix grammar, punctuation, remove filler words. Return ONLY the cleaned text.{state['transcript']}"}],
        temperature=0.2, max_tokens=1024,
    )
    cleaned = resp.choices[0].message.content.strip()
    logger.info(f"[NODE:CLEAN] Done - {len(cleaned)} chars")
    return {**state, "cleaned_transcript": cleaned}


def extract_tasks(state: AgentState) -> AgentState:
    if state.get("error"): return state
    logger.info("[NODE:EXTRACT] Extracting tasks from transcript")
    prompt = f"""Extract ALL tasks, todos, and action items from this transcript.

For each task return JSON with: id, title, description, assignee (or null),
category (work|personal|delegated), priority (high|medium|low), deadline (or null).

Category rules:
- delegated: assigned to someone else by name
- work: professional/team tasks with no assignee
- personal: personal errands, shopping, self-care

Return ONLY a valid JSON array. No markdown, no explanation.

Transcript:
{state["cleaned_transcript"]}"""

    resp = groq_client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.1, max_tokens=2048,
    )
    raw = resp.choices[0].message.content.strip()
    if raw.startswith("```"):
        parts = raw.split("```")
        raw = parts[1] if len(parts) > 1 else raw
        if raw.startswith("json"): raw = raw[4:]
    raw = raw.strip()
    tasks = json.loads(raw)
    for i, t in enumerate(tasks):
        t["id"] = str(i + 1)
    logger.info(f"[NODE:EXTRACT] Found {len(tasks)} tasks")
    return {**state, "tasks": tasks}


def draft_emails(state: AgentState) -> AgentState:
    if state.get("error"): return state
    delegated = [t for t in state.get("tasks", []) if t.get("category") == "delegated" and t.get("assignee")]
    logger.info(f"[NODE:EMAIL] Drafting {len(delegated)} delegation emails")
    emails = []
    for task in delegated:
        prompt = f"""Draft a professional email to delegate this task.
Task: {task["title"]}
To: {task["assignee"]}
Details: {task["description"]}
Deadline: {task.get("deadline", "as soon as possible")}
Priority: {task["priority"]}

Return ONLY JSON with: to, subject, body. No markdown."""
        resp = groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3, max_tokens=512,
        )
        raw = resp.choices[0].message.content.strip()
        if raw.startswith("```"):
            parts = raw.split("```")
            raw = parts[1] if len(parts) > 1 else raw
            if raw.startswith("json"): raw = raw[4:]
        raw = raw.strip()
        email_data = json.loads(raw)
        email_data["task_ref"] = task["id"]
        emails.append(email_data)
        logger.info(f"[NODE:EMAIL] Drafted email to: {email_data.get('to')}")
    return {**state, "emails": emails}


def build_graph():
    logger.info("[GRAPH] Building LangGraph pipeline")
    b = StateGraph(AgentState)
    b.add_node("transcribe", transcribe_audio)
    b.add_node("clean", clean_transcript)
    b.add_node("extract", extract_tasks)
    b.add_node("email", draft_emails)
    b.set_entry_point("transcribe")
    b.add_edge("transcribe", "clean")
    b.add_edge("clean", "extract")
    b.add_edge("extract", "email")
    b.add_edge("email", END)
    g = b.compile()
    logger.info("[GRAPH] Pipeline ready: transcribe -> clean -> extract -> email -> END")
    return g


graph = build_graph()


@app.route("/health")
def health():
    return jsonify({"status": "ok", "message": "Voice Task AI backend running"})


@app.route("/process", methods=["POST"])
def process_audio():
    logger.info("[API] /process received request")
    if "audio" not in request.files:
        return jsonify({"error": "No audio file provided"}), 400

    f = request.files["audio"]
    suffix = Path(f.filename).suffix or ".webm"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        f.save(tmp.name)
        tmp_path = tmp.name

    logger.info(f"[API] /process saved audio to {tmp_path} ({os.path.getsize(tmp_path)} bytes)")
    try:
        result = graph.invoke(AgentState(
            audio_path=tmp_path, transcript="", cleaned_transcript="",
            tasks=[], emails=[], error=None,
        ))
        if result.get("error"):
            logger.error(f"[API] /process pipeline error: {result['error']}")
            return jsonify({"error": result["error"]}), 500
        resp = {
            "transcript": result.get("cleaned_transcript", result.get("transcript", "")),
            "tasks": result.get("tasks", []),
            "emails": result.get("emails", []),
        }
        logger.info(f"[API] /process complete - tasks={len(resp['tasks'])}, emails={len(resp['emails'])}")
        return jsonify(resp)
    finally:
        try: os.unlink(tmp_path)
        except: pass


if __name__ == "__main__":
    logger.info("Starting Flask dev server on http://localhost:5000")
    app.run(debug=True, port=5000)

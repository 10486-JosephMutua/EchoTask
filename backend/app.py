import os
import time
import tempfile
import traceback
import logging
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

# ── Logging setup ──────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.DEBUG,
    format="%(asctime)s  %(levelname)-8s  %(name)s  |  %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger("voicetask")
# Silence noisy third-party loggers so our logs stand out
logging.getLogger("werkzeug").setLevel(logging.WARNING)
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)
# ───────────────────────────────────────────────────────────────────────────────

load_dotenv()
log.info("=== VoiceTask AI starting up ===")

app = Flask(__name__)
CORS(app, origins=["http://localhost:3000", "http://localhost:5173"])
log.info("Flask app created, CORS configured")

_graph = None


def get_graph():
    global _graph
    if _graph is None:
        log.debug("[graph] First call — importing workflow...")
        try:
            from graph.workflow import graph
            _graph = graph
            log.info("[graph] ✓ LangGraph workflow compiled and cached")
        except Exception as e:
            log.error(f"[graph] ✗ Failed to compile workflow: {e}")
            log.debug(traceback.format_exc())
            raise
    else:
        log.debug("[graph] Using cached graph instance")
    return _graph


# ── Health ─────────────────────────────────────────────────────────────────────

@app.route("/api/health", methods=["GET"])
def health():
    api_key = os.environ.get("GROQ_API_KEY", "")
    key_status = (api_key[:8] + "...") if api_key else "MISSING"
    log.info(f"[health] GET /api/health — GROQ key: {key_status}")
    return jsonify({
        "status": "ok",
        "message": "Voice Task AI is running",
        "groq_key_loaded": bool(api_key),
        "groq_key_prefix": key_status,
    })


# ── Graph smoke-test ───────────────────────────────────────────────────────────

@app.route("/api/test-graph", methods=["GET"])
def test_graph_route():
    log.info("[test-graph] GET /api/test-graph — testing graph import...")
    try:
        get_graph()
        log.info("[test-graph] ✓ Graph import OK")
        return jsonify({"status": "ok", "message": "Graph loaded successfully"})
    except Exception as e:
        log.error(f"[test-graph] ✗ Graph import failed: {e}")
        return jsonify({
            "status": "error",
            "error": str(e),
            "traceback": traceback.format_exc(),
        }), 500


# ── Main process endpoint ──────────────────────────────────────────────────────

@app.route("/api/process", methods=["POST"])
def process_audio():
    t_start = time.time()
    log.info("─" * 60)
    log.info("[process] POST /api/process — request received")

    # ── Step 1: Validate incoming file ────────────────────────────────────────
    log.debug("[process] Step 1 — validating request files")
    if "audio" not in request.files:
        log.warning("[process] ✗ No 'audio' field in request.files")
        log.debug(f"[process] Fields received: {list(request.files.keys())}")
        return jsonify({"error": "No audio file provided"}), 400

    audio_file = request.files["audio"]
    log.debug(f"[process] File received: name='{audio_file.filename}', "
              f"content_type='{audio_file.content_type}'")

    if audio_file.filename == "":
        log.warning("[process] ✗ Filename is empty string")
        return jsonify({"error": "Empty filename"}), 400

    log.info(f"[process] ✓ Step 1 passed — file: '{audio_file.filename}'")

    # ── Step 2: Save to temp file ──────────────────────────────────────────────
    log.debug("[process] Step 2 — saving audio to temp file")
    suffix = ".webm"
    filename = (audio_file.filename or "").lower()
    for ext in [".mp3", ".wav", ".m4a", ".webm", ".ogg"]:
        if filename.endswith(ext):
            suffix = ext
            break
    log.debug(f"[process] Detected extension: '{suffix}'")

    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            audio_file.save(tmp.name)
            tmp_path = tmp.name

        file_size = os.path.getsize(tmp_path)
        log.info(f"[process] ✓ Step 2 passed — saved to {tmp_path} ({file_size:,} bytes)")

        if file_size == 0:
            log.error("[process] ✗ Saved file is 0 bytes — audio was empty")
            return jsonify({"error": "Audio file is empty (0 bytes)"}), 400

        # ── Step 3: Load graph ─────────────────────────────────────────────────
        log.debug("[process] Step 3 — loading LangGraph workflow")
        t_graph_load = time.time()
        graph = get_graph()
        log.info(f"[process] ✓ Step 3 passed — graph ready "
                 f"({(time.time() - t_graph_load)*1000:.0f}ms)")

        # ── Step 4: Invoke graph ───────────────────────────────────────────────
        log.debug("[process] Step 4 — invoking graph pipeline")
        log.debug(f"[process] Input state: audio_path={tmp_path}")
        t_invoke = time.time()

        result = graph.invoke({
            "audio_path": tmp_path,
            "transcript": "",
            "raw_tasks": [],
            "tasks": [],
            "error": None,
        })

        invoke_ms = (time.time() - t_invoke) * 1000
        log.info(f"[process] ✓ Step 4 passed — graph invoke complete ({invoke_ms:.0f}ms)")

        # ── Step 5: Inspect result ─────────────────────────────────────────────
        log.debug("[process] Step 5 — inspecting graph output")
        graph_error = result.get("error")
        transcript = result.get("transcript", "")
        tasks = result.get("tasks", [])

        log.debug(f"[process] graph_error : {graph_error!r}")
        log.debug(f"[process] transcript  : {len(transcript)} chars — "
                  f"'{transcript[:80]}{'...' if len(transcript) > 80 else ''}'")
        log.debug(f"[process] tasks count : {len(tasks)}")
        for i, t in enumerate(tasks):
            log.debug(f"[process]   task[{i}] category={t.get('category')} "
                      f"title='{t.get('title')}' assignee={t.get('assignee')}")

        if graph_error:
            log.error(f"[process] ✗ Step 5 — graph returned an error: {graph_error}")
            return jsonify({"error": graph_error}), 500

        if not transcript:
            log.warning("[process] ⚠ Step 5 — transcript is empty (no speech detected?)")

        if not tasks:
            log.warning("[process] ⚠ Step 5 — no tasks extracted from transcript")

        log.info(f"[process] ✓ Step 5 passed — {len(tasks)} task(s) extracted")

        # ── Step 6: Return response ────────────────────────────────────────────
        total_ms = (time.time() - t_start) * 1000
        log.info(f"[process] ✓ Returning response — total time: {total_ms:.0f}ms")
        log.info("─" * 60)

        return jsonify({
            "transcript": transcript,
            "tasks": tasks,
        })

    except Exception as e:
        log.error(f"[process] ✗ UNHANDLED EXCEPTION: {type(e).__name__}: {e}")
        log.error(traceback.format_exc())
        return jsonify({
            "error": str(e),
            "type": type(e).__name__,
            "detail": traceback.format_exc(),
        }), 500

    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.unlink(tmp_path)
            log.debug(f"[process] Cleaned up temp file: {tmp_path}")


# ── Startup ────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    api_key = os.environ.get("GROQ_API_KEY", "")
    log.info(f"GROQ_API_KEY loaded : {bool(api_key)}")
    log.info(f"GROQ_API_KEY prefix : {api_key[:8] + '...' if api_key else 'MISSING — check your .env file'}")
    log.info("Starting Flask on http://127.0.0.1:5000")
    app.run(debug=True, port=5000, use_reloader=False)
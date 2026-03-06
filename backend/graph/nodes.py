import os
import json
import uuid
from groq import Groq
from graph.state import GraphState

client = Groq(api_key=os.environ.get("GROQ_API_KEY"))


def transcribe_node(state: GraphState) -> GraphState:
    """Transcribe audio using Whisper-large-v3 via Groq."""
    try:
        with open(state["audio_path"], "rb") as audio_file:
            transcription = client.audio.transcriptions.create(
                file=audio_file,
                model="whisper-large-v3",
                response_format="text",
                language="en"
            )
        return {**state, "transcript": transcription, "error": None}
    except Exception as e:
        return {**state, "transcript": "", "error": f"Transcription failed: {str(e)}"}


def extract_node(state: GraphState) -> GraphState:
    """Extract structured tasks from transcript using Llama-3-70b."""
    if state.get("error"):
        return state

    transcript = state["transcript"]
    if not transcript.strip():
        return {**state, "raw_tasks": [], "error": "Empty transcript"}

    prompt = f"""You are a smart task extraction assistant. Analyze this voice note transcript and extract ALL tasks, action items, and to-dos mentioned.

TRANSCRIPT:
"{transcript}"

Extract every task and return ONLY a valid JSON array. No markdown, no explanation, just the JSON.

Each task object must have these exact fields:
- "title": short task title (max 8 words)
- "description": fuller description of what needs to be done
- "category": one of "work", "delegated", or "personal"
  * "work" = tasks the speaker will do themselves professionally
  * "delegated" = tasks assigned to someone else by name (e.g., "tell Peter to...", "ask Sarah to...")
  * "personal" = personal errands, shopping, self-care, non-work items
- "assignee": name of person if delegated, otherwise null
- "priority": "high", "medium", or "low" based on urgency/importance cues
- "deadline": deadline if mentioned (e.g., "Friday", "end of week"), otherwise null

Example output format:
[
  {{"title": "Fix login bug", "description": "Investigate and fix the authentication bug on the login page", "category": "work", "assignee": null, "priority": "high", "deadline": "Thursday"}},
  {{"title": "AWS task for Peter", "description": "Assign Peter to handle the AWS infrastructure migration task", "category": "delegated", "assignee": "Peter", "priority": "medium", "deadline": null}},
  {{"title": "Buy coffee beans", "description": "Purchase coffee beans from the store", "category": "personal", "assignee": null, "priority": "low", "deadline": null}}
]

Return ONLY the JSON array:"""

    try:
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.1,
            max_tokens=2000
        )
        content = response.choices[0].message.content.strip()

        # Clean up any accidental markdown fences
        if content.startswith("```"):
            content = content.split("```")[1]
            if content.startswith("json"):
                content = content[4:]
        content = content.strip()

        raw_tasks = json.loads(content)
        return {**state, "raw_tasks": raw_tasks, "error": None}
    except json.JSONDecodeError as e:
        return {**state, "raw_tasks": [], "error": f"Failed to parse tasks: {str(e)}"}
    except Exception as e:
        return {**state, "raw_tasks": [], "error": f"Extraction failed: {str(e)}"}


def format_node(state: GraphState) -> GraphState:
    """Format raw tasks into final Task objects with IDs and drafted emails."""
    if state.get("error"):
        return state

    tasks = []
    for raw in state.get("raw_tasks", []):
        task_id = str(uuid.uuid4())[:8]
        drafted_email = None

        if raw.get("category") == "delegated" and raw.get("assignee"):
            assignee = raw["assignee"]
            title = raw.get("title", "Task")
            description = raw.get("description", "")
            deadline_str = f" Please aim to complete this by {raw['deadline']}." if raw.get("deadline") else ""
            drafted_email = f"""Subject: Action Required – {title}

Hi {assignee},

I hope you're doing well. I wanted to follow up and assign the following task to you:

**{title}**
{description}{deadline_str}

Please let me know if you have any questions or need additional context.

Best regards"""

        tasks.append({
            "id": task_id,
            "title": raw.get("title", "Untitled Task"),
            "description": raw.get("description", ""),
            "category": raw.get("category", "work"),
            "assignee": raw.get("assignee"),
            "priority": raw.get("priority", "medium"),
            "deadline": raw.get("deadline"),
            "drafted_email": drafted_email
        })

    return {**state, "tasks": tasks}

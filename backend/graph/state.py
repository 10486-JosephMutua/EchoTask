from typing import TypedDict, List, Optional, Any


class Task(TypedDict):
    id: str
    title: str
    description: str
    category: str        # "work" | "delegated" | "personal"
    assignee: Optional[str]
    priority: str        # "high" | "medium" | "low"
    deadline: Optional[str]
    drafted_email: Optional[str]


class GraphState(TypedDict):
    audio_path: str
    transcript: str
    raw_tasks: List[dict]
    tasks: List[Task]
    error: Optional[str]

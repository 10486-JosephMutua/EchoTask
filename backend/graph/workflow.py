from langgraph.graph import StateGraph, END
from graph.state import GraphState
from graph.nodes import transcribe_node, extract_node, format_node


def should_continue(state: GraphState) -> str:
    if state.get("error"):
        return "end"
    return "continue"


def build_graph():
    workflow = StateGraph(GraphState)

    workflow.add_node("transcribe", transcribe_node)
    workflow.add_node("extract", extract_node)
    workflow.add_node("format", format_node)

    workflow.set_entry_point("transcribe")

    workflow.add_conditional_edges(
        "transcribe",
        should_continue,
        {"continue": "extract", "end": END}
    )
    workflow.add_conditional_edges(
        "extract",
        should_continue,
        {"continue": "format", "end": END}
    )
    workflow.add_edge("format", END)

    return workflow.compile()


graph = build_graph()

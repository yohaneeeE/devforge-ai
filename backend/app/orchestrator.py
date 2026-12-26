import os
from google import genai
from pydantic import BaseModel


class OrchestratorResult(BaseModel):
    mode: str
    command: str
    phase: int
    department: str
    summary: str
    tokens_used: int = 0


PHASE_MAP = {
    "/intake": (1, "Intake Department"),
    "/research": (2, "Research Department"),
    "/design": (3, "Architecture Department"),
    "/build": (4, "Development Department"),
    "/qa": (5, "Quality Assurance Department"),
    "/docs": (6, "Documentation Department"),
    "/deploy": (7, "Deployment Department"),
    "/maintain": (8, "Maintenance Department"),
}


async def execute_ceo_command(command: str, context: str = "") -> OrchestratorResult:
    cmd = command.strip().lower()
    phase, dept = PHASE_MAP.get(cmd, (1, "AI Orchestrator"))
    api_key = os.getenv("GEMINI_API_KEY", "").strip()

    if not api_key:
        return OrchestratorResult(
            mode="demo",
            command=command,
            phase=phase,
            department=dept,
            summary=f"Demo Mode: Assigned {dept} (Phase {phase}) for '{command}'. Set GEMINI_API_KEY in environment variables for live Gemini execution.",
            tokens_used=0,
        )

    try:
        client = genai.Client(api_key=api_key)
        prompt = (
            f"You are the DevForge AI Orchestrator. CEO command: {command}. "
            f"Context: {context}. Provide a concise 2-sentence action plan for {dept}."
        )
        response = client.models.generate_content(model="gemini-2.5-flash", contents=prompt)
        return OrchestratorResult(
            mode="live",
            command=command,
            phase=phase,
            department=dept,
            summary=response.text or f"Executed {command} in {dept}.",
            tokens_used=getattr(getattr(response, "usage_metadata", None), "total_token_count", 0) or 0,
        )
    except Exception as exc:
        return OrchestratorResult(
            mode="fallback",
            command=command,
            phase=phase,
            department=dept,
            summary=f"Assigned {dept} (Phase {phase}) for '{command}'. Gemini API error: {exc}",
            tokens_used=0,
        )

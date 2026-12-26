from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from .orchestrator import execute_ceo_command
from .github_builder import generate_and_push_project

# Load root .env if present
root_env = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(root_env)

app = FastAPI(title="DevForge AI Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ConnectionManager:
    def __init__(self):
        self.active: list[WebSocket] = []

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self.active.append(ws)

    def disconnect(self, ws: WebSocket):
        if ws in self.active:
            self.active.remove(ws)

    async def broadcast(self, message: dict):
        dead: list[WebSocket] = []
        for ws in self.active:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(ws)


manager = ConnectionManager()


class CommandRequest(BaseModel):
    command: str
    context: str = ""


class GenerateProjectRequest(BaseModel):
    prompt: str
    repo_name: str = "devforge-generated-app"


@app.get("/api/v1/health")
def health():
    return {"status": "ok", "service": "devforge-ai", "connections": len(manager.active)}


@app.post("/api/v1/orchestrator/command")
async def run_command(req: CommandRequest):
    result = await execute_ceo_command(req.command, req.context)
    await manager.broadcast({
        "event": "department.phase_started",
        "phase": result.phase,
        "department": result.department,
        "command": result.command,
        "mode": result.mode,
        "summary": result.summary,
        "tokens_used": result.tokens_used,
    })
    return result


@app.post("/api/v1/projects/generate")
async def generate_project(req: GenerateProjectRequest):
    result = await generate_and_push_project(req.prompt, req.repo_name)
    await manager.broadcast({
        "event": "department.phase_started",
        "phase": 4,
        "department": "Development Department",
        "command": f"generate:{req.repo_name}",
        "mode": "live",
        "summary": result.message,
        "tokens_used": 0,
    })
    return result


@app.websocket("/ws/office")
async def office_ws(websocket: WebSocket):
    await manager.connect(websocket)
    await websocket.send_json({"event": "connected", "message": "DevForge AI Office Live"})
    try:
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_json({"event": "pong"})
    except WebSocketDisconnect:
        manager.disconnect(websocket)

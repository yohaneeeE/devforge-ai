import base64
import json
import os
import urllib.request
from google import genai
from pydantic import BaseModel


class GeneratedFile(BaseModel):
    path: str
    content: str


class GenerateProjectResult(BaseModel):
    repo_name: str
    files: list[GeneratedFile]
    github_url: str | None = None
    message: str


def _github_put_file(owner: str, repo: str, path: str, content: str, token: str):
    url = f"https://api.github.com/repos/{owner}/{repo}/contents/{path}"
    payload = json.dumps({
        "message": f"feat: generate {path} via DevForge AI",
        "content": base64.b64encode(content.encode("utf-8")).decode("ascii"),
    }).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        method="PUT",
        headers={
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github+json",
            "Content-Type": "application/json",
            "User-Agent": "devforge-ai",
        },
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.status


async def generate_and_push_project(prompt: str, repo_name: str = "devforge-generated-app") -> GenerateProjectResult:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return GenerateProjectResult(
            repo_name=repo_name,
            files=[],
            message="GEMINI_API_KEY is not configured on the backend.",
        )

    client = genai.Client(api_key=api_key)
    ai_prompt = (
        f"Generate a complete, clean static web app for: {prompt}\n"
        "Respond ONLY with a valid JSON array of objects with keys 'path' and 'content'. "
        "Include index.html, style.css, script.js, and README.md. No markdown fences."
    )
    response = client.models.generate_content(model="gemini-2.5-flash", contents=ai_prompt)
    raw = (response.text or "[]").strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()

    try:
        items = json.loads(raw)
        files = [GeneratedFile(path=str(f["path"]), content=str(f["content"])) for f in items if "path" in f and "content" in f]
    except Exception as exc:
        return GenerateProjectResult(
            repo_name=repo_name,
            files=[],
            message=f"Could not parse Gemini file output: {exc}",
        )

    github_token = os.getenv("GITHUB_TOKEN", "").strip()
    owner = os.getenv("GITHUB_OWNER", "yohaneeeE").strip()
    if not github_token:
        return GenerateProjectResult(
            repo_name=repo_name,
            files=files,
            message="Generated files successfully. Add GITHUB_TOKEN in Render Environment Variables to auto-commit them to GitHub.",
        )

    # Commit generated files to GitHub repo
    for f in files:
        try:
            _github_put_file(owner, repo_name, f.path, f.content, github_token)
        except Exception as exc:
            return GenerateProjectResult(
                repo_name=repo_name,
                files=files,
                message=f"Generated {len(files)} files, but GitHub push failed for {f.path}: {exc}",
            )

    return GenerateProjectResult(
        repo_name=repo_name,
        files=files,
        github_url=f"https://github.com/{owner}/{repo_name}",
        message=f"Committed {len(files)} real code files to https://github.com/{owner}/{repo_name}",
    )

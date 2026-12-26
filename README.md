# DevForge AI — Virtual Software Development Company

An interactive multi-agent AI software development company with a Virtual Office dashboard, **1 AI Orchestrator**, and **40 specialized AI employees across 8 departments**.

## Architecture
- **Frontend (`frontend/`):** React + TypeScript + Vite (Dark Navy, Purple & Cyan Virtual Office)
- **Backend (`backend/`):** Python 3.12 + FastAPI + WebSocket + Gemini API (`google-genai`)
- **Database:** PostgreSQL 16 (via Docker Compose)

## Quick Start
1. **Frontend:**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
2. **Backend + PostgreSQL:**
   ```powershell
   copy .env.example .env
   docker compose up -d
   ```

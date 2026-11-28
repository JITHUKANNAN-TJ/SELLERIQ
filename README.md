# SELLERIQ

Multi-Agent AI Workforce for Online Sellers (AI x E-commerce).

## Stack
- Frontend: React + Vite + TypeScript
- Backend: Python FastAPI
- Orchestration: LangGraph
- Data: Pandas + SQLAlchemy (SQLite MVP)
- LLM: Google Gemini (optional; deterministic fallbacks work offline)

## Setup

### Backend
```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\activate
pip install -r requirements.txt
cd ..
python -m uvicorn backend.main:app --reload --port 8000
```
Backend runs at http://localhost:8000. API under /api.

Optional: create `.env` with `GEMINI_API_KEY=...` (LLM features optional).

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at http://localhost:5173.

## Demo flow (FashionHub)
1. Open dashboard, onboard a seller (business type: clothing).
2. Upload sample CSVs from `sample_data/` (products, sales, expenses, inventory, reviews).
3. Ask: "Why are my profits decreasing even though my sales are increasing?"
4. View agent findings, analyst insight, verification, and dashboard.

## Project structure
See spec. Key folders:
- backend/agents — specialized agents + orchestrator + verification
- backend/workflows — LangGraph workflow
- backend/services — data processing + analytics
- backend/api — FastAPI routes
- frontend/src — React app
- sample_data — demo CSVs

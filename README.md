# 🧠 SELLERIQ

> **Multi-Agent AI Workforce for Online Sellers** — AI × E-commerce

[![Python](https://img.shields.io/badge/Python-3.11-blue?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.11x-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![LangGraph](https://img.shields.io/badge/LangGraph-Orchestration-FF6F00)](https://langchain-ai.github.io/langgraph/)
[![Gemini](https://img.shields.io/badge/Gemini-AI-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**SELLERIQ** is a multi-agent AI platform built for online sellers. It combines six specialized AI agents — Finance, Marketing, Inventory, Customer, Business Analyst, and Verification — into one unified workforce that runs real-time web research, analyzes your business data, and delivers verified, actionable recommendations.

---

## ✨ Features

### 🤖 Six Specialist AI Agents
| Agent | Color | Focus |
|-------|-------|-------|
| 💰 **Finance Agent** | Emerald | Profit, costs, margins, product profitability |
| 📢 **Marketing Agent** | Violet | Listings, keywords, campaigns, conversions |
| 📦 **Inventory Agent** | Sky | Stock levels, reorder, slow-moving, stockouts |
| 💬 **Customer Agent** | Amber | Reviews, sentiment, complaints, retention |
| 🧠 **Business Analyst** | Indigo | Cross-functional insights, risk scoring |
| 🛡️ **Verification Layer** | Slate | Data validation, fact-checking, approval |

### 🔍 Live Web Research
Every agent searches the live internet for current market data, competitor pricing, and industry benchmarks — then grounds its answers in those sources.

### 🔒 Verification Layer
Independent recalculation, mismatch detection, missing-data detection, and seller approval for all consequential actions. Every number is verified.

### 📊 Interactive Dashboard
Revenue, profit, margins, product profitability, expense breakdown, inventory alerts, customer sentiment, and AI recommendations — all in one view.

### 💬 Per-Agent Chat
Each agent has its own dedicated chat interface with suggested questions, real-time responses, source citations, and conversation history.

### 📁 Flexible Data Ingestion
Upload CSV/Excel files, drag & drop, auto-detect column mapping, preview & validate before import, or add records manually. Includes sample data for instant demos.

### 🌗 Dark Mode
Full dark-mode support across all pages and components.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     SELLERIQ Frontend                    │
│  React + Vite + TypeScript + Tailwind + Recharts        │
└──────────────────────┬──────────────────────────────────┘
                       │ /api
┌──────────────────────┴──────────────────────────────────┐
│                  FastAPI Backend (Python)                │
│                                                          │
│  ┌──────────────┐  ┌──────────────────────────────┐     │
│  │ Orchestrator │→ │ Finance · Marketing · Inventory│     │
│  │   (Router)   │  │ Customer · Analyst · Verify   │     │
│  └──────────────┘  └──────────────────────────────┘     │
│                                                          │
│  ┌──────────────────────────────────────────────┐       │
│  │  LangGraph Workflow · Pandas Analytics        │       │
│  │  SQLAlchemy (SQLite MVP) · Gemini LLM Pool   │       │
│  └──────────────────────────────────────────────┘       │
└─────────────────────────────────────────────────────────┘
```

### How It Works
1. **Orchestrator** reads your question and routes to relevant agents
2. Each agent searches **live web sources** for current market data
3. Agents analyze your uploaded data + web findings
4. **Business Analyst** synthesizes cross-functional insights
5. **Verification Layer** cross-checks all numbers for accuracy
6. Results delivered with **full source citations**

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Vite 5, TypeScript, Tailwind CSS, Recharts, Lucide Icons, Inter font |
| **Backend** | Python 3.11, FastAPI, Uvicorn |
| **Orchestration** | LangGraph, LangChain |
| **Data Processing** | Pandas, SQLAlchemy (SQLite MVP) |
| **LLM** | Google Gemini (multi-key pool with failover), OpenCode backup |
| **Deployment** | Render (backend + frontend single service) |

---

## 🚀 Setup

### Prerequisites
- Python 3.11+
- Node.js 18+
- (Optional) Google Gemini API key

### Backend
```bash
# From repo root
python -m venv backend/.venv
# Windows
backend\.venv\Scripts\activate
# Linux/Mac
source backend/.venv/bin/activate

pip install -r backend/requirements.txt

# Set environment variables (optional — LLM features optional)
# Create backend/.env with:
# GEMINI_API_KEY=your_key_here

# Run from repo root (important — running from backend/ breaks imports)
set PYTHONPATH=%CD%        # Windows
export PYTHONPATH=$(pwd)   # Linux/Mac
python -m uvicorn backend.main:app --reload --port 8000
```
Backend runs at **http://localhost:8000**. API under `/api`.

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at **http://localhost:5173**.

### Environment Variables
| Variable | Location | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | `backend/.env` | Google Gemini API key (optional) |
| `VITE_API_BASE` | `frontend/.env` | API base URL (defaults to `window.location.origin + '/api'` in production) |

---

## 📋 Demo Flow (FashionHub)

1. **Onboard** a seller — business type: Clothing
2. **Upload** sample CSVs from `sample_data/` (products, sales, expenses, inventory, reviews)
3. **Ask**: "Why are my profits decreasing even though my sales are increasing?"
4. **View** agent findings, analyst insight, verification, and dashboard
5. **Explore** each agent page — Finance, Marketing, Inventory, Customer, Analyst, Verification
6. **Chat** with any agent for deeper insights

---

## 📁 Project Structure

```
SELLERIQ/
├── backend/
│   ├── agents/          # Specialized agents + orchestrator + verification
│   ├── workflows/       # LangGraph workflow
│   ├── services/        # Data processing + analytics
│   ├── api/             # FastAPI routes
│   ├── models/          # SQLAlchemy models
│   ├── config.py        # Configuration
│   └── main.py          # App entry point
├── frontend/
│   ├── src/
│   │   ├── components/  # UI components (Card, KpiCard, AgentChat)
│   │   ├── pages/       # 14 pages (Dashboard, Finance, Marketing, etc.)
│   │   ├── layout/      # AppShell (sidebar + topbar)
│   │   ├── context/     # SellerContext, AuthContext
│   │   └── services/    # API client
│   ├── tailwind.config.js
│   └── vite.config.ts
├── sample_data/         # Demo CSVs for FashionHub
├── render.yaml          # Render deployment config
└── README.md
```

---

## 🌐 Deployment

SELLERIQ is deployed on **Render** as a single service:
- Backend (FastAPI) serves the API at `/api/*`
- Frontend (built Vite app) is served from the same service

Render config: `render.yaml` — installs frontend deps, builds the frontend, and starts the backend.

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/register` | Register a new user |
| `POST` | `/api/auth/login` | Login |
| `GET` | `/api/auth/me` | Get current user |
| `POST` | `/api/onboard` | Create seller profile |
| `POST` | `/api/upload/{seller_id}` | Upload CSV/Excel data |
| `POST` | `/api/manual/{seller_id}` | Add single record |
| `GET` | `/api/dashboard/{seller_id}` | Get dashboard data |
| `POST` | `/api/analyze/{seller_id}` | Run multi-agent analysis |
| `POST` | `/api/agent-chat` | Chat with a specific agent |
| `GET` | `/api/analyses/{seller_id}` | Get analysis history |
| `GET` | `/api/ai-status` | Check AI provider status |
| `GET` | `/api/templates/{type}` | Download CSV template |
| `POST` | `/api/load-sample/{seller_id}` | Load sample data |
| `GET` | `/api/web-research` | Get web research setting |
| `POST` | `/api/web-research` | Toggle web research |

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

<div align="center">
  <strong>Built with ❤️ for online sellers everywhere</strong>
</div>
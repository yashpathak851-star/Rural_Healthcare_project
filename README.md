# RuralCare AI

**Tagline:** *Right Care. Right Facility. Right Referral.*  
**Unique Concept:** *Don’t Just Find the Nearest Hospital — Find the Right Care, Check Reachability, Coordinate the Referral, and Follow Up.*

> **Disclaimer:** RuralCare AI is a prototype decision-support and referral coordination system. It does not provide medical diagnosis or replace qualified healthcare professionals. Facility, transport, and availability information shown in Demo Mode may be simulated.  
> **Emergency Notice:** If this is a real medical emergency, contact local emergency services or a qualified healthcare professional immediately.

---

## Key Highlights

- **Single FastAPI + PostgreSQL Backend** (SQLAlchemy ORM, Pydantic validation, JWT + bcrypt auth, LangGraph multi-agent orchestration) — no unnecessary second Node.js backend.
- **12 Modular Backend AI Agents** (`backend/agents/`):
  1. `orchestrator.py` — AI Orchestrator Agent (LangGraph `StateGraph`)
  2. `language_agent.py` — Language & Localization Agent (**10 languages:** English, Hindi, Hinglish, Bengali, Marathi, Tamil, Telugu, Gujarati, Kannada, Punjabi)
  3. `chat_voice_agent.py` — Unified AI Chat & Voice Assistant Agent (Web Speech API STT/TTS + multilingual Demo Mode)
  4. `triage_agent.py` — Non-Diagnostic Triage Agent (`LOW`, `MEDIUM`, `HIGH`, `EMERGENCY`)
  5. `facility_agent.py` — Facility Intelligence Agent (0–100 **Facility Suitability Score** — beats nearest-only lookup!)
  6. `transport_agent.py` — Transport & Reachability Agent (Haversine distance, rural road travel time, simulated ambulance access)
  7. `referral_agent.py` — Referral Coordination Agent (`PENDING → SENT → ACCEPTED → IN TRANSIT → IN TREATMENT → COMPLETED`, plus `REJECTED`, `ESCALATED`, `CANCELLED`)
  8. `referral_risk_agent.py` — Referral Failure Prediction Agent (`LOW` / `MEDIUM` / `HIGH` delay risk + backup facility suggestion)
  9. `emergency_agent.py` — Emergency Response Agent (flags urgent cases on worker dashboard — **never** contacts real EMS)
  10. `followup_agent.py` — Follow-up Agent (reminders, notes, reassessment & worsening-symptom escalation)
  11. `offline_sync_agent.py` — Offline & Sync Agent (prototype `localStorage` queue + batch sync)
  12. `analytics_agent.py` — Health Analytics Agent (village trends, workload, acceptance/failure rates, Chart.js insights)
- **One-Click Demo Workflow:** Sample patient age 58 with fever, cough, breathing difficulty (SpO2 91%) demonstrating *Patient Input → Orchestrator → Triage HIGH → Facility Comparison (Ghaziabad District General Hospital (Demo) 16 km beats Muradnagar PHC (Demo) 3.4 km!) → Transport Check → Referral Failure Risk → Alternative Facility → Referral Created & Accepted → Follow-up Scheduled*.
- **14 Simulated Rural Facilities** plotted on an interactive **Leaflet.js + OpenStreetMap** map.
- **Unified Floating AI Assistant** (text + microphone + read aloud) available on every page.
- **Accessibility & Low-Literacy Ready:** Large buttons, 10-language global selector, high-contrast toggle, text size scaling, reduced motion, and a helpful Right-Click Context Menu (`Ask AI Assistant`, `Translate`, `Read Aloud`, `Copy`, `Accessibility Options` — hold `Shift + Right-Click` for native browser menu).
- **Privacy by Design:** Never requests Aadhaar numbers, OTPs, PAN numbers, banking PINs, or government portal passwords.

---

## Project Structure

```
Rural_Healthcare_project/
├── backend/
│   ├── main.py
│   ├── config.py
│   ├── database.py
│   ├── requirements.txt
│   ├── .env.example
│   ├── agents/           # All 12 modular LangGraph AI agents
│   ├── models/           # SQLAlchemy ORM models (PostgreSQL / SQLite fallback)
│   ├── schemas/          # Pydantic request/response schemas
│   ├── routes/           # FastAPI REST API routers
│   ├── services/         # Demo seeding service
│   ├── seed_data/        # 14 simulated facilities, patients & village trends
│   └── utils/            # Security (bcrypt/JWT), Haversine geo, agent audit logger
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── .env.example
│   └── src/
│       ├── agents/       # Agent metadata & colors
│       ├── components/   # Navbar, Layout, FloatingAssistant, ContextMenu, FacilityMap, etc.
│       ├── context/      # Auth, Language, Accessibility, Offline contexts
│       ├── hooks/        # useSpeech (Web Speech API STT/TTS)
│       ├── pages/        # public/, patient/, worker/, admin/
│       ├── services/     # REST API client & localStorage offline queue
│       └── utils/        # 10-language translations & formatters
└── README.md
```

---

## Installation & Setup

### 1. Prerequisites
- Python 3.11+ (tested on Python 3.13)
- Node.js 18+ and npm
- PostgreSQL 14+ (optional for instant Demo Mode — SQLite fallback is enabled automatically when `ALLOW_SQLITE_FALLBACK=true`)

### 2. PostgreSQL Database Setup (Production / Full Setup)
```sql
CREATE DATABASE ruralcare_ai;
CREATE USER ruralcare_user WITH PASSWORD 'your_strong_password';
GRANT ALL PRIVILEGES ON DATABASE ruralcare_ai TO ruralcare_user;
```

### 3. Backend Environment Configuration
```powershell
cd backend
copy .env.example .env
```
Edit `backend/.env` and set:
- `DATABASE_URL=postgresql://ruralcare_user:your_strong_password@localhost:5432/ruralcare_ai`
- `SECRET_KEY` and `JWT_SECRET` (strong random strings)
- Optional: `LLM_API_KEY` (leave empty to run full deterministic Demo Mode with zero paid APIs)
- Optional: `DEMO_PATIENT_*`, `DEMO_WORKER_*`, `DEMO_ADMIN_*` demo credentials

> **Instant Local Demo Mode:** If PostgreSQL is not installed yet or `DATABASE_URL` still contains the placeholder password, `backend/database.py` automatically falls back to `sqlite:///./ruralcare_demo.db` and logs this transparently at `/api/health`.

### 4. Backend Installation & Startup
```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
Tables and realistic Demo Mode seed data are created automatically on first startup!  
Interactive Swagger API docs: **http://localhost:8000/docs**

### 5. Frontend Installation & Startup
```powershell
cd frontend
npm install
npm run dev
```
Open the app at: **http://localhost:5173**

*(The Vite dev server proxies `/api/*` requests directly to `http://localhost:8000`.)*

---

## Default Demo Accounts (Configurable via `backend/.env`)

| Role | Email | Default Demo Password |
|------|-------|----------------------|
| **Patient** | `patient@ruralcare.demo` | `Patient@Demo2026` |
| **Healthcare Worker** | `worker@ruralcare.demo` | `Worker@Demo2026` |
| **Admin** | `admin@ruralcare.demo` | `Admin@Demo2026` |

*(You can also click any one-click Demo button directly on the `/login` page.)*

---

## REST API Reference

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `GET /api/auth/demo-accounts`
- **Patients:** `GET/POST /api/patients`, `GET/PUT /api/patients/{id}`
- **Assessments:** `POST /api/assessments`, `GET /api/assessments`, `GET /api/assessments/{patient_id}`
- **AI Multi-Agent:** `POST /api/ai/assess`, `POST /api/ai/chat`, `POST /api/ai/triage`, `POST /api/ai/facilities`, `POST /api/ai/referral`, `POST /api/ai/referral-risk`, `POST /api/ai/followup`, `POST /api/ai/demo-workflow`, `GET /api/ai/agents`
- **Facilities:** `GET /api/facilities`, `GET /api/facilities/{id}`, `POST /api/facilities`, `PUT /api/facilities/{id}`
- **Referrals:** `POST /api/referrals`, `GET /api/referrals`, `GET /api/referrals/{id}`, `PUT /api/referrals/{id}/status`
- **Follow-ups:** `POST /api/followups`, `GET /api/followups`, `GET /api/followups/{patient_id}`, `PUT /api/followups/{id}`
- **Analytics:** `GET /api/analytics/dashboard`, `GET /api/analytics/referrals`, `GET /api/analytics/facilities`, `GET /api/analytics/risk`
- **Language:** `GET /api/languages`, `POST /api/language/translate`
- **Offline Sync:** `POST /api/sync/batch`, `GET /api/sync/status`
- **Admin:** `GET /api/admin/users`, `PUT /api/admin/users/{id}`, `POST /api/admin/reset-demo`
- **Health:** `GET /api/health`

---

## Recommended Demo Walkthrough

1. **Public & Concept:** `Home` → Click **Run One-Click Demo (Age 58 Case)** → Watch the 10-step timeline showing why Ghaziabad District General Hospital (Demo) (16 km) beats Muradnagar PHC (Demo) (3.4 km).
2. **Facilities Map:** `Facilities` → Filter Emergency Ready Only, click markers on the Leaflet/OSM map.
3. **Patient Journey:** Sign in as Patient → `AI Assessment` → Enter symptoms + voice input + vitals → View top 3 suitable facilities → Create referral → Track in `My Referrals` & `Follow-ups`.
4. **Healthcare Worker Journey:** Sign in as Worker → `Patients` → Open Ramesh Kumar Patel → Record vitals & triage → `Referrals` (reroute HIGH-risk case to backup) → `Offline Sync` (simulate offline, queue draft, reconnect & sync!).
5. **Admin & Multi-Agent Command Center:** Sign in as Admin → `Analytics` (Chart.js trends) → `AI Agents` (12 live agent cards + real `agent_logs`).

---

## Troubleshooting

- **PostgreSQL connection error:** Ensure the PostgreSQL service is running and `DATABASE_URL` in `backend/.env` matches your username/password, or set `ALLOW_SQLITE_FALLBACK=true` for Demo Mode.
- **Voice input unavailable:** Web Speech API (`SpeechRecognition`) works best in Chrome/Edge. Text input always works as fallback.
- **CORS issues:** Ensure `CORS_ORIGINS` in `backend/.env` includes `http://localhost:5173`.
- **Map tiles offline:** OpenStreetMap tiles require internet; facility markers and suitability calculations still work locally.

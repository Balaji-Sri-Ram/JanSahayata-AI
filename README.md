# JanSahayata AI — Citizen–Government Grievance Mediation Platform

An AI-assisted, multi-department Civic & Railway Grievance Redressal Platform built in alignment with Government of India digital governance standards (CPGRAMS / JanSahayata). The platform connects citizens with government departments (Railways, Municipal Corporation, Water Supply & Sewerage, PWD, Electricity Board, Public Health, Education, Transport) through multi-modal grievance reporting, automated LLM categorization, simulated category-mapped object detection previews, and role-based officer resolution workflows.

---

## Architecture Overview

```text
                      CITIZEN & USER ACCESS (WEB PORTAL)
                                       │
            ┌──────────────────────────┴──────────────────────────┐
            │  Voice Notes  │  Photos & Videos  │  GPS Location   │  Formal Text
            └──────────────────────────┬──────────────────────────┘
                                       │
                                       ▼
                             ┌───────────────────┐
                             │   React 18 + Vite │
                             │  Tailwind CSS v3  │
                             │ (22 Languages UI) │
                             └─────────┬─────────┘
                                       │
            ┌──────────────────────────┼──────────────────────────┐
            ▼                          ▼                          ▼
     [Citizen Portal]          [Staff / Officer]          [Super Admin Hub]
    • Submit Grievances       • Department Inbox         • Officer Approvals
    • Track Status              • Verify & Action          • Email Change Logs
    • Dispute Resolution      • Site Inspection Proofs   • Hotspot Map & Analytics
            │                          │                          │
            └──────────────────────────┼──────────────────────────┘
                                       │ REST APIs & Multipart Uploads (JWT Protected)
                                       ▼
                           ┌────────────────────────┐
                           │ Node.js + Express API  │
                           │      (Port 5001)       │
                           └───────────┬────────────┘
                                       │
         ┌─────────────────────────────┼─────────────────────────────┐
         ▼                             ▼                             ▼
┌─────────────────┐           ┌──────────────────┐          ┌──────────────────┐
│ MongoDB Database│           │ AI Orchestration │          │ Communications   │
│ • Users & Roles │           │ • Gemini 3.5/3.8 │          │ • Nodemailer     │
│ • Complaints    │           │ • OpenRouter API │          │   (Gmail SMTP)   │
│ • Counters      │           │ • Simulated CV   │          │ • Real Email OTP │
│ • Audit Logs    │           │   (Category Map) │          │ • Simulated SMS/ │
│ • Email Requests│           │ • Whisper STT/TTS│          │   WhatsApp OTP   │
└─────────────────┘           └──────────────────┘          └──────────────────┘
```

---

## Key Features

### 1. Citizen Portal
- **Multi-Modal Grievance Reporting (`/report`)**:
  - **Text Description**: Raw citizen input formalized automatically by LLM with a 3,000-character limit.
  - **Browser Voice Recorder & Whisper STT**: Real-time microphone audio capture with playback, re-recording, and speech-to-text transcription (`/api/ai/transcribe`).
  - **AI Voice Assistance Helpline (`/voice-helpline`)**: Interactive telephone keypad, live call status panel, transcript viewer, and guided voice grievance intake state machine with Gemini TTS audio synthesis.
  - **Image & Video Evidence**: Drag-and-drop file upload with magic-byte MIME validation and simulated category-to-label bounding box previews.
  - **One-Click Geolocation**: HTML5 GPS capture for auto-tagging incident coordinates.
  - **AI Formulation Card**: Gemini-powered automatic formalization converting informal complaints into structured official grievance statements.
  - **Atomic Reference IDs**: Generates race-safe sequential IDs via an atomic MongoDB counter (e.g., `JNS-2026-000001`).
- **Grievance Tracking, Editing & Verification (`/my-complaints`, `/track`, `/complaint/:id`)**:
  - Public tracking (`GET /api/complaints/track/:id`) returns only non-PII status fields and strips emails, phone numbers, and addresses from public progress messages.
  - Edit or delete pending citizen complaints (`Submitted` / `Under Review` stages).
  - **Resolution Verification Loop**: When marked *Resolved* by an officer, the citizen can inspect proof media (served via authenticated `/uploads`) and either **Accept** (`Closed`) or **Dispute** (`Disputed`).

### 2. Department Officer & Railway Dashboard (`/staff/dashboard`, `/railway-dashboard`)
- **Department Action Hub**: Live breakdown of departmental workload, urgent cases, SLA deadlines, and overdue complaints scoped strictly to the officer's department.
- **Complaint Inspector**: Side-by-side view of citizen raw complaint vs. AI formalized statement, authenticated uploaded media, and simulated detection metadata.
- **Action Execution**:
  - Enforced status state machine (`Submitted` → `Under Review` → `Accepted` → `In Progress` → `Resolved`).
  - Public progress updates vs. **Internal Officer Notes** (`visibility: 'internal'`, stripped from all citizen-facing and public tracking responses).
  - **Related Complaints (`GET /api/staff/complaints/:id/related`)**: Surfaces up to 5 nearby (~500m) same-department, same-category grievances from the last 90 days.
  - **On-Demand Translation (`POST /api/staff/complaints/:id/translate`)**: Translates non-English citizen submissions to English via Gemini/OpenRouter and caches the result on the complaint.
  - **Real-Time Sync & Concurrency (`GET /api/staff/complaints/:id/version`)**: Lightweight version polling for live officer updates and `expectedUpdatedAt` `409 Conflict` protection on status/progress/resolve/escalate mutations.
  - On-site resolution proof upload with Haversine geo-distance verification (`proofVerification`).
  - **Department Escalation**: Elevates critical safety and unresolved issues to higher oversight cells.

### 3. Super Admin Portal (`/admin/dashboard`)
- **System Overview**: High-level platform statistics, departmental distribution metrics, and unresolved grievance escalations.
- **Hotspot Clustering Map (`/admin/dashboard?tab=hotspots`)**: Interactive India-wide and state/district boundary hotspot visualization using geospatial clustering (Leaflet / optional Google Maps) with lazy-loaded GeoJSON boundaries from `client/public/`.
- **Staff & Officer Management**: Register, activate, or deactivate department officers and assign jurisdictional categories.
- **Official Email Change Approvals**: Review and approve/reject official email address change requests submitted by officers.
- **Audit Logging**: Chronological trail of system-wide actions (`AuditLog`).

### 4. Multilingual & Accessibility Support
- **22 Scheduled Indian Languages + English**: Instant switching via `LanguageContext` with lazy-loaded JSON locale bundles under `client/src/locales/` and optional Google Translate engine synchronization.

### 5. Security & Official Communications
- **Role-Based Authentication (RBAC)**: Distinct permissions for `CITIZEN`, `EMPLOYEE`, and `SUPER_ADMIN` powered by short-lived JWTs (`2h` expiry) with `tokenVersion` revocation.
- **Account Lockout Protection**: 5-attempt / 15-minute account lockout (`failedLoginAttempts`, `lockUntil`).
- **OTP Verification**:
  - **Email OTP**: Real SMTP dispatch via Nodemailer (Gmail SMTP) with SHA-256 hashed OTPs, `crypto.timingSafeEqual`, 5-attempt cap, and 10-minute expiry.
  - **SMS / WhatsApp OTP**: Simulated in `messagingService.js` for development/demonstration (not connected to a live SMS/WhatsApp gateway).

---

## Technology Stack

### Frontend (`client/`)
- **Framework**: React 18.3 (Single Page Application)
- **Tooling & Bundler**: Vite 6.4
- **Styling**: Tailwind CSS v3, PostCSS, Autoprefixer
- **Routing**: React Router v7
- **Icons**: Lucide React
- **API Client**: Axios (with auth interceptors and authenticated Blob media fetching)
- **State & Context**: `AuthContext`, `LanguageContext` (lazy-loaded `locales/*.json`), `ToastContext`

### Backend (`server/`)
- **Runtime**: Node.js (ES Modules)
- **Server Framework**: Express.js 4.21
- **Database & ODM**: MongoDB with Mongoose 8.9
- **Authentication & Security**: `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `express-mongo-sanitize`, `zod`
- **File Uploads**: `multer` + `file-type` (magic-byte verification)
- **Email Notifications**: `nodemailer` (Gmail SMTP)
- **Testing**: Jest 30, Supertest 7, `mongodb-memory-server`

### AI & Speech Services (`server/services/ai/`)
- **Generative AI / LLM (`aiService.js`)**: Google Gemini API (`gemini-3.5-flash-lite`, `gemini-3.8-flash`, `gemini-flash-latest`) with OpenRouter fallback (`google/gemini-2.0-flash-001`, `openai/gpt-4o-mini`) and a deterministic rule-based fallback engine.
- **Computer Vision (`aiService.detectObjects`)**: Currently returns **simulated detections** from a fixed category-to-label mapping (`Simulated CV`). The `Datasets/Pothole Dataset/` directory holds reference YOLO-annotated imagery for future model training.
- **Speech-to-Text (`aiService.transcribeAudio`)**: OpenAI Whisper API (`whisper-1`), local Python Whisper (`whisper_transcribe.py`), Gemini multimodal audio (`gemini-3.5-flash-lite`, `gemini-3.8-flash`, `gemini-flash-latest`), or simulated fallback.
- **Text-to-Speech (`ttsService.js`)**: Gemini TTS (`gemini-2.5-flash-preview-tts`, `gemini-2.5-pro-preview-tts`) with local fallback.

---

## Security Features

Key security controls are implemented and verified by automated integration tests; see [SECURITY_PROGRESS.md](SECURITY_PROGRESS.md) for the full audit trail and architectural trade-offs:
- Atomic complaint ID generation (`Counter` model) and PII redaction on the public tracking endpoint.
- Authenticated `/uploads` route enforcing owner, matching department officer, or `SUPER_ADMIN` authorization with `nosniff`, `Content-Security-Policy: default-src 'none'`, and `Content-Disposition` headers.
- Magic-byte upload validation (`file-type`), strict MIME allowlists, and per-type size caps.
- Configurable `TRUST_PROXY` setting for accurate IP rate limiting behind reverse proxies.
- `JWT_SECRET` startup enforcement, 2-hour JWT expiry, `tokenVersion` revocation, 5-attempt login lockout, and SHA-256 hashed OTPs.

---

## Directory Structure

```text
JanSahayata-AI/
├── .github/
│   └── workflows/
│       └── ci.yml                        # GitHub Actions CI (server tests + client build)
├── client/                               # React 18 + Vite Frontend
│   ├── public/                           # Static GeoJSON boundaries & voice prompts
│   │   ├── geoBoundaries-IND-ADM1.geojson
│   │   ├── geoBoundariesAllStates.json   # Lazy-loaded by AdminHotspotMap
│   │   └── telangana_districts.json      # Moved out of src/ for bundle optimization
│   ├── src/
│   │   ├── components/
│   │   │   ├── case/                     # Reusable officer case-management workbench components
│   │   │   ├── helpline/                 # AI Voice Helpline keypad, transcript & orb
│   │   │   ├── AuthenticatedMedia.jsx    # Blob-fetched authenticated /uploads media
│   │   │   ├── Timeline.jsx              # Status progression timeline
│   │   │   └── ...                       # Modals, badges, header, footer, route guards
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   ├── LanguageContext.jsx       # Lazy-loading locale provider
│   │   │   └── ToastContext.jsx
│   │   ├── locales/                      # Per-language JSON translation files (13 locales)
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   │   ├── components/           # Split modals, activity tab & map helpers
│   │   │   │   ├── AdminDashboard.jsx
│   │   │   │   └── AdminHotspotMap.jsx
│   │   │   ├── auth/                     # Citizen & Staff Login / Register
│   │   │   ├── citizen/                  # Home, Report, Track, Details, Voice Helpline
│   │   │   ├── railway/                  # Railway Department Dashboard & Detail
│   │   │   └── staff/                    # Department Staff Inbox, Map & Detail
│   │   └── services/
│   │       └── api.js                    # Axios instance & endpoint wrappers
│   └── vite.config.js
├── server/                               # Node.js + Express Backend
│   ├── config/
│   │   ├── db.js                         # MongoDB connection handler
│   │   ├── departments.js                # Department registry configuration
│   │   └── security.js                   # JWT_SECRET validation & expiry config
│   ├── controllers/
│   │   ├── auth/                         # Split login, OTP & email-change controllers
│   │   ├── complaints/                   # Split citizen, tracking, AI & railway controllers
│   │   ├── adminController.js
│   │   ├── authController.js             # Barrel re-exports
│   │   ├── complaintController.js        # Barrel re-exports
│   │   └── staffController.js
│   ├── middleware/
│   │   ├── auth.js                       # JWT verification & RBAC guards
│   │   ├── rateLimiters.js               # IP & account rate limiters
│   │   ├── upload.js                     # Multer + magic-byte validation
│   │   └── validate.js                   # Zod request validation schemas
│   ├── models/
│   │   ├── AuditLog.js
│   │   ├── Complaint.js
│   │   ├── Counter.js                    # Atomic sequence counter for complaint IDs
│   │   ├── EmailChangeRequest.js
│   │   └── User.js
│   ├── routes/                           # Express route definitions
│   ├── services/
│   │   ├── ai/                           # aiService.js, ttsService.js, whisper_transcribe.py
│   │   ├── authService.js                # OTP hashing, lockout constants, JWT signing
│   │   ├── emailService.js               # Nodemailer Gmail SMTP dispatch
│   │   └── messagingService.js           # Simulated SMS/WhatsApp OTP bridge
│   ├── tests/
│   │   ├── lifecycle.test.js             # Lifecycle & RBAC integration tests
│   │   └── security.test.js              # Security & upload regression suite
│   ├── app.js                            # Express app, Helmet, CORS, auth uploads
│   ├── seed.js                           # Demo database seeder (env/random passwords)
│   └── server.js                         # HTTP server entrypoint
├── Datasets/
│   └── Pothole Dataset/                  # Reference YOLO-annotated dataset
├── SECURITY_PROGRESS.md                  # Security audit & change log
└── README.md
```

---

## Environment Variables

### Backend (`server/.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `5001` | Express server port |
| `MONGODB_URI` | Yes | `mongodb://127.0.0.1:27017/grievance_platform` | MongoDB connection string |
| `CLIENT_URL` | Yes | `http://localhost:5173` | Comma-separated allowed CORS origins |
| `NODE_ENV` | No | `development` | Environment (`development`, `production`, `test`) |
| `TRUST_PROXY` | No | `false` | Express `trust proxy` setting (`false`, `true`, hop count e.g. `1`) |
| `JWT_SECRET` | Yes | — | Signing secret (minimum 32 characters; server exits if missing) |
| `GEMINI_API_KEY` | No | — | Google Gemini API key for LLM, audio & TTS |
| `OPENROUTER_API_KEY` | No | — | OpenRouter API key (fallback LLM) |
| `LLM_PROVIDER` | No | `auto` | LLM provider priority (`gemini`, `openrouter`, `auto`) |
| `SUPER_ADMIN_EMAIL` | No | `admin@jansahayata.gov.in` | Seeded Super Admin email |
| `SUPER_ADMIN_PASSWORD` | No | Random | Seeded Super Admin password (generated if omitted) |
| `SEED_OFFICER_PASSWORD` | No | Random | Seeded officer password (generated if omitted) |
| `SEED_CITIZEN_PASSWORD` | No | Random | Seeded demo citizen password (generated if omitted) |
| `GMAIL_USER` | No | — | Gmail address for SMTP OTP and notification emails |
| `GMAIL_APP_PASSWORD` | No | — | Gmail 16-character App Password |
| `TURNSTILE_ENABLED` | No | `true` | Enable Cloudflare Turnstile verification (`false` is refused in `production`) |
| `TURNSTILE_SECRET_KEY` | Yes (when enabled) | — | Cloudflare Turnstile secret key (server exits if missing when enabled) |

### Frontend (`client/.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_URL` | No | `http://localhost:5001/api` | Backend API base URL |
| `VITE_GOOGLE_MAPS_API_KEY` | No | — | Optional Google Maps JS API key (falls back to Leaflet) |
| `VITE_TURNSTILE_SITE_KEY` | Yes | — | Cloudflare Turnstile site key for bot protection |

### Cloudflare Turnstile Setup & Local Testing

1. **Production Keys (Cloudflare Dashboard):**
   - Sign in to the [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Turnstile** → **Add Widget**.
   - Add your production domain(s) (e.g., your portal domain) and choose **Managed** (or Non-interactive) mode.
   - Copy the **Site Key** to `VITE_TURNSTILE_SITE_KEY` (`client/.env`) and the **Secret Key** to `TURNSTILE_SECRET_KEY` (`server/.env`).

2. **Local Development & Testing (Dummy Keys):**
   - **Always passes (default in `.env.example`):**
     - `VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA`
     - `TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA`
   - **Always fails (to test blocked submissions & widget reset):**
     - `VITE_TURNSTILE_SITE_KEY=2x00000000000000000000AB` (widget fails) or `TURNSTILE_SECRET_KEY=2x0000000000000000000000000000000AA` (server `siteverify` fails)
   - **WARNING:** Never use Cloudflare's dummy test keys in production.

---

## Getting Started

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v18.0 or higher; CI runs Node 20)
- [MongoDB](https://www.mongodb.com/) (running locally on port 27017 or MongoDB Atlas connection URI)

### 2. Backend Setup
```bash
cd server
cp .env.example .env   # Fill in JWT_SECRET (32+ chars) and MongoDB URI
npm install

# Seed the database with fictional demo users, officers, and complaints
npm run seed

# Start development server
npm run dev
# Backend runs on http://localhost:5001
```

### 3. Frontend Setup
```bash
cd client
cp .env.example .env   # Optional: configure VITE_API_URL or VITE_GOOGLE_MAPS_API_KEY
npm install

# Start Vite development server
npm run dev
# Frontend runs on http://localhost:5173
```

---

## How to Run Tests

Backend integration and security tests use Jest, Supertest, and `mongodb-memory-server` (no external MongoDB instance required):

```bash
cd server
npm test
```

Frontend production build verification:

```bash
cd client
npm run build
```

Both checks run automatically on push and pull requests to `main` via `.github/workflows/ci.yml`.

---

## Screenshots

Placeholder paths for capstone submission screenshots under `docs/screenshots/`:
- Citizen Portal & Grievance Submission: `docs/screenshots/citizen-portal.png`
- Public Grievance Tracking & Timeline: `docs/screenshots/complaint-tracking.png`
- Department Officer Dashboard & Inspector: `docs/screenshots/staff-dashboard.png`
- Super Admin India Hotspot Map: `docs/screenshots/admin-hotspot-map.png`

---

## Known Limitations

- **Simulated Computer Vision**: `aiService.detectObjects` returns deterministic category-mapped bounding boxes rather than running a trained YOLOv8 model.
- **Simulated SMS & WhatsApp OTP**: `messagingService.js` simulates SMS and WhatsApp OTP delivery; only Email OTP via Gmail SMTP is live.
- **JWT Storage in `localStorage`**: The client stores the 2-hour JWT in `localStorage` rather than an `httpOnly` cookie; see [SECURITY_PROGRESS.md](SECURITY_PROGRESS.md) for the documented trade-off and mitigating controls.

---

## Future Work

- **Real YOLOv8 Inference**: Deploy a trained YOLOv8 model (using `Datasets/Pothole Dataset/`) behind a dedicated inference service and connect it to `aiService.detectObjects`.
- **Live SMS / WhatsApp Gateway**: Integrate a production provider (e.g., Twilio or MSG91) into `messagingService.js`.
- **`httpOnly` Cookie Authentication**: Migrate JWT transport from `localStorage` to `httpOnly`, `Secure`, `SameSite` cookies with double-submit CSRF tokens.

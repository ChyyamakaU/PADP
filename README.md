# PADP — Plateau Agricultural Development Programme Portal

A dual-purpose digital prototype built for the **Plateau Agricultural Development Programme (PADP)** in Plateau State, Nigeria:

1. **Public Institutional Website (`/`)** — Provides Plateau State farmers and stakeholders with extension coverage across 3 Agricultural Zones and 17 Local Government Areas (LGAs), live agronomic advisories and field alerts, active and upcoming community programmes, an interactive offline USSD preview (`*384*7237#`), and NDPA 2023-compliant online farmer self-registration.
2. **Internal Staff Portal & M&E Workspace (`/staff`)** — Authenticated Monitoring & Evaluation (M&E) and field operations platform for authorized PADP personnel with 3-tier role-based access control (RBAC) and strict geographic isolation (`Zone → Block → Cell → Village`).

**Scope:** This platform operates strictly within a **non-commercial agricultural extension, agronomic advisory, farmer registry, community training, and M&E scope**. It contains no commercial sales or marketplace features.

---

## Key Features

### Public Website (`client/src/pages/PublicWebsitePage.jsx`)

- **Sticky Institutional Header & Mobile Menu:** Five section links (`Home`, `Mission`, `Coverage`, `Advisories`, `Programmes`), primary farmer registration CTA, and a quick return button for signed-in staff.
- **Hero Section & Live Verified Metrics:** Institutional overview, service highlights (`Free Crop Advisories`, `Village Extension Agents`, `*384*7237# Offline Access`), and a live stat card displaying verified farmer counts and agricultural zones fetched from `/api/public/overview`.
- **Institutional & Development Partners Strip:** Continuous CSS marquee (pausing on hover and respecting `prefers-reduced-motion`) highlighting institutional partners including Plateau State Government, Federal Government of Nigeria, African Development Bank, Afar Data Farm, IITA, Guch Agro, and Riyom & Local Government Councils.
- **Mission & Interactive 7-Discipline Switcher (`#mission`):** Tabbed overview of PADP's seven extension disciplines (*Crops*, *Livestock*, *Agroforestry*, *Home & Rural Economics*, *Horticulture*, *Engineering*, and *Extension Services Delivery*) with key field guidance.
- **Quick Access Split Selector:** Interactive numbered two-column selector (`01` Register as a Farmer, `02` Read Crop Advisories, `03` Training & WIA Programmes, `04` Find Your Zone & LGA) with live detail previews and action buttons.
- **Coverage & Delivery 4-Step Pipeline (`#coverage`):** Visualizes PADP's field delivery chain from `01 Zonal Coordination` (Northern — Jos, Central — Pankshin, Southern — Shendam) → `02 Block Supervision` (LGA-level oversight) → `03 Extension Cell` (Village Extension Agent / VEA) → `04 Farming Communities` (Villages, WIA Groups & Farmers).
- **Filterable Advisories & Field Alerts (`#advisories`):** Live published agronomic advisories with dynamic topic filter chips, crop focus tags, zone scope, author job title (no personal staff details), and a `Read Full` modal.
- **Scrollable Community Programmes (`#programmes`):** Snap-scrolling horizontal card rail with scroll progress indicator featuring `ACTIVE` and `PLANNED` training workshops, Women in Agriculture (WIA) clinics, crop demonstration plots, on-farm trials, and community outreach initiatives.
- **Offline Phone Access / Interactive USSD Preview (`#ussd`):** Auto-playing and interactive feature-phone preview (`InteractiveUssdPhone.jsx`) demonstrating `*384*7237#` workflows (`1. Register`, `2. Extension Help`, `3. Check Status`, `4. Programmes`) for basic GSM phones without internet access.
- **Public Farmer Self-Registration Modal:** Online registration form (`POST /api/public/register`) with cascading Zone and LGA/Block selection, primary crops, optional farm size, and mandatory NDPA 2023 consent checkbox. Returns a unique `PADP-...` reference code in `PENDING` verification status.

### Staff Portal & Administration (`client/src/pages/`)

Access is enforced server-side via JWT authentication, role guards, and parameterized geographic scoping (`server/src/utils/scope.js`):

| Role | Level | Operational Scope & Capabilities |
| :--- | :--- | :--- |
| `PM` (Programme Manager) | Level 1 • HQ Admin | State-wide oversight across all zones; zone-filtered M&E dashboard; farmer registration, verification, and CSV export; state-wide or zonal advisory and programme publishing; Zone/Block/Cell/Village management; staff account creation and activation/deactivation; full audit trail and USSD gateway logs. |
| `ZONAL_SUPERVISOR` | Level 2 • Zonal Supervisor | Strictly scoped to assigned Agricultural Zone; zonal M&E metrics and farmer CSV export; verify/reject pending farmers and assign Block/Cell/Village; log visits and respond to queries; publish zonal advisories; create zonal programmes; add villages in-zone; view zone-scoped staff, audit logs, and USSD logs. |
| `FIELD_OFFICER` (VEA) | Level 3 • Field Operations | Strictly scoped to assigned Zone, Block, and Cell; officer-assisted farmer registration (submitted as `PENDING`); log field visits and complete follow-ups; log and respond to support queries; enroll scoped farmers into eligible programmes and record attendance; test the USSD simulator. Restricted from verification, publishing, CSV exports, Org & Audit Administration, and raw USSD gateway logs. |

**Authenticated Modules:**

- **M&E Dashboard (`DashboardPage.jsx`):** Six real-time KPI cards (Registered Farmers, Verification Rate, Extension Coverage, Follow-Up Completion, Active Programmes, Open Support Queries), zonal or Block/Cell performance breakdown table, zone filter (`PM`), and CSV export (`PM`, `ZONAL_SUPERVISOR`).
- **Farmer Registry (`FarmersPage.jsx`):** Search and filter farmers by verification status (`VERIFIED`, `PENDING`, `REJECTED`), registration source (`OFFICER_ASSISTED`, `WEB_PUBLIC`, `USSD`), and WIA membership; register new farmers with cascading geography; verify/reject pending farmers and assign geographic hierarchy (`PM`, `ZONAL_SUPERVISOR`).
- **Extension Hub (`ExtensionPage.jsx`):** Three sub-tabs for **Field Visits** (log visits and track/complete scheduled follow-ups), **Support Queries** (manage Officer and USSD queries through `OPEN`, `IN_PROGRESS`, and `RESOLVED`), and **Advisories / Info Centre** (view scoped advisories and publish new bulletins for `PM` and `ZONAL_SUPERVISOR`).
- **Programmes (`ProgrammesPage.jsx`):** Create and monitor extension programmes across five categories (`TRAINING_WORKSHOP`, `WIA_INITIATIVE`, `CROP_DEMONSTRATION`, `ON_FARM_TRIAL`, `COMMUNITY_OUTREACH`), track enrollment vs. target progress, enroll eligible farmers, and update attendance (`ENROLLED`, `ATTENDED`, `COMPLETED`, `ABSENT`).
- **USSD Simulator (`UssdSimulatorPage.jsx`):** Switch between `Auto-Play Preview` and `Live Database Mode` (`POST /api/ussd/simulate`) with preset Nigerian SIM numbers, plus role-restricted recent USSD gateway logs (`PM`, `ZONAL_SUPERVISOR`).
- **Org & Audit Administration (`AdminPage.jsx`):** Available to `PM` and `ZONAL_SUPERVISOR`; manages HQ Departments and the nested `Zone → Block → Cell → Village` tree, Staff Accounts directory (with `PM` provisioning and status toggles), the read-only Security Audit Trail, and Level 1 **News & Updates** publishing (draft/publish, edit, unpublish, delete) with every mutation recorded in the audit trail.
- **Permissions Inspector (`Layout.jsx`):** Built-in `My Permissions` modal displaying the current staff member's tier, assigned geographic boundary, permitted actions, and server-enforced restrictions.

### PADP AI (Issue #1, in progress)

- **Backend AI Assist (`POST /api/ai/assist`)**: Gemini-powered multimodal extension assistant (text + optional crop photo) for `farmer` and `vea` modes, with English/Hausa support, Plateau agronomy guardrails, non-commercial restrictions, image validation, and per-IP rate limiting.
- **VEA Escalation (`POST /api/ai/escalate`)**: Logs farmer AI cases for Block VEA review (staff-scoped case listing/update endpoints: `GET/PATCH /api/ai/escalations`). No personal contact details are exposed publicly.


---

## Tech Stack

| Layer | Technologies & Packages |
| :--- | :--- |
| **Frontend** | React (`^18.3.1`), React DOM (`^18.3.1`), Vite (`^6.0.11`, `@vitejs/plugin-react ^4.3.4`), Lucide React (`^0.475.0`), native Fetch API |
| **Styling** | Tailwind CSS (`^3.4.17`), PostCSS (`^8.4.49`), Autoprefixer (`^10.4.20`), Google Fonts (`Plus Jakarta Sans`) |
| **Backend** | Node.js (ES Modules), Express (`^5.1.0`), Zod (`^3.24.2`), dotenv (`^16.4.7`) |
| **Database** | PostgreSQL (`pgcrypto` extension), `pg` (`^8.14.1`) connection pool & parameterized SQL (`server/sql/schema.sql`, no ORM) |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken ^9.0.2`), `bcryptjs` (`^3.0.2`), `helmet` (`^8.1.0`), `cors` (`^2.8.5`), `express-rate-limit` (`^7.5.0`), RBAC + geographic isolation, immutable `audit_logs` |
| **Deployment Config** | Vercel SPA rewrites (`client/vercel.json`); Express reverse-proxy support (`trust proxy`), configurable `CORS_ORIGIN` and `DATABASE_SSL` |

---

## Project Structure

```text
PADP/
├── client/                          # React + Vite frontend
│   ├── public/
│   │   ├── favicon.svg
│   │   ├── image/                   # Hero & Plateau agricultural imagery
│   │   └── partnerLogo/             # Institutional partner logos
│   ├── src/
│   │   ├── api/
│   │   │   └── client.js            # Fetch wrapper, auth header & CSV download helper
│   │   ├── components/
│   │   │   ├── InteractiveUssdPhone.jsx
│   │   │   ├── Layout.jsx           # Staff portal sidebar, header & permissions modal
│   │   │   ├── Modal.jsx
│   │   │   ├── StatCard.jsx
│   │   │   └── StatusBadge.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx      # JWT hydration, login/logout & role helpers
│   │   ├── pages/
│   │   │   ├── PublicWebsitePage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── FarmersPage.jsx
│   │   │   ├── ExtensionPage.jsx
│   │   │   ├── ProgrammesPage.jsx
│   │   │   ├── UssdSimulatorPage.jsx
│   │   │   └── AdminPage.jsx
│   │   ├── App.jsx                  # Public (/) vs Staff Portal (/staff) router shell
│   │   ├── index.css                # Tailwind layers, component classes & marquee animation
│   │   └── main.jsx
│   ├── index.html                   # Plus Jakarta Sans font & root document
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js           # Custom padp emerald scale & typography config
│   ├── vercel.json                  # SPA rewrite rules for Vercel
│   └── vite.config.js               # Dev server on port 5173 (strictPort)
├── server/                          # Express + PostgreSQL REST API
│   ├── sql/
│   │   └── schema.sql               # 14 relational tables, constraints & indexes
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js                # pg Pool, query() & withTransaction() helpers
│   │   │   └── env.js               # Zod-validated environment configuration
│   │   ├── middleware/
│   │   │   ├── audit.js             # Immutable audit_logs writer & client IP extractor
│   │   │   ├── auth.js              # JWT authenticate & requireRoles middleware
│   │   │   └── validate.js          # Zod request body validation middleware
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── dashboard.routes.js
│   │   │   ├── extension.routes.js
│   │   │   ├── farmers.routes.js
│   │   │   ├── geography.routes.js
│   │   │   ├── programmes.routes.js
│   │   │   ├── public.routes.js
│   │   │   └── ussd.routes.js
│   │   ├── scripts/
│   │   │   └── setupDb.js           # Schema applier, reset utility & Plateau demo seeder
│   │   ├── utils/
│   │   │   ├── codes.js             # Reference code generators & Nigerian phone normalizer
│   │   │   ├── csv.js               # CSV serializer for farmer exports
│   │   │   └── scope.js             # Geographic isolation & hierarchy validation
│   │   └── index.js                 # Express app setup, security middleware & routes
│   └── package.json
├── .gitignore
└── README.md
```

---

## Getting Started (Local Development)

### Prerequisites

- **Node.js** `18.11+` or `20+` LTS (required for Express 5, Vite 6, ES Modules, and `node --watch`) and **npm**.
- **PostgreSQL** `14+` (local instance or managed PostgreSQL such as Neon) with permission to enable the `pgcrypto` extension.

### 1. Install Dependencies

Install backend and frontend packages separately:

```bash
cd server
npm install

cd ../client
npm install
```

### 2. Configure Environment Variables

Create `server/.env` and `client/.env` locally (both are ignored by `.gitignore`). Never commit real credentials or secrets.

#### `server/.env`

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | No | `development` | Runtime environment (`development`, `test`, or `production`). |
| `PORT` | No | `5000` | Port for the Express API server. |
| `DATABASE_URL` | **Yes** | — | PostgreSQL connection URI. |
| `DATABASE_SSL` | No | `true` | Set to `false` for local PostgreSQL without SSL; keep `true` for hosted DBs like Neon. |
| `JWT_SECRET` | **Yes** | — | Signing secret for staff JWTs (minimum 16 characters). |
| `JWT_EXPIRES_IN` | No | `8h` | JWT token lifetime (e.g., `8h`). |
| `CORS_ORIGIN` | No | `http://localhost:5173` | Comma-separated list of allowed frontend origins. |
| `USSD_WEBHOOK_SECRET` | No | — | Optional shared secret verified against the `x-ussd-secret` header on `POST /api/ussd/callback`. |
| `ALLOW_PUBLIC_USSD_CALLBACK` | No | `true` | Set to `false` to strictly require `USSD_WEBHOOK_SECRET` on the USSD webhook callback. |
| `GEMINI_API_KEY` | No (required for PADP AI) | — | Google Gemini API key used only by the backend AI service (`server/`). Never expose in `client/`. |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Gemini model used by `POST /api/ai/assist`. |
| `AI_RATE_LIMIT_MAX` | No | `20` | Max AI assist requests per IP per 15-minute window. |

```dotenv
# server/.env (example placeholders)
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://<db_user>:<db_password>@<db_host>:<db_port>/<db_name>
DATABASE_SSL=true
JWT_SECRET=<replace_with_a_strong_random_secret_min_16_chars>
JWT_EXPIRES_IN=8h
CORS_ORIGIN=http://localhost:5173
USSD_WEBHOOK_SECRET=<optional_ussd_gateway_shared_secret>
ALLOW_PUBLIC_USSD_CALLBACK=true
GEMINI_API_KEY=<your_gemini_api_key>
GEMINI_MODEL=gemini-3.5-flash-lite
AI_RATE_LIMIT_MAX=20
```

#### `client/.env`

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `VITE_API_URL` | No | `http://localhost:5000/api` | Base URL for the PADP backend REST API. |

```dotenv
# client/.env (example placeholder)
VITE_API_URL=http://localhost:5000/api
```

### 3. Initialize Database & Seed Demo Data

From the `server/` directory, apply `server/sql/schema.sql` and seed the Plateau State demo dataset (7 HQ departments, 3 demo zones, 6 blocks, 8 cells, 16 villages, 4 demo staff accounts, 8 farmers, 3 extension visits, 2 USSD queries/logs, 2 published advisories, 3 programmes, and 5 enrollments):

```bash
cd server
npm run db:setup
```

`npm run db:setup` is idempotent and skips seeding if zones already exist. To drop all tables, reapply the schema, and re-seed from scratch in local development:

```bash
cd server
npm run db:reset
```

> **Demo Staff Accounts:** After seeding, demo accounts across all three RBAC levels (`pm@padp.demo`, `zonal.north@padp.demo`, `zonal.central@padp.demo`, and `officer.heipang@padp.demo`) are available via the collapsible **MVP Demo Credentials** selector on the `/staff` sign-in page (defined in `server/src/scripts/setupDb.js`).

### 4. Run Backend and Frontend Locally

Open two terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd server
npm run dev
```

```bash
# Terminal 2 — Frontend App (http://localhost:5173)
cd client
npm run dev
```

- Public Website: `http://localhost:5173/`
- Staff Portal: `http://localhost:5173/staff`
- API Health Check: `http://localhost:5000/api/health`

---

## Available Scripts

### Server (`server/package.json`)

| Script | Command | Description |
| :--- | :--- | :--- |
| `npm run dev` | `node --watch src/index.js` | Starts the Express API with Node's native file watcher. |
| `npm start` | `node src/index.js` | Starts the Express API in standard mode. |
| `npm run db:setup` | `node src/scripts/setupDb.js` | Applies `sql/schema.sql` and seeds demo records if the database is empty. |
| `npm run db:reset` | `node src/scripts/setupDb.js --reset` | Drops all 14 tables (`CASCADE`), reapplies the schema, and re-seeds demo data. |

### Client (`client/package.json`)

| Script | Command | Description |
| :--- | :--- | :--- |
| `npm run dev` | `vite` | Launches the Vite development server on port `5173` (`strictPort: true`). |
| `npm run build` | `vite build` | Builds the production static bundle into `client/dist/`. |
| `npm run preview` | `vite preview` | Serves the built production bundle locally for verification. |

---

## API Overview

All endpoints under `/api` are rate-limited (`400` requests / 15 minutes globally; `25` requests / 15 minutes on `/api/auth/login`; `15` requests / 15 minutes on `/api/public/register`).

| Base Path | Key Endpoints | Access Level | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/health` | `GET /` | Public | Verifies API uptime and PostgreSQL connectivity. |
| `/api/public` | `GET /overview`, `POST /register` | Public | Returns non-personal public stats (verified farmer counts, zones, blocks, departments, published advisories, active/planned programmes) and handles NDPA 2023-compliant farmer self-registration. |
| `/api/auth` | `POST /login`, `GET /me`, `POST /change-password`, `GET /users`, `POST /users`, `PATCH /users/:id/status` | Mixed (Public login; Authenticated Staff; `PM`/`ZONAL_SUPERVISOR` directory; `PM`-only provisioning & status toggle) | Staff authentication, profile session lookup, password changes, and staff account administration. |
| `/api/geography` | `GET /tree`, `POST /zones`, `POST /blocks`, `POST /cells`, `POST /villages` | Authenticated Staff (`PM` for zones/blocks/cells; `PM` & `ZONAL_SUPERVISOR` for villages) | Reads and manages HQ departments and the `Zone → Block → Cell → Village` hierarchy. |
| `/api/farmers` | `GET /`, `POST /`, `PATCH /:id/verify` | Authenticated Staff (geo-scoped; `PM` & `ZONAL_SUPERVISOR` for verification) | Lists/filters registered farmers, performs officer-assisted registration, and verifies/rejects records with Block/Cell/Village assignment. |
| `/api/extension` | `GET`/`POST /visits`, `PATCH /visits/:id/follow-up`, `GET`/`POST /queries`, `PATCH /queries/:id`, `GET`/`POST /advisories` | Authenticated Staff (geo-scoped; `PM` & `ZONAL_SUPERVISOR` to publish advisories) | Manages field extension visits and follow-ups, farmer support queries (Officer & USSD), and agronomic advisories. |
| `/api/programmes` | `GET /`, `POST /`, `GET`/`POST /:id/enrollments` | Authenticated Staff (geo-scoped; `PM` & `ZONAL_SUPERVISOR` to create programmes) | Manages extension programmes, farmer enrollment, and attendance tracking. |
| `/api/dashboard` | `GET /metrics`, `GET /export/farmers.csv`, `GET /audit-logs` | Authenticated Staff (geo-scoped; `PM` & `ZONAL_SUPERVISOR` for CSV export & audit logs) | Computes real-time M&E KPIs and zonal breakdowns, exports farmers CSV, and exposes the immutable audit trail. |
| `/api/ussd` | `POST /callback`, `POST /simulate`, `GET /logs` | Mixed (Telecom webhook callback with optional `x-ussd-secret`; Authenticated Staff for simulator; `PM` & `ZONAL_SUPERVISOR` for logs) | Runs the `*384*7237#` USSD session state machine, live staff simulator, and scoped USSD session logs. |
| `/api/news` | `GET /`, `GET /all`, `POST /`, `PATCH /:id`, `DELETE /:id` | Public read of `PUBLISHED` articles; Level 1 HQ Admin only for drafts and all mutations | Powers the public News & Updates section and the staff portal publishing workflow, with every mutation recorded in `audit_logs`. |

---

## Design & Institutional Standards

Contributors should preserve the following UI and content conventions across the portal:

- **Typography:** Use **Plus Jakarta Sans** globally (loaded in `client/index.html` and configured as the default `font-sans` stack in `client/tailwind.config.js` and `client/src/index.css`).
- **Flat Solid Institutional Palette:** Use solid emerald greens (`emerald-700`, `emerald-800`, `emerald-950`, and the `padp-*` scale), dark slate (`slate-900`, `slate-950`), and crisp white/stone surfaces (`white`, `stone-50`, `stone-200`). **No CSS gradients** and **no yellow, amber, or gold** color tokens.
- **Minimalist Spacing Without Horizontal Dividers:** Separate layout sections using generous whitespace, surface contrast (`bg-white` vs. `bg-stone-50`), and card containers rather than horizontal divider lines (`<hr>`, `border-t`, `border-b`).
- **Verified Counts & Non-Commercial Language:** Public metrics must report **verified-only** farmer counts (as returned by `/api/public/overview`). Maintain clear, strictly non-commercial agricultural extension and advisory wording throughout—zero commercial sales terminology.

---

## Privacy, Data Protection & Prototype Notice

- **MVP / Prototype Disclaimer:** This portal is an MVP prototype for PADP extension management and public agricultural information. Demo agricultural zones and sample records are displayed pending official Plateau State boundary validation.
- **Nigeria Data Protection Act (NDPA 2023):** No personal farmer or staff contact details are exposed on public pages or `/api/public/*` responses. Public farmer self-registration requires explicit data-processing consent, uses privacy-preserving duplicate checks, and returns only a reference code. Sensitive operational data—including CSV exports, audit trails, and raw USSD gateway logs—is restricted server-side to `PM` and `ZONAL_SUPERVISOR` accounts.

---

## Contact & Institutional Reference

- **PADP Headquarters:** PMB 2119, Dogon Dutse, Jos, Plateau State, Nigeria
- **Official Facebook:** [`@adpjos`](https://www.facebook.com/adpjos/)

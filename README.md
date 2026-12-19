# DevFlow

Developer-focused project and task management workspace for solo developers and small engineering teams. Built with React 19, Vite, Tailwind CSS, Node.js, Express 5, and MongoDB/Mongoose.

## Key Features
- **Authentication & Account Security**: JWT auth, email OTP verification for registration, forgotten-password recovery, verified email changes, session revocation, avatar uploads, and safe account deletion.
- **Workspaces & Team Collaboration**: Personal and team workspaces, owner/admin/member permissions, ownership transfer, archive/restore, empty workspace deletion, invitations (email or in-app inbox), workload overview, and live SSE notifications.
- **Projects & Tasks**: Shared and restricted-visibility projects, start/due dates, categories, tags, milestones, templates, archive/restore, task details, My Tasks, drag-and-drop & keyboard-accessible Kanban with persisted ordering, subtasks, checklists, comments/mentions, private attachments, dependencies, history, and bulk edits.
- **Calendar & Productivity**: Month/week/agenda calendar views, UTC date-only deadlines, saved IANA time zone preferences, opt-in deadline reminders, Gantt-style project timeline, and persistent private task timers.
- **Developer & Agile Tools**: Task-backed bug/issue tracker, backlog, story points, sprint lifecycle (planned/active/completed with rollover), Markdown documentation with safe rendering, code snippets, and versioned release changelogs.
- **Optional GitHub Integration**: Read-only GitHub App OAuth (PKCE), encrypted user tokens, repository linking, commits/branches/PRs/issues, deduplicated issue import, task references, and signed webhook processing.
- **Analytics & Reporting**: Live workspace dashboard, UTC date-range reports (7/30/90 days), completion and reopen trends, sprint velocity and burndown, workload and project breakdowns, formula-safe CSV export, and server-side PDF export (`pdfkit`).
- **Optional AI Assistant**: Consent-gated, review-before-save task/subtask draft generation, project summary & delay insights, and Markdown doc outlines (cleanly disabled when no provider key is configured).

## Project Structure
```text
devflow/
├── client/              # React 19 + Vite + Tailwind CSS SPA
│   └── src/
│       ├── api/         # Axios REST adapters
│       ├── components/  # Shared shell, layout, and UI primitives
│       ├── context/     # Auth, Workspace, Layout, and Theme state
│       ├── features/    # Dashboard, Project, Task, Workspace, Calendar, Developer, GitHub, Analytics, AI
│       ├── hooks/       # Custom hooks
│       ├── layouts/     # Auth and Dashboard layouts
│       ├── lib/         # Utilities and permissions
│       ├── pages/       # Landing, Auth, Dashboard, Analytics, Activity, Settings, NotFound
│       └── routes/      # Public and protected routes
├── server/              # Express 5 + Mongoose REST API
│   ├── config/          # DB connection and runtime validation
│   ├── controllers/     # HTTP handlers
│   ├── middleware/      # Auth, rate limiting, security headers
│   ├── models/          # Mongoose schemas
│   ├── routes/          # Express routers
│   └── utils/           # Access policies, reporting, exports, mail, GitHub, AI, demo store
├── docs/                # PRD, Architecture, Design System, Phases, Rules
├── .github/workflows/   # GitHub Actions CI (server syntax, client lint & build)
└── docker-compose.yml   # Local MongoDB + API + Nginx SPA setup
```

## Documentation
- [Product Requirements (PRD)](./docs/prd.md)
- [System Architecture](./docs/architecture.md)
- [Design System](./docs/design.md)
- [Phase Ledger](./docs/phases.md)
- [Engineering Rules](./docs/rules.md)

## Local Setup

### Prerequisites
- Node.js `>= 22.13` (recommended) or `>= 20.19`
- MongoDB (local replica set recommended for multi-document transactions, or Docker Compose)

### 1. Environment Variables
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Set a strong `JWT_SECRET`, `MONGODB_URI`, and `CORS_ORIGIN` in `server/.env`. Optional integrations (all disabled cleanly when unset):
- **Mail Relay** (`MAIL_RELAY_URL`, `MAIL_RELAY_TOKEN`, `MAIL_FROM`, `INVITATION_PUBLIC_ORIGIN`)
- **GitHub App** (`GITHUB_APP_ID`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_TOKEN_KEY`, `GITHUB_WEBHOOK_SECRET`, `GITHUB_CALLBACK_ORIGIN`)
- **AI Relay** (`AI_PROVIDER_URL`, `AI_PROVIDER_KEY`, `AI_PROVIDER_MODEL`)

### 2. Install & Run
```bash
npm --prefix server install
npm --prefix client install
npm run dev:server
npm run dev:client
```
- API: `http://localhost:5000` (`GET /api/health`)
- Client: `http://localhost:5173`

## Verification Scripts
```bash
npm run lint    # ESLint on client
npm run build   # Vite production bundle
```

## Docker Deployment
```bash
JWT_SECRET="replace-with-strong-secret" docker compose up --build
```
- Frontend (Nginx + `/api` proxy): `http://localhost:8080`
- Backend API: `http://localhost:5000`

## Status of Optional External Integrations
- **Live Email (OTP, recovery, email invitations)**: Deferred pending approved HTTPS mail relay credentials.
- **Live GitHub App**: Implemented with read-only App OAuth and signed webhooks; pending live GitHub App credentials and test repository.
- **Live AI Provider**: Implemented as an optional, consent-gated server relay; disabled until configured.
- **Payments / Monetization**: Intentionally excluded from scope.

# DevFlow

Full-stack developer workspace, project, and task management platform built with React, Vite, Tailwind CSS, Node.js, Express 5, and MongoDB.

## Features
- **Authentication & Settings**: JWT authentication (`register`, `login`, persistent session `/api/auth/me`), profile editing (`PUT /api/auth/profile`), and password updates (`PUT /api/auth/password`).
- **Dynamic Dashboard**: Live workspace KPI cards, upcoming tasks, recent activity feed, project progress overview, and workspace team overview (`/api/dashboard/summary`).
- **Projects & Tasks**: Full CRUD for owner-scoped projects and tasks, project detail view (`/dashboard/projects/:id`), list & Kanban board views (`/dashboard/tasks`), and automatic project progress recalculation.
- **Workspaces & Team**: Multi-workspace switcher in the sidebar, workspace creation, member invitations by email, and role management (`Owner`, `Admin`, `Member`).
- **Activity, Analytics & Global Search**: Audit feed with unread notification popover, 7-day task velocity & status/priority analytics (`/dashboard/analytics`), and `Ctrl + K` global search across projects and tasks.
- **Security & Testing**: Security headers, rate limiting on API and auth endpoints, strict CORS origin allowlisting, automated `node --test` suites for backend & frontend, Docker support, and GitHub Actions CI.

## Project Structure
```text
devflow/
├── client/          # React 19 + Vite + Tailwind CSS SPA
├── server/          # Express 5 + Mongoose REST API
├── docs/            # PRD, Architecture, Phases, and Design System
├── .github/         # GitHub Actions CI workflow
└── docker-compose.yml
```

## Documentation
- [Product Requirements (PRD)](./docs/prd.md)
- [System Architecture](./docs/architecture.md)
- [Development Phases](./docs/phases.md)
- [Design System](./docs/design.md)

## Local Setup

### Prerequisites
- Node.js `>= 20` (tested with Node `22`)
- MongoDB running locally on `127.0.0.1:27017` (or a MongoDB Atlas URI)

### 1. Configure Environment Variables
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Update `server/.env` with your `MONGODB_URI`, `JWT_SECRET`, and `CORS_ORIGIN`.

### 2. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 3. Run Development Servers
In two terminals:
```bash
npm run dev:server
npm run dev:client
```
- API runs at `http://localhost:5000` (`GET /api/health`)
- Client runs at `http://localhost:5173`

## Testing & Verification
```bash
npm run lint         # ESLint on client
npm run test:server  # Backend Express API, auth, CORS, rate-limit & sync tests
npm run test:client  # Frontend utility & React SSR component tests
npm run build        # Vite production bundle
```

## Docker Deployment
```bash
docker compose up --build
```
- Frontend (Nginx + `/api` proxy): `http://localhost:8080`
- Backend API: `http://localhost:5000`

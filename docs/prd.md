# DevFlow — Product Requirements Document (PRD)

## 1. Overview
**DevFlow** is a full-stack workspace, project, and task management web application built for developers and small engineering teams. It provides a unified dark-mode dashboard to authenticate users, manage projects, track tasks, monitor team activity, and analyze workspace progress.

---

## 2. Problem Statement
Developers and small teams often juggle fragmented tools for tracking project milestones, daily tasks, and workspace updates. DevFlow consolidates project tracking, task prioritization, team collaboration, and workspace analytics into a single fast, clean interface.

---

## 3. Target Users
- **Solo Developers**: Tracking personal builds, freelance work, and milestones.
- **Small Engineering Teams**: Collaborating on shared projects, tasks, and deadlines inside a workspace.

---

## 4. Core Functional Requirements

### 4.1 Authentication & User Management
| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-AUTH-01 | User registration with name, email, and password (min 6 chars) | P0 | Implemented (Backend + Frontend) |
| FR-AUTH-02 | User login with email and password returning JWT | P0 | Implemented |
| FR-AUTH-03 | Persistent session restore via `GET /api/auth/me` | P0 | Implemented |
| FR-AUTH-04 | Protected & public route guards (`ProtectedRoute`, `PublicRoute`) | P0 | Implemented |
| FR-AUTH-05 | Logout with token cleanup and redirect to `/login` | P0 | Implemented |
| FR-AUTH-06 | User profile & settings management (name, avatar, password) | P1 | Pending (Phase 4) |

### 4.2 Dashboard Overview
| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-DASH-01 | Personalized greeting header (`Good Morning, <User>`) | P0 | Implemented |
| FR-DASH-02 | Workspace KPI summary cards (Active Projects, Tasks Pending, Completed Tasks, Completed Projects) | P1 | Implemented (Live `/api/dashboard/summary`) |
| FR-DASH-03 | Upcoming Tasks panel with priority & project indicators | P1 | Implemented (Live `/api/dashboard/summary`) |
| FR-DASH-04 | Recent Activity feed | P1 | Implemented (Derived from Projects/Tasks; dedicated Activity log in Phase 4) |
| FR-DASH-05 | Projects Overview progress list | P1 | Implemented (Live `/api/dashboard/summary`) |
| FR-DASH-06 | Team Overview panel | P2 | Pending (Phase 4) |

### 4.3 Project Management (CRUD)
| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-PROJ-01 | List projects owned by the authenticated user | P0 | Implemented |
| FR-PROJ-02 | Create new project (name, description, status, dueDate) | P0 | Implemented |
| FR-PROJ-03 | Edit existing project via modal form | P0 | Implemented |
| FR-PROJ-04 | Delete project with confirmation modal | P0 | Implemented |
| FR-PROJ-05 | Search by project name, filter by status (`Active`, `Review`, `Completed`), sort by newest/progress/due date | P0 | Implemented |
| FR-PROJ-06 | View single project detail page (`/dashboard/projects/:id`) | P1 | Implemented |
| FR-PROJ-07 | Automatic computation of `progress` and `tasks` count from linked tasks | P1 | Implemented |

### 4.4 Task Management (Phase 3 — Implemented)
| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-TASK-01 | Create, edit, and delete tasks linked to a project | P1 | Implemented |
| FR-TASK-02 | Task status workflow (`Todo`, `In Progress`, `Review`, `Done`) and priority (`low`, `medium`, `high`) | P1 | Implemented |
| FR-TASK-03 | Dedicated `/dashboard/tasks` view (List & Board) with filters | P1 | Implemented |

### 4.5 Workspace, Team, Activity & Analytics (Planned — Phase 4)
| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-WORK-01 | Multi-workspace switching from sidebar workspace selector | P2 | Pending |
| FR-TEAM-01 | Invite/manage team members and roles (`/dashboard/team`) | P2 | Pending (Placeholder route active) |
| FR-ACT-01 | Audit/activity stream for project & task events (`/dashboard/activity`) | P2 | Pending (Placeholder route active) |
| FR-ANA-01 | Charts & velocity metrics (`/dashboard/analytics`) | P2 | Pending (Placeholder route active) |
| FR-NAV-01 | Global `Ctrl + K` command/search bar and live notification drawer | P2 | Pending |

---

## 5. Non-Functional Requirements
- **Security**: Passwords hashed with `bcryptjs`; JWT signed with `JWT_SECRET` (7-day expiry); all project routes protected by `Bearer` token middleware and scoped by `owner: req.user._id`; strict request body whitelisting.
- **Responsiveness**: Desktop collapsible sidebar (`280px` / `80px`), mobile slide-over drawer (`< 768px`), responsive grid layouts (`sm`, `md`, `lg`, `xl`).
- **Code Quality**: Client passes `eslint .` with zero errors and builds cleanly with `vite build`.
- **Environment Configuration**: Backend configured via `server/.env` (`PORT`, `MONGODB_URI`, `JWT_SECRET`); frontend API URL configurable via `VITE_API_URL`.

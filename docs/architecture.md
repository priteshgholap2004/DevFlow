# DevFlow — System Architecture

## 1. High-Level Overview
DevFlow follows a decoupled client–server architecture:
- **Client (`client/`)**: React 19 + Vite 8 + Tailwind CSS 3 Single-Page Application (SPA) communicating over HTTP/JSON via Axios.
- **Server (`server/`)**: Node.js + Express 5 REST API connected to MongoDB via Mongoose 9, using stateless JWT authentication.

```text
+-----------------------+        HTTP + JSON (Bearer JWT)       +-----------------------+
|   React Client SPA    |  <--------------------------------->  |   Express 5 REST API  |
|   (Vite + Tailwind)   |                                       |   (Node.js + ESM)     |
+-----------------------+                                       +-----------+-----------+
                                                                            |
                                                                      Mongoose ODM
                                                                            |
                                                                +-----------v-----------+
                                                                |       MongoDB         |
                                                                |  (users, projects...) |
                                                                +-----------------------+
```

---

## 2. Tech Stack

### Frontend (`client/`)
- **Framework**: React `^19.2.7`, React Router `^7.18.1`
- **Build Tool**: Vite `^8.1.1`
- **Styling**: Tailwind CSS `^3.4.19`, `clsx`, `tailwind-merge`
- **Icons**: `lucide-react`
- **HTTP Client**: `axios` with request/response interceptors
- **Linting**: ESLint `^10.6.0` (`@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`)

### Backend (`server/`)
- **Runtime**: Node.js (ES Modules `"type": "module"`)
- **Web Framework**: Express `^5.2.1` with `cors`
- **Database**: MongoDB with Mongoose `^9.8.0`
- **Auth & Security**: `jsonwebtoken`, `bcryptjs`, `validator`
- **Config**: `dotenv`

---

## 3. Repository Directory Structure

```text
devflow/
├── docs/
│   ├── prd.md                 # Product Requirements Document
│   ├── architecture.md        # System Architecture (this file)
│   ├── phases.md              # Implementation Phases & Roadmap
│   └── design.md              # UI/UX Design System
├── client/
│   ├── index.html
│   ├── tailwind.config.js
│   ├── eslint.config.js
│   └── src/
│       ├── api/               # Axios instance & endpoint modules (authApi, projectApi)
│       ├── components/
│       │   ├── common/        # Shared containers (DashboardPanel, ModulePlaceholder)
│       │   ├── layout/        # Navbar, Sidebar, SidebarLogo, SidebarNav, SidebarFooter
│       │   └── ui/            # Primitives (ActionMenu, Avatar, Button, Modal, SearchBar)
│       ├── constants/         # Sidebar & footer navigation config
│       ├── context/           # AuthContext, LayoutContext providers
│       ├── hooks/             # Custom hooks (useAuth, useLayout)
│       ├── layouts/           # AuthLayout, DashboardLayout
│       ├── lib/               # cn() and formatDate() helpers
│       ├── pages/             # Top-level pages (Dashboard, Login, Register, Settings, NotFound)
│       ├── routes/            # AppRoutes, ProtectedRoute, PublicRoute
│       └── features/
│           ├── dashboard/     # DashboardHeader, StatsGrid, TodayTasks, RecentActivity, ProjectsOverview
│           └── project/       # ProjectsPage, ProjectGrid, ProjectCard, ProjectToolbar, CreateProjectModal
└── server/
    ├── app.js                 # Express app setup, middleware, route mounts, error handlers
    ├── server.js              # Env loading, MongoDB connection, HTTP listener
    ├── config/db.js           # Mongoose connection helper
    ├── middleware/            # JWT protect middleware
    ├── models/                # Mongoose schemas (User, Project)
    ├── controllers/           # Route handlers (auth.controller, project.controller)
    ├── routes/                # Express routers (auth.routes, project.routes)
    └── utils/                 # generateToken helper
```

---

## 4. Authentication & Authorization Flow
1. **Register / Login**: Client posts credentials to `/api/auth/register` or `/api/auth/login`.
2. **Password Hashing**: `auth.controller.js` validates input (non-empty, valid email, password length >= 6) and hashes passwords with `bcryptjs` (salt rounds = 10).
3. **Token Issuance**: `generateToken(user._id)` signs a JWT (`expiresIn: "7d"`) using `process.env.JWT_SECRET`.
4. **Client Persistence**: `AuthContext` stores the JWT in `localStorage` (`token`). On app boot, `AuthProvider` calls `GET /api/auth/me` via `axios` interceptor (`Authorization: Bearer <token>`).
5. **Axios Interceptors**:
   - **Request**: Attaches `Bearer <token>` from `localStorage`.
   - **Response**: Clears `token` on `401 Unauthorized` responses.
6. **Route Guards**:
   - `PublicRoute`: Redirects authenticated users to `/dashboard`.
   - `ProtectedRoute`: Redirects unauthenticated users to `/login`.
7. **Server Resource Scoping**: `protect` middleware verifies JWT and sets `req.user` (without `password`). Project queries filter by `{ owner: req.user._id }`.

---

## 5. Data Models

### User (`server/models/User.js`)
| Field | Type | Constraints |
|---|---|---|
| `name` | String | required, trimmed |
| `email` | String | required, unique, lowercase, trimmed |
| `password` | String | required, minlength 6 (hashed) |
| `avatar` | String | default `""` |
| `timestamps` | Date | `createdAt`, `updatedAt` |

### Project (`server/models/Project.js`)
| Field | Type | Constraints |
|---|---|---|
| `name` | String | required, trimmed |
| `description` | String | required, trimmed |
| `owner` | ObjectId (`User`) | required, ref `"User"` |
| `status` | String | enum `["Active", "Review", "Completed"]`, default `"Active"` |
| `dueDate` | Date | required |
| `progress` | Number | default `0`, min `0`, max `100` |
| `tasks` | Number | default `0`, min `0` |
| `members` | Number | default `0`, min `0` |
| `timestamps` | Date | `createdAt`, `updatedAt` |

---

## 6. REST API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/` | Public | Health check (`DevFlow API is running`) |
| `GET` | `/api/health` | Public | Structured health status (`status`, `uptime`, `timestamp`) |
| `POST` | `/api/auth/register` | Public | Register user & return JWT + profile |
| `POST` | `/api/auth/login` | Public | Authenticate user & return JWT + profile |
| `GET` | `/api/auth/me` | Bearer | Get current authenticated user profile |
| `PUT` | `/api/auth/profile` | Bearer | Update user name, email, and avatar URL |
| `PUT` | `/api/auth/password` | Bearer | Verify current password and set new password |
| `GET` | `/api/projects` | Bearer | List all projects for `req.user._id` (newest first) |
| `POST` | `/api/projects` | Bearer | Create a project owned by `req.user._id` |
| `GET` | `/api/projects/:id` | Bearer | Fetch single project owned by `req.user._id` |
| `GET` | `/api/projects/:id/tasks` | Bearer | List all tasks belonging to an owned project |
| `PUT` | `/api/projects/:id` | Bearer | Update whitelisted fields of an owned project |
| `DELETE` | `/api/projects/:id` | Bearer | Delete an owned project and its tasks |
| `GET` | `/api/tasks` | Bearer | List tasks for `req.user._id` (supports `project`, `status`, `priority` query filters) |
| `POST` | `/api/tasks` | Bearer | Create a task linked to an owned project & sync project stats |
| `PUT` | `/api/tasks/:id` | Bearer | Update a task & sync affected project stats |
| `DELETE` | `/api/tasks/:id` | Bearer | Delete a task & sync project stats |
| `GET` | `/api/dashboard/summary` | Bearer | Fetch live workspace KPIs, upcoming tasks, project overview, activity, and team |
| `GET` | `/api/workspaces` | Bearer | List user workspaces (auto-creates default workspace if none) |
| `POST` | `/api/workspaces` | Bearer | Create a new workspace |
| `PUT` | `/api/workspaces/:id` | Bearer | Update workspace name/description (Owner/Admin) |
| `POST` | `/api/workspaces/:id/members` | Bearer | Add a registered DevFlow user to workspace by email |
| `PUT` | `/api/workspaces/:id/members/:userId` | Bearer | Update a member's role (Owner only) |
| `DELETE` | `/api/workspaces/:id/members/:userId` | Bearer | Remove a member or leave workspace |
| `GET` | `/api/activities` | Bearer | List activity feed & unread count (filterable by `entityType`) |
| `PATCH` | `/api/activities/read-all` | Bearer | Mark all workspace/user notifications as read |
| `GET` | `/api/analytics` | Bearer | Compute completion rate, breakdowns, overdue count, and 7-day velocity |
| `GET` | `/api/search` | Bearer | Global search across projects and tasks (`?q=`) |

# DevFlow — UI & Design System

## 1. Design Philosophy
DevFlow uses a **high-contrast Navy Sidebar + Clean Light Workspace** palette with a vibrant Purple primary accent, engineered for crisp readability and full mobile-to-desktop responsiveness.

---

## 2. Color Tokens (`client/src/index.css` & `client/tailwind.config.js`)

| Token | Hex (Light Default) | Usage |
|---|---|---|
| `sidebar` | `#17172D` | Dark navy left navigation rail |
| `background` | `#F7F8FC` | Main workspace canvas & nested panels |
| `card` / `surface` | `#FFFFFF` | Elevated cards, sticky header, modals |
| `primary` | `#7047E8` | Purple primary CTA, active nav, progress bars |
| `primaryHover` | `#6035D6` | Primary button hover state |
| `text` | `#191A2E` | Primary headings and body copy |
| `muted` | `#777B91` | Secondary labels, subtitles, timestamps |
| `border` | `#E8E9F0` | 1px card, header, and panel borders |
| `success` | `#22C477` | Active projects, Done tasks, completions |
| `warning` | `#F4B740` | Review status, medium priority, upcoming due |
| `danger` | `#F15B70` | Overdue deadlines, high priority, delete actions |
| `info` | `#3995F5` | Completed projects, Todo workflow accents |

*(An optional Dark Mode toggle in `Navbar` and `Settings` switches content surfaces to deep navy `#0F1020` / `#191A2E` while preserving `#17172D` and `#7047E8`.)*

---

## 3. Layout & Home Page Structure
- **Sidebar (`260px` / `80px` collapsed on `md+`, slide-over drawer on mobile)**: Dark navy `#17172D` rail with workspace switcher, main navigation (`Home`, `Projects`, `Tasks`, `Analytics`, `Activity`), and footer (`Team`, `Settings`).
- **Header (`72px` sticky white bar)**: Sidebar toggle, global `Ctrl + K` search bar, theme toggle, notification bell popover, `+ Create Project` purple CTA, and user profile menu.
- **Home Page (`Dashboard.jsx`)**:
  1. Greeting Header (`Good morning, <Name>!` + `Create Project` button)
  2. 4 KPI Cards (`Total Projects`, `Active Projects`, `Completed Tasks`, `Upcoming Deadlines`)
  3. **My Projects** (cards with progress bars, status badges, team avatars, due dates) & **Upcoming Deadlines** (with `Overdue` indicators)
  4. **My Tasks** (priority, status, due date, assignee) alongside **Recent Activity** & **Team Overview**
  5. **Productivity Overview** (Weekly Task Completion chart, Task Status Distribution, Overall Project Progress)

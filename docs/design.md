# DevFlow — UI & Design System (Apple Style)

## 1. Design Philosophy
DevFlow adopts an **Apple-inspired Light & Dark design language** modeled after macOS and iOS productivity apps:
- **Crisp Light & Dark Modes**: Clean `#F5F5F7` canvas with elevated `#FFFFFF` cards in Light Mode, and `#000000` canvas with `#1C1C1E` / `#2C2C2E` elevated surfaces in Dark Mode (`ThemeContext` + `localStorage` toggle in `Navbar` and `Settings`).
- **Translucent Vibrancy**: Frosted glass sidebar and sticky header (`bg-surface/75 backdrop-blur-2xl backdrop-saturate-150`) with hairline `1px` borders.
- **SF Pro Typography**: System Apple font stack (`-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", sans-serif`) with antialiased smoothing and `tabular-nums` on metrics and dates.

---

## 2. Semantic Color Tokens (`client/src/index.css` & `client/tailwind.config.js`)

| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `background` | `#F5F5F7` | `#000000` | Main application canvas |
| `surface` | `#FFFFFF` | `#1C1C1E` | Frosted Sidebar, Navbar, active pills |
| `card` | `#FFFFFF` | `#1C1C1E` | Cards, panels, modals |
| `elevated` | `#F2F2F7` | `#2C2C2E` | Inputs, search pills, nested rows |
| `hover` | `#EBEBF0` | `#2C2C2E` | Hover & secondary pill states |
| `border` | `rgba(0,0,0,0.08)` | `rgba(255,255,255,0.10)` | Hairline borders & dividers |
| `primary` | `#007AFF` | `#0A84FF` | Apple System Blue accent |
| `primaryHover` | `#0066D6` | `#409CFF` | Primary button hover |
| `text` | `#1D1D1F` | `#F5F5F7` | Headings and primary copy |
| `muted` | `#6E6E73` | `#98989D` | Secondary labels & metadata |
| `success` | `#34C759` | `#30D158` | Active / Done states |
| `warning` | `#FF9500` | `#FF9F0A` | Review / Medium states |
| `danger` | `#FF3B30` | `#FF453A` | Destructive actions & high priority |

---

## 3. Responsiveness & Layout Rules
- **Breakpoints**:
  - **Mobile (`< 640px`)**: Single-column grids, full-width search bars, slide-over mobile sidebar drawer (`max-w-[85vw]`), full-width notification popover, and `max-h-[92vh] overflow-y-auto` modals.
  - **Tablet (`640px–1024px`)**: 2-column StatCards, ProjectCards, and Kanban columns (`sm:grid-cols-2`), collapsible desktop sidebar (`md:flex`).
  - **Desktop (`1024px+`)**: 4-column KPIs & TaskBoard (`xl:grid-cols-4`), 3-column bento Dashboard grid (`lg:grid-cols-3`), and `max-w-7xl` centered content container.

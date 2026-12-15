# DevFlow — UI & Design System

## 1. Design Philosophy
DevFlow uses a **dark-first, high-contrast workspace aesthetic** inspired by modern developer tools. Surfaces rely on subtle slate depth layering (`#09090B` -> `#0F172A` -> `#111827`) with crisp hairline borders (`rgba(255,255,255,0.06)`) and a cobalt blue accent (`#3B82F6`).

---

## 2. Color Tokens (`client/tailwind.config.js`)

| Token | Hex / Value | Usage |
|---|---|---|
| `background` | `#09090B` | Main application canvas & input fields |
| `surface` | `#0F172A` | Sidebar, top Navbar, Auth cards |
| `card` | `#111827` | Cards, panels, modals, dropdowns |
| `hover` | `#1E293B` | Active nav items, button/row hover states |
| `border` | `rgba(255,255,255,0.06)` | 1px subtle dividers and card borders |
| `primary` | `#3B82F6` | Primary CTAs, active nav indicator, progress bars |
| `primaryHover` | `#2563EB` | Hover state for primary buttons |
| `text` | `#F8FAFC` | Primary headings and body text |
| `muted` | `#94A3B8` | Secondary labels, subtitles, timestamps |
| `success` | `#22C55E` | Positive indicators |
| `warning` | `#F59E0B` | Review/medium indicators |
| `danger` | `#EF4444` | Destructive actions & validation errors |

### Status & Priority Badges
- **Active**: `bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400`
- **Review**: `bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400`
- **Completed**: `bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400`
- **Priority Pills**:
  - `high`: `bg-red-500/10 text-red-400`
  - `medium`: `bg-yellow-500/10 text-yellow-400`
  - `low`: `bg-green-500/10 text-green-400`

---

## 3. Typography & Radii
- **Font Family**: `Inter` (loaded from Google Fonts in `client/index.html`, weights `400`, `500`, `600`, `700`, `800`).
- **Border Radius**:
  - `xl`: `14px` (buttons, inputs, nav links, inner cards)
  - `2xl`: `18px` (panels, modals, search bar, project cards)
- **Elevation**:
  - `shadow-card`: `0 10px 30px rgba(0,0,0,.25)`
  - `shadow-glow`: `0 0 20px rgba(59,130,246,.18)`

---

## 4. Layout Structure
- **Auth Pages (`AuthLayout`)**: Full-viewport centered container (`bg-background`) with `max-w-md` `bg-surface` card (`rounded-2xl`, `p-8`).
- **Workspace Shell (`DashboardLayout`)**:
  - **Sidebar**: Fixed-height left rail (`w-[280px]` expanded, `w-20` collapsed on `md+`; slide-over drawer with `backdrop-blur-sm` overlay on mobile).
  - **Navbar**: Sticky `h-[72px]` header (`bg-surface/80 backdrop-blur-xl`) with sidebar toggle, search bar, notifications button, quick-create CTA, and user profile dropdown.
  - **Main Content**: Scrollable viewport (`max-w-7xl mx-auto`, responsive padding `px-4 sm:px-6 lg:px-8 xl:px-10`).

---

## 5. Core UI Components
- **`Button`** (`components/ui/Button.jsx`): `primary`, `secondary`, and `danger` variants with focus ring and disabled opacity.
- **`Modal`** (`components/ui/Modal.jsx`): React Portal overlay (`bg-black/45 backdrop-blur-[2px]`), closes on `Escape` or backdrop click, locks body scroll while open.
- **`DashboardPanel`** (`components/common/DashboardPanel.jsx`): Standard section card with optional header (`title`, `description`) and padded body.
- **`ActionMenu`** (`components/ui/ActionMenu.jsx`): Contextual three-dot dropdown menu for card actions (Edit, Delete).
- **`Avatar`** (`components/ui/Avatar.jsx`): Renders user image or up to 2 uppercase initials in `sm`, `md`, `lg` sizes.
- **`SearchBar`** (`components/ui/SearchBar.jsx`): Pill search input with leading icon and `Ctrl + K` shortcut hint.

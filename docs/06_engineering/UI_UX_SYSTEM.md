# UI/UX System — Visual Design Guidelines & Theme Architecture

## Document Metadata
- **Type:** Engineering Reference
- **Tags:** `ui`, `ux`, `design-system`, `theme`, `zustand`, `tailwind`
- **Related Links:** [COMPONENT_RULES.md](COMPONENT_RULES.md), [ARCHITECTURE.md](../01_core_system/ARCHITECTURE.md)
- **Last Updated:** 2026-05-23

---

## 1. Theme Architecture

```mermaid
graph LR
    ThemeStore[Zustand themeStore] --> CSS[CSS Variables]
    CSS --> Components[React Components]
    ThemeStore --> LocalStorage[Persisted to localStorage]
    System[OS Preference] --> ThemeStore
```

### Theme Modes
| Mode | Description |
|---|---|
| `light` | Light background, dark text |
| `dark` | Dark background, light text |
| `system` | Follow OS preference (prefers-color-scheme) |

### Zustand Theme Store
```javascript
const useThemeStore = create(persist((set) => ({
  theme: 'system', // 'light' | 'dark' | 'system'
  setTheme: (theme) => set({ theme }),
}), { name: 'cypher-theme' }));
```

---

## 2. Color Palette

| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `--bg-primary` | `#FFFFFF` | `#0F172A` | Page background |
| `--bg-secondary` | `#F1F5F9` | `#1E293B` | Card/panel background |
| `--text-primary` | `#0F172A` | `#F8FAFC` | Body text |
| `--text-secondary` | `#64748B` | `#94A3B8` | Muted text |
| `--accent` | `#6366F1` | `#818CF8` | Primary action buttons |
| `--success` | `#22C55E` | `#4ADE80` | Success states |
| `--warning` | `#F59E0B` | `#FBBF24` | Warning states |
| `--error` | `#EF4444` | `#F87171` | Error states |
| `--border` | `#E2E8F0` | `#334155` | Borders and dividers |

---

## 3. Typography

| Level | Font | Size | Weight | Line Height |
|---|---|---|---|---|
| H1 | Inter | 2.25rem (36px) | 800 | 1.2 |
| H2 | Inter | 1.875rem (30px) | 700 | 1.25 |
| H3 | Inter | 1.5rem (24px) | 600 | 1.3 |
| Body | Inter | 1rem (16px) | 400 | 1.5 |
| Small | Inter | 0.875rem (14px) | 400 | 1.4 |
| Caption | Inter | 0.75rem (12px) | 500 | 1.3 |

---

## 4. Spacing & Layout

| Token | Value | Usage |
|---|---|---|
| `--space-xs` | 4px | Tight inline spacing |
| `--space-sm` | 8px | Between related elements |
| `--space-md` | 16px | Standard padding |
| `--space-lg` | 24px | Section spacing |
| `--space-xl` | 32px | Page section gaps |
| `--space-2xl` | 48px | Major section dividers |

### Responsive Breakpoints
| Breakpoint | Width | Target |
|---|---|---|
| `sm` | 640px | Mobile landscape |
| `md` | 768px | Tablet |
| `lg` | 1024px | Small desktop |
| `xl` | 1280px | Desktop |
| `2xl` | 1536px | Large desktop |

---

## 5. Animation Standards

| Animation | Duration | Easing | Usage |
|---|---|---|---|
| Page transition | 300ms | ease-in-out | Route changes |
| Modal open/close | 200ms | ease-out | Dialog overlays |
| Hover effect | 150ms | ease | Button/card hover |
| Toast entry | 400ms | spring | Notification popups |
| Loading skeleton | 1.5s | linear (loop) | Content placeholders |

### Libraries
- **Framer Motion** — page transitions, modal animations, list reordering
- **GSAP** — complex scroll-based animations, landing page effects
- **Three.js + React Three Fiber** — 3D elements on public pages

---

## 6. Accessibility

| Requirement | Standard |
|---|---|
| Color contrast | WCAG AA (4.5:1 for text) |
| Focus indicators | Visible outline on all interactive elements |
| Screen reader | aria-labels on buttons, form inputs, navigation |
| Keyboard navigation | Tab order follows visual layout |
| Reduced motion | Respect `prefers-reduced-motion` media query |

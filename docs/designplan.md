# Apply Linear Design System to cypher-frontend

## Document Metadata
- **Type:** Planning Artifact
- **Tags:** `documentation`, `designplan`, `cypher`, `planning`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


> **Historical design artifact:** this document describes a migration plan and not a guaranteed reflection of the current UI code state.

## Context
The cypher-frontend uses a dark Tailwind CSS theme with standard Inter (static), a "cyber" color namespace (#6366f1 indigo, gray-* neutrals), and custom component utilities in `index.css`. The goal is to migrate the entire frontend to a Linear-inspired design system: near-black backgrounds, Inter Variable with `"cv01","ss03"` OpenType features, weight 510 as the signature emphasis, semi-transparent white borders, and brand indigo `#5e6ad2 / #7170ff`.

**Strategy:** Cascade-first — remap Tailwind's `gray-*` and `indigo-*` color tokens so ~40 pages update automatically, then manually fix layout files, shared components, and any hardcoded hex colors.

---

## Files to Modify

### Phase 1 — Foundation (affects every element)

**1. `cypher-frontend/index.html`**
- Replace current Google Fonts import with Inter Variable (full weight axis 100..900)
- URL: `https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap`
- This enables weight 510 and all fractional weights

**2. `cypher-frontend/tailwind.config.js`**
- In `theme.extend.colors`, override `gray` and `indigo` with Linear tokens:
```js
gray: {
  950: '#010102',  // Marketing Black
  900: '#0f1011',  // Panel Dark (sidebar, header bg)
  800: '#191a1b',  // Level 3 Surface (card bg)
  750: '#1e1f20',  // Mid surface
  700: '#28282c',  // Secondary Surface (hover, elevated)
  600: '#34343a',  // Solid border secondary
  500: '#62666d',  // Quaternary text (metadata, timestamps)
  400: '#8a8f98',  // Tertiary text (placeholders, muted)
  300: '#d0d6e0',  // Secondary text (body, descriptions)
  200: '#e2e4e7',  // Near-white text (button labels)
  100: '#f3f4f5',  // Light surface (light mode contexts)
  50:  '#f7f8f8',  // Primary text (default, near-white)
},
indigo: {
  600: '#5e6ad2',  // Brand indigo (CTA bg, logo bg)
  500: '#7170ff',  // Accent violet (links, interactive)
  400: '#828fff',  // Accent hover (hover on accent elements)
  300: '#a8aff8',  // Light tint
  900: 'rgba(94,106,210,0.08)',  // Nav active background
  800: 'rgba(94,106,210,0.15)',  // Nav active border / hover
},
```
- Add `fontWeight: { '510': '510', '590': '590' }` for Linear's signature weights
- Update `fontFamily.mono` to `['ui-monospace', 'SF Mono', 'Menlo', 'monospace']`

**3. `cypher-frontend/src/index.css`**
- Update CSS variables:
```css
:root {
  --bg:            #08090a;
  --panel:         #0f1011;
  --surface:       #191a1b;
  --surface-2:     #28282c;
  --border:        rgba(255,255,255,0.08);
  --border-subtle: rgba(255,255,255,0.05);
  --accent:        #5e6ad2;
  --accent-light:  #7170ff;
  --accent-hover:  #828fff;
  --text:          #f7f8f8;
  --text-2:        #d0d6e0;
  --text-3:        #8a8f98;
  --text-4:        #62666d;
}
```
- Add globally under `@layer base`: `font-feature-settings: "cv01", "ss03";` on `*` selector
- Update `body` font to Inter Variable
- Update font import URL to the variable font version
- Update component utilities:
  - `.card` → `rgba(255,255,255,0.02)` bg, `1px solid rgba(255,255,255,0.08)` border, `8px` radius
  - `.btn` → keep base, update focus ring to `#5e6ad2`
  - `.btn-primary` → `background: #5e6ad2`, white text, `6px` radius
  - `.btn-secondary` → `rgba(255,255,255,0.04)` bg, `1px solid rgba(255,255,255,0.08)` border, `#e2e4e7` text
  - `.btn-ghost` → `rgba(255,255,255,0.02)` bg, `1px solid rgba(255,255,255,0.08)` border, `#d0d6e0` text
  - `.input` → `rgba(255,255,255,0.02)` bg, `1px solid rgba(255,255,255,0.08)` border, `#d0d6e0` text, `6px` radius
  - `.nav-link` → `#8a8f98` text, `font-weight: 510`, no bg
  - `.nav-link:hover` → `#f7f8f8` text, `rgba(255,255,255,0.05)` bg
  - `.nav-link-active` → `#828fff` text, `rgba(94,106,210,0.08)` bg, `1px solid rgba(94,106,210,0.2)` border
  - Badge classes: keep semantic colors; add `font-weight: 510` and `letter-spacing: -0.13px`

**4. `cypher-frontend/src/App.css`**
- Remove all legacy Vite template styles (`.counter`, `.hero`, `#center`, `#next-steps`, `#docs`, `#spacer`, `.ticks`) — all unused

---

### Phase 2 — Layout Layer

**5. `cypher-frontend/src/layouts/DashboardLayout.jsx`**

- `MainLayout` bg: `bg-[#0a0e1a]` → `bg-[#08090a]`
- `Sidebar <aside>`: `border-r border-gray-800` → inline `style={{ borderRight: '1px solid rgba(255,255,255,0.05)' }}`
- Logo section: `border-b border-gray-800` → inline `style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}`
- Logo icon: `bg-indigo-600` → auto-remapped to `#5e6ad2` ✓
- Logo text: add `font-[510] tracking-tight`
- User footer: `border-t border-gray-800` → inline `style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}`
- Collapse toggle: `bg-gray-800 border-gray-700` → inline `rgba(255,255,255,0.05)` bg + border

**6. `cypher-frontend/src/layouts/PublicLayout.jsx`**

- Root div `backgroundColor: '#0a0e1a'` → `'#08090a'`
- Nav `backgroundColor: 'rgba(10,14,26,0.95)'` → `'rgba(8,9,10,0.95)'`; add `borderBottom: '1px solid rgba(255,255,255,0.05)'`; remove `border-b border-gray-800` class
- Active nav link: `bg-indigo-900/40` → inline `style={{ background: 'rgba(94,106,210,0.08)' }}`
- Mobile menu `backgroundColor: '#0a0e1a'` → `'#08090a'`
- Footer: `backgroundColor: '#0a0e1a'` → `'#08090a'`; `border-t border-gray-800` → inline `rgba(255,255,255,0.05)`
- Footer headings: add `font-[510]`, remove `uppercase tracking-wider`

---

### Phase 3 — Shared Components

**7. `cypher-frontend/src/components/common.jsx`**

- `StatCard` value: `text-2xl font-bold text-white` → `text-2xl font-[590] text-[#f7f8f8]`
- `PageHeader` title: `text-xl font-bold text-white` → `text-xl font-[590] text-[#f7f8f8] tracking-[-0.24px]`
- `EmptyState` icon: `text-gray-600` → `text-[#34343a]`
- `LoadingSpinner`: `border-gray-700 border-t-indigo-500` → `border-[rgba(255,255,255,0.08)] border-t-[#7170ff]`

---

### Phase 4 — App Config

**8. `cypher-frontend/src/App.jsx`**
- Update `<ToastContainer>` with `toastStyle` override: `rgba(255,255,255,0.02)` bg, `rgba(255,255,255,0.08)` border, `#d0d6e0` text (or use custom `className`)

---

### Phase 5 — Hardcoded Hex Cleanup

Grep for `bg-\[#` and inline `backgroundColor` in all remaining page files:
- Any `#0a0e1a` / `#111827` → update to `#08090a` or `#0f1011` as appropriate
- Any hardcoded `#1f2937` borders → `rgba(255,255,255,0.08)`

---

## Typography Reference (Linear Design System)

| Role | Size | Weight | Letter Spacing |
|------|------|--------|----------------|
| Display | 48px | 510 | -1.056px |
| Heading 1 | 32px | 400 | -0.704px |
| Heading 2 | 24px | 400 | -0.288px |
| Heading 3 | 20px | 590 | -0.240px |
| Body | 16px | 400 | normal |
| Body Medium | 16px | 510 | normal |
| Small | 15px | 400 | -0.165px |
| Caption | 13px | 510 | -0.130px |
| Label | 12px | 510 | normal |

**Font feature settings (all text):** `"cv01", "ss03"`

---

## Linear Color Tokens Quick Reference

| Token | Value | Use |
|-------|-------|-----|
| `#08090a` | Marketing Black | Page canvas, footer bg |
| `#0f1011` | Panel Dark | Sidebar, header |
| `#191a1b` | Level 3 Surface | Cards, dropdowns |
| `#28282c` | Secondary Surface | Hover states |
| `rgba(255,255,255,0.08)` | Standard Border | Cards, inputs |
| `rgba(255,255,255,0.05)` | Subtle Border | Layout dividers |
| `#5e6ad2` | Brand Indigo | Primary CTA, logo |
| `#7170ff` | Accent Violet | Links, active states |
| `#828fff` | Accent Hover | Hover on accent |
| `#f7f8f8` | Primary Text | Headlines, labels |
| `#d0d6e0` | Secondary Text | Body, descriptions |
| `#8a8f98` | Tertiary Text | Muted, placeholders |
| `#62666d` | Quaternary Text | Timestamps, metadata |

---

## Verification

1. `cd cypher-frontend && npm run dev` — start dev server
2. `http://localhost:5173` — check public Home page (near-black bg, Inter Variable rendering, navbar style)
3. `/login` — check auth card (rgba border, correct font weight and spacing)
4. Log in → check dashboard sidebar (rgba borders, weight-510 links, `#0f1011` bg)
5. Check StatCards, PageHeader, tables on a dashboard page
6. Hover states: buttons, nav links, card interactions
7. `npm run lint` — ensure no JS/JSX errors

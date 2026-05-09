# Black Screen Fix — Cypher Frontend

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `black-screen-fix`, `cypher`, `frontend`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [Frontend README](../cypher-frontend/README.md), [Root README](../README.md), [API](../API.md)
- **Last Updated:** 2026-05-09


## Root Cause

React has no native fallback when a component throws during render. Without an **Error Boundary**, any JS crash in any component causes React to unmount the entire tree, leaving a completely black/blank screen with zero visible content.

## Fixes Applied

### 1. Global Error Boundary (`src/components/ErrorBoundary.jsx`)
A class component that catches any render-time error in the entire React tree and shows a readable "Something went wrong" screen instead of a blank black page.

### 2. Wrapped app root (`src/main.jsx`)
```jsx
<ErrorBoundary>
  <QueryClientProvider>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </QueryClientProvider>
</ErrorBoundary>
```
This is the last-resort catch-all.

### 3. Per-layout Error Boundary (`src/layouts/DashboardLayout.jsx`)
Wraps `{children}` inside `MainLayout` so if one dashboard page crashes, the sidebar + header stay intact and only the page area shows the error — other pages remain navigable.

### 4. ProtectedRoute loading state (`src/components/ProtectedRoute.jsx`)
Added `style={{ background: 'var(--bg)' }}` to the spinner div. Previously the spinner rendered with no background, making the loading state invisible against the dark body color.

### 5. TriageReportDetail crash guard (`src/pages/triage/TriageReportDetail.jsx`)
Added a guard for `report.bugs?.length === 0` before accessing `report.bugs[activeBug].bug_id`, which previously threw a `TypeError: Cannot read property 'bug_id' of undefined` causing a full-page crash.

## How to Diagnose Future Black Screens

1. Open browser DevTools → Console tab
2. Look for red `Uncaught Error` or `Uncaught TypeError` messages
3. The error message + stack trace will point to the crashing component
4. With ErrorBoundary in place, the screen now shows the error message text instead of being blank

## Auth Pages (Dark Background is Intentional)

Auth pages (Login, Register, MFA) use `background: #050506` intentionally — this is the dark Matrix Rain design. They are NOT black screens; the canvas animation renders on top. If the animation fails (e.g. canvas API not available), the content form is still fully rendered and visible over the dark background.

## What NOT to do

- Do NOT change `--bg: #08090a` in `index.css` — this is the intentional dark theme
- Do NOT remove `bg-black/60` from modal overlays — these are backdrop dimming effects, not bugs
- The black screen bug is about **React crashes**, not dark color choices

# Cypher AI Troubleshooting Guide: Preventing & Fixing White Screens

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `ai-troubleshooting`, `cypher`, `frontend`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [Frontend README](../cypher-frontend/README.md), [Root README](../README.md), [API](../API.md)
- **Last Updated:** 2026-05-09


This document is for AI coding assistants (and developers) working on the Cypher platform. It outlines standardized patterns to avoid "White Screen of Death" (WSoD) errors and how to recover when they occur.

---

## 1. Global Safety Net (The Error Boundary)

The application is wrapped in a global `ErrorBoundary` in `App.jsx`. If a component crashes, the user sees a professional error UI instead of a blank screen.

> [!IMPORTANT]
> Always ensure new top-level layouts or major features are wrapped in an `ErrorBoundary`. If the screen is still white, the error is likely happening **outside** the boundary (e.g., in a global provider or the boundary itself).

---

## 2. Common Causes & Solutions

### A. Missing Framer Motion Imports
**Symptoms**: Screen goes white immediately on navigation to a page using animations.
**Cause**: Using `<motion.div>` without importing `motion` from `framer-motion`.
**Fix**: Ensure `import { motion } from 'framer-motion';` is present in Every file using animations.

### B. Lucide Icon Mismatches
**Symptoms**: Runtime error "Icon is not a component".
**Cause**: Typo in an icon name (e.g., `UsersRound` vs `UserRound`) or importing a non-existent icon.
**Fix**: Verify icon names on [lucide.dev](https://lucide.dev).

### C. Recharts / ResponsiveContainer Crashes
**Symptoms**: Page crashes when rendering a chart.
**Cause**: `ResponsiveContainer` requires a parent with a defined height (e.g., `h-48`). If the parent has `h-full` but *its* parent has no height, it can crash or fail.
**Fix**: Always wrap charts in a container with a fixed height or a reliable flex-grow parent.

### D. Data access on `undefined` (The Optional Chaining Rule)
**Symptoms**: "Cannot read property 'x' of undefined".
**Cause**: Accessing properties on API data before it has loaded or when the API returns null.
**Fix**: ALWAYS use optional chaining for API data: `stats?.total_counts` or provide defaults: `(data || [])`.

### E. Missing / Moved Exports
**Symptoms**: White screen accompanied by terminal failure `Error: "X" is not exported by "Y"`.
**Cause**: A component (like `StaggerChildren`) was moved to a new file, but the imports in other files were not updated.
**Fix**: Use `npm run build` to catch these errors. Update all file imports to point to the correct path.

---

## 3. The "White Screen" Checklist for Future AIs

If the user reports a white screen after your last edit, check these in order:

1.  **Run Build**: Run `npm run build` in the frontend. This will instantly highlight any missing exports or strict syntax errors that Vite's HMR might obscure.
2.  **Check Layouts**: Did you add a new icon or component to `DashboardLayout.jsx`?
3.  **Check Modernization**: Did you recently "modernize" a component but forgot to import `motion` or `AnimatePresence`?
4.  **Check Exports**: Are you using a named export as a default or vice-versa? (e.g., `import PremiumCard` vs `import { PremiumCard }`).
5.  **Check Logic**: Are you calling `.map()` on something that might be `null`? Use `(data || []).map()`.

---

## 4. Standard Error Recovery Pattern

When a feature is expected to be unstable or relies on external data, wrap it locally:

```jsx
<ErrorBoundary fallback={<LocalErrorState />}>
    <MyComplexFeature />
</ErrorBoundary>
```

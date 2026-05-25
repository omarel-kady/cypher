# Coding Standards — Backend & Frontend Conventions

## Document Metadata
- **Type:** Engineering Reference
- **Tags:** `coding`, `standards`, `fastapi`, `react`, `conventions`
- **Related Links:** [CONVENTIONS.md](CONVENTIONS.md), [CONTRIBUTING.md](CONTRIBUTING.md)
- **Last Updated:** 2026-05-23

---

## 1. Backend Standards (FastAPI / Python)

### File Organization
```
app/
├── routers/         # One file per domain (auth.py, reports.py, etc.)
├── models/          # SQLAlchemy ORM models (one file per entity group)
├── schemas/         # Pydantic request/response schemas
├── services/        # Business logic (no HTTP concerns)
├── tasks/           # Celery async tasks
└── utils/           # Pure utility functions
```

### Naming Conventions
| Element | Convention | Example |
|---|---|---|
| Files | `snake_case.py` | `vulnerability_report.py` |
| Classes | `PascalCase` | `VulnerabilityReport` |
| Functions | `snake_case` | `get_report_by_id()` |
| Constants | `UPPER_SNAKE_CASE` | `MAX_UPLOAD_SIZE_MB` |
| Routes | `kebab-case` | `/bounty-programs` |
| Database tables | `snake_case` (plural) | `vulnerability_reports` |

### Router Pattern
```python
@router.post("/reports", response_model=ReportResponse, status_code=201)
async def create_report(
    data: ReportCreate,
    current_user: User = Depends(require_role("researcher")),
    db: Session = Depends(get_db)
):
    report = report_service.create(db, data, current_user)
    return report
```

### Error Handling
```python
# Always use HTTPException with consistent error format
raise HTTPException(
    status_code=404,
    detail={"error": "REPORT_NOT_FOUND", "message": "Report does not exist"}
)
```

---

## 2. Frontend Standards (React / Vite)

### File Organization
```
src/
├── api/             # Axios client + API function files
├── components/      # Shared reusable UI components
├── pages/           # Route-level page components
├── layouts/         # Role-specific dashboard layouts
├── hooks/           # Custom React hooks
├── store/           # Zustand stores
├── utils/           # Pure utility functions
└── constants/       # App-wide constants
```

### Naming Conventions
| Element | Convention | Example |
|---|---|---|
| Components | `PascalCase.jsx` | `ReportCard.jsx` |
| Hooks | `camelCase` prefixed with `use` | `useReportList.js` |
| Stores | `camelCase` suffixed with `Store` | `authStore.js` |
| Utils | `camelCase.js` | `formatCurrency.js` |
| Constants | `UPPER_SNAKE_CASE` | `API_BASE_URL` |
| CSS classes | Tailwind utilities | `className="flex items-center"` |

### Component Pattern
```jsx
const ReportCard = ({ report, onSelect }) => {
  // Hooks first
  const { user } = useAuthStore();
  
  // Derived state
  const isOwner = report.author_id === user.id;
  
  // Handlers
  const handleClick = () => onSelect(report.id);
  
  // Render
  return (
    <div className="report-card" onClick={handleClick}>
      {/* ... */}
    </div>
  );
};

export default ReportCard;
```

---

## 3. Universal Rules

| Rule | Description |
|---|---|
| No magic numbers | Use named constants for all numeric values |
| No console.log in production | Use proper logging (Python: `logging`, JS: remove or conditional) |
| No commented-out code | Delete unused code; use git history to recover |
| Explicit over implicit | Prefer clear, verbose code over clever one-liners |
| Single responsibility | Each function/component does one thing well |
| Error boundaries | All async operations must have error handling |

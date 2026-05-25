# Component Rules — React Reusable Component Guidelines

## Document Metadata
- **Type:** Engineering Reference
- **Tags:** `components`, `react`, `reusable`, `patterns`, `guidelines`
- **Related Links:** [UI_UX_SYSTEM.md](UI_UX_SYSTEM.md), [CODING_STANDARDS.md](CODING_STANDARDS.md)
- **Last Updated:** 2026-05-23

---

## 1. Component Categories

| Category | Location | Description |
|---|---|---|
| **Shared** | `src/components/` | Reusable across all roles and pages |
| **Layout** | `src/layouts/` | Role-specific dashboard shells |
| **Page** | `src/pages/{role}/` | Route-level components (one per route) |
| **Feature** | `src/pages/{role}/components/` | Page-specific sub-components |

---

## 2. Shared Component Library

| Component | Props | Description |
|---|---|---|
| `Button` | `variant, size, loading, disabled, onClick` | Primary action button |
| `Badge` | `status, color, size` | Status indicator chip |
| `Card` | `title, subtitle, actions, children` | Content container |
| `Modal` | `isOpen, onClose, title, size` | Dialog overlay |
| `Table` | `columns, data, pagination, sortable` | Data table with sorting |
| `Toast` | `type, message, duration` | Notification popup |
| `Skeleton` | `lines, width, height` | Loading placeholder |
| `Avatar` | `src, name, size, status` | User avatar with presence dot |
| `FileUpload` | `accept, maxSize, multiple, onUpload` | File input with drag-and-drop |
| `StatusBadge` | `status` | Report/user/program status chip |

---

## 3. Component Rules

### Must Follow
1. **One component per file** — no multiple exports
2. **Props interface** — always define prop types (PropTypes or TypeScript)
3. **Default exports** — page and layout components use default export
4. **Named exports** — shared components use named export
5. **No direct API calls** — use custom hooks (`useQuery`, `useMutation`)
6. **No direct store access in shared components** — pass data via props

### Must Avoid
1. ❌ Inline styles (use Tailwind classes or CSS modules)
2. ❌ Hardcoded strings (use constants or i18n keys)
3. ❌ Business logic in components (extract to hooks or utils)
4. ❌ Deeply nested ternaries (use early returns or components)
5. ❌ Props drilling beyond 2 levels (use Zustand store or context)

---

## 4. Component Patterns

### Container/Presenter Pattern
```jsx
// Container: handles data fetching and state
const ReportListContainer = () => {
  const { data, isLoading } = useQuery({ queryKey: ['reports'], queryFn: fetchReports });
  if (isLoading) return <Skeleton lines={5} />;
  return <ReportList reports={data} />;
};

// Presenter: pure UI rendering
const ReportList = ({ reports }) => (
  <div className="space-y-4">
    {reports.map(r => <ReportCard key={r.id} report={r} />)}
  </div>
);
```

### Compound Component Pattern
```jsx
<Card>
  <Card.Header title="Program Details" />
  <Card.Body>{/* content */}</Card.Body>
  <Card.Footer actions={[<Button>Save</Button>]} />
</Card>
```

---

## 5. Form Components

All forms use **React Hook Form + Zod** for validation:

```jsx
const schema = z.object({
  title: z.string().min(10).max(200),
  description: z.string().min(50),
  severity: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFORMATIONAL']),
});

const ReportForm = () => {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
  });
  
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Input label="Title" {...register('title')} error={errors.title} />
      {/* ... */}
    </form>
  );
};
```

---

## 6. Testing Requirements

| Component Type | Test Requirement |
|---|---|
| Shared components | Unit tests with React Testing Library |
| Page components | Integration tests with mocked API |
| Form components | Validation tests with edge cases |
| Layout components | Snapshot tests |

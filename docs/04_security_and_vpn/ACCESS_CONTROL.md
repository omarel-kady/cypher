# Access Control — RBAC Rules & Route Guards

## Document Metadata
- **Type:** Security Reference
- **Tags:** `rbac`, `access-control`, `roles`, `guards`, `authorization`
- **Related Links:** [PERMISSIONS_MATRIX.md](../01_core_system/PERMISSIONS_MATRIX.md), [SECURITY.md](SECURITY.md)
- **Last Updated:** 2026-05-20

---

## 1. RBAC Architecture

```mermaid
graph TD
    Request[HTTP Request] --> JWT[JWT Token Extraction]
    JWT --> Decode[Decode & Validate]
    Decode --> Role[Extract Role Claim]
    Role --> Guard{Route Guard Check}
    Guard -->|Authorized| Handler[Route Handler]
    Guard -->|Unauthorized| Deny[403 Forbidden]
```

---

## 2. Role Definitions

| Role | Database Value | JWT Claim | Description |
|---|---|---|---|
| Researcher | `researcher` | `role: "researcher"` | External security analyst |
| Org Member | `org_member` | `role: "org_member"` | Organization staff |
| Triage Staff | `staff` | `role: "staff"` | Platform triage reviewer |
| Admin | `admin` | `role: "admin"` | Platform administrator |

---

## 3. Route Guard Implementation

```python
# cypher-backend/app/dependencies.py

def require_role(*allowed_roles):
    def dependency(current_user: User = Depends(get_current_user)):
        if current_user.role not in allowed_roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return current_user
    return Depends(dependency)

def require_verified_user():
    def dependency(current_user: User = Depends(get_current_user)):
        if current_user.status != "ACTIVE":
            raise HTTPException(status_code=403, detail="Account not verified")
        return current_user
    return Depends(dependency)

def require_org_membership(org_id: UUID):
    def dependency(current_user: User = Depends(get_current_user)):
        if not is_org_member(current_user.id, org_id):
            raise HTTPException(status_code=403, detail="Not a member of this organization")
        return current_user
    return Depends(dependency)
```

---

## 4. Route Protection Matrix

| Route Prefix | Guard | Roles |
|---|---|---|
| `/auth/*` | None (public) | All |
| `/users/me` | `require_auth` | All authenticated |
| `/researcher/*` | `require_role("researcher")` | Researcher |
| `/org/*` | `require_role("org_member")` | Org Member |
| `/triage/*` | `require_role("staff")` | Triage Staff |
| `/admin/*` | `require_role("admin")` | Admin |
| `/programs` (GET) | `require_auth` | All authenticated |
| `/programs` (POST) | `require_role("org_member")` | Org Member |
| `/reports` (POST) | `require_role("researcher")` + `require_verified_user` | Verified Researcher |
| `/vpn/*` | `require_role("researcher")` + `require_verified_user` | Verified Researcher |

---

## 5. Frontend Route Guards

```javascript
// React Router guard component
const ProtectedRoute = ({ allowedRoles, children }) => {
  const { user } = useAuthStore();
  
  if (!user) return <Navigate to="/login" />;
  if (!allowedRoles.includes(user.role)) return <Navigate to="/unauthorized" />;
  
  return children;
};

// Usage
<Route path="/admin/*" element={
  <ProtectedRoute allowedRoles={["admin"]}>
    <AdminLayout />
  </ProtectedRoute>
} />
```

---

## 6. Resource-Level Access Control

Beyond role-based guards, some resources check ownership:

| Resource | Rule |
|---|---|
| Reports | Researchers see only their own; Org sees reports for their programs; Staff sees assigned queue |
| Programs | Org sees only their own; Researchers see published + applied |
| Wallet | Users see only their own wallet |
| KYC Docs | Researchers see own; Admin sees all |
| Audit Logs | Admin only |

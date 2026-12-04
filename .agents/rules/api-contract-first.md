---
trigger: always_on
---

# API Contract & Backend Principles First (Strict)

[api_contract.md](file:///c:/Lets/RBAC/api_contract.md) is the **immutable bridge** between backend and frontend. It MUST NEVER be modified, bypassed, or reinterpreted. Always check this rule and `api_contract.md` BEFORE implementing any frontend API function, React Query hook, form, validation rule, table column, or UI flow.

---

## 1. Frontend-Only & Zero-Drift Rules

- Work **strictly on the frontend only**. Never modify `api_contract.md`.
- Never invent endpoint URLs, payload keys, query parameters, or response properties not defined below.
- If any frontend expectation conflicts with this API contract, **always update the frontend**.

---

## 2. Backend Domain Principles (Mandatory in Frontend UX & Forms)

1. **Permissions Cannot Be Created Manually via API**:
   - No `POST /access-control/permissions` endpoint exists. Permissions come only from trusted `.py` files under `PERMISSION_CONFIG_ROOT` and are synced via `POST /access-control/services/{service_id}/synchronize`. Never build a "Create Permission" form/endpoint.
2. **One Active Role Per User**:
   - A user has at most one active role (`PUT /access-control/users/{user_id}/role` replaces any existing assignment).
   - Path `user_id` and body `user_id` MUST match.
   - `GET /access-control/users/{user_id}/role` returns `UserRoleRead` or `null` when unassigned.
3. **Role Deletion Is Soft-Delete & Guarded**:
   - `DELETE /access-control/roles/{role_id}` is rejected (`400`) if any user is assigned to that role.
4. **Role-Permission Assignments**:
   - `PUT /access-control/roles/{role_id}/permissions/{permission_id}` is idempotent (`204`).
   - `DELETE /access-control/roles/{role_id}/permissions/{permission_id}` requires an active role, existing permission, and existing assignment (`404` otherwise).
5. **Service Lifecycle & Synchronization**:
   - Deactivating a service (`PATCH /access-control/services/{service_id}/active` with `{ "active": false }`) immediately prevents all of its permissions from authorizing requests, without deleting role-permission rows.
   - `POST /access-control/services` returns `201 Created` for new services and `200 OK` when updating/reactivating an existing identifier.
6. **Field Validation & Normalization (Mirror Backend Schemas in `react-hook-form`)**:
   - `RoleCreate` / `RoleUpdate`: `name` trimmed, 1–100 chars (`required` on create); `description` optional/nullable, max 500 chars (sending `null` on `PATCH` clears it).
   - `ServiceCreate`: `identifier` required, 1–100 chars, regex `^[a-z0-9][a-z0-9_-]*$`; `name` required, 1–150 chars; `description` optional/nullable, max 500 chars; `permission_config_path` required, min 1 char (`.py` file under `PERMISSION_CONFIG_ROOT`).
   - `ServiceUpdate`: all fields optional (`name` 1–150, `description` max 500, `permission_config_path` min 1).
   - `ServiceActiveUpdate`: `{ "active": boolean }`.
   - `UserRoleAssignment`: `{ "user_id": "uuid", "role_id": "uuid" }` (valid UUIDs, path `user_id === body user_id`).
7. **Permission-Gated Actions**:
   - Routes require verified Auth identity (`Authorization: Bearer <token>`) and one of:
     - `access_control.role.manage`
     - `access_control.permission.manage`
     - `access_control.service.manage`
     - `access_control.user_role.manage`

---

## 3. Complete HTTP API Contract (`api_contract.md`)

### Conventions
- Base URL: `/access-control`
- Content type: `application/json` for requests and responses.
- All UUIDs are serialized as strings.
- `204 No Content` responses have an empty body (do not expect JSON).
- Error status codes:
  - `400 Bad Request` — Business-rule violations
  - `401 Unauthorized` — Failed authentication (logout + redirect)
  - `403 Forbidden` — Failed authorization (missing ACM permission)
  - `404 Not Found` — Missing records
  - `422 Unprocessable Entity` — Invalid UUIDs or invalid Pydantic payloads

### Response Models

- **`RoleRead`**:
  ```json
  { "id": "uuid", "name": "Manager", "description": "Management role", "is_active": true, "deleted_at": null }
  ```
- **`PermissionRead`**:
  ```json
  { "id": "uuid", "name": "tms.read.task", "description": "Read tasks", "service_id": "uuid", "is_active": true, "metadata_json": null }
  ```
- **`ServiceRead`**:
  ```json
  { "id": "uuid", "identifier": "tms", "name": "Task Management System", "description": "TMS authorization service", "permission_config_path": "/opt/acm/permissions/tms.py", "is_active": true, "deleted_at": null }
  ```
- **`UserRoleRead`**:
  ```json
  { "user_id": "uuid", "role_id": "uuid", "assigned_at": "2026-11-02T16:00:00Z" }
  ```

### Role Routes (`access_control.role.manage`)

- **`POST /access-control/roles`** — Creates an active role.
  - Body: `{ "name": "Manager", "description": "Management role" }`
  - Response: `201 Created`, `RoleRead`
- **`GET /access-control/roles`** — Lists active roles.
  - Response: `200 OK`, `RoleRead[]`
- **`PATCH /access-control/roles/{role_id}`** — Updates role metadata. Both fields optional; `null` description clears it.
  - Body: `{ "name": "Senior Manager", "description": "Updated description" }`
  - Response: `200 OK`, `RoleRead`
- **`POST /access-control/roles/{role_id}/clone`** — Creates a new role copying source role's permission assignments.
  - Body: `{ "name": "Manager Copy", "description": "Copied role" }`
  - Response: `201 Created`, `RoleRead`
- **`DELETE /access-control/roles/{role_id}`** — Soft-deletes a role (rejected `400` if any user is assigned).
  - Response: `204 No Content`

### Role-Permission Routes (`access_control.role.manage`)

- **`PUT /access-control/roles/{role_id}/permissions/{permission_id}`** — Assigns an active permission to an active role (idempotent).
  - Response: `204 No Content`
- **`DELETE /access-control/roles/{role_id}/permissions/{permission_id}`** — Removes role-permission relationship without deleting the permission (`404` if role inactive, permission missing, or assignment missing).
  - Response: `204 No Content`

### User-Role Routes (`access_control.user_role.manage`)

- **`PUT /access-control/users/{user_id}/role`** — Assigns or replaces the user's single active role. Path `user_id` must match body `user_id` and resolve to an active Auth identity.
  - Body: `{ "user_id": "uuid", "role_id": "uuid" }`
  - Response: `200 OK`, `UserRoleRead`
- **`GET /access-control/users/{user_id}/role`** — Returns user's active role assignment.
  - Response: `200 OK`, `UserRoleRead | null`
- **`DELETE /access-control/users/{user_id}/role`** — Removes user's role association.
  - Response: `204 No Content`
- **`GET /access-control/roles/{role_id}/users`** — Lists user assignments for an active role.
  - Response: `200 OK`, `UserRoleRead[]`

### Permission Routes (`access_control.permission.manage`)

- **`GET /access-control/permissions`** — Lists permissions. Optional query params: `service_id` (UUID), `active` (`true` | `false`).
  - Response: `200 OK`, `PermissionRead[]`
- **`GET /access-control/permissions/{permission_id}`** — Returns one permission.
  - Response: `200 OK`, `PermissionRead`
- **`GET /access-control/permissions/{permission_id}/roles`** — Lists roles containing the permission (including inactive roles if relationship remains).
  - Response: `200 OK`, `RoleRead[]`

### Service Routes (`access_control.service.manage`)

- **`POST /access-control/services`** — Registers a service or reactivates/updates an existing identifier.
  - Body: `{ "identifier": "tms", "name": "Task Management System", "description": "TMS authorization service", "permission_config_path": "/opt/acm/permissions/tms.py" }`
  - Response: `201 Created` (new) or `200 OK` (updated/reactivated), `ServiceRead`
- **`GET /access-control/services`** — Lists active services.
  - Response: `200 OK`, `ServiceRead[]`
- **`GET /access-control/services/{service_id}`** — Returns one active service.
  - Response: `200 OK`, `ServiceRead`
- **`PATCH /access-control/services/{service_id}`** — Updates metadata and/or `permission_config_path` (all fields optional).
  - Body: `{ "name": "Updated TMS", "description": "Updated description", "permission_config_path": "/opt/acm/permissions/tms.py" }`
  - Response: `200 OK`, `ServiceRead`
- **`PATCH /access-control/services/{service_id}/active`** — Activates or deactivates a service.
  - Body: `{ "active": false }`
  - Response: `200 OK`, `ServiceRead`
- **`GET /access-control/services/{service_id}/permissions`** — Lists permissions owned by a service. Optional query param: `active=true` (only active) or omitted/`active=false` (all including inactive).
  - Response: `200 OK`, `PermissionRead[]`
- **`POST /access-control/services/{service_id}/synchronize`** — AST-parses `add_permission("name", "description")` from the trusted config file; creates new, reactivates existing, updates descriptions, and marks omitted permissions inactive without deleting role relationships.
  - Response: `200 OK`, `PermissionRead[]`

# RBAC Access Control Frontend — Exact Structure, Placeholders, Actions & Strict UI Execution Guide

> **HOW TO USE THIS SINGLE FILE**
> Give this entire file as your single source of truth when redesigning, updating, or generating UI code.
> **RULE #1 (VISUALS ONLY MAY CHANGE):** Keep the new visual design system, styling, cards, spacing, and polish — **BUT DO NOT** add, remove, rename, merge, split, or relocate any route, page, input field, placeholder, filter option, button, modal, empty state, or action defined below.
> **RULE #2 (STRICT SCOPE):** Everything listed here matches the exact current frontend implementation (`src/`). Anything NOT listed here (such as a Services page, Create Permission form, mock seed data, raw HTTP paths in page titles, or Sample UUID generators) **MUST NOT** be added.

---

## 1. Non-Negotiable Execution Guardrails (Must Obey)

1. **Exact Page Count = 4 Routes Total (1 Public + 3 Workspace):**
   - `/` — Administrator Sign In (`Login`)
   - `/roles` — Roles & Role Creation
   - `/access` — Users, Roles & Access (dual-mode via `?mode=roles|users&roleId=&userId=`)
   - `/permissions` — Available Permissions Catalog (Read-Only)
   - **FORBIDDEN:** Do NOT add a `/services` page, dashboard page, audit log page, settings page, or "Create Permission" page/modal.
2. **Preserve Exact Responsibilities Per Page:**
   - `/roles` manages Role CRUD (**Create, Edit, Clone, Delete**), Role Inspection (`RoleInspectorSheet`), and jumps to `/access` for editing permissions or managing a user. **Do NOT replace `/access` Manage-by-Role with a modal on `/roles`.**
   - `/access` has two segmented modes: **`Manage by Role`** (staged permission matrix + Review Diff sheet + Self-Lockout protection) and **`Manage by User`** (UUID lookup + Quick-Pick chips + Assign/Replace/Remove single role + Read-only Inherited Effective Permissions).
   - `/permissions` is **strictly Read-Only**: browse, search, filter by Service/Action/Status/Coverage, copy canonical key, and open `PermissionInspectorSheet` (which resolves Granting Roles and Effective Users and jumps to `/access`).
3. **Preserve Tech Stack & Live Backend Integration:**
   - **JavaScript only** (`.js` and `.jsx` only — NO `.ts`/`.tsx`, NO TypeScript syntax).
   - **Libraries only:** `@tanstack/react-router`, `@tanstack/react-query`, `axios` (`src/app/apis/axiosClient.js`), `zustand`, `react-hook-form`, `react-toastify`, `lucide-react`, Tailwind CSS v4.
   - **All forms and filter bars MUST use `react-hook-form`** (`useForm`, `useWatch`, `register`, `noValidate`).
   - **No mock data / no seed arrays / no "Generate sample UUID" buttons.** All data comes from live backend endpoints via `src/app/query/*`.
   - **No raw developer endpoint strings in UI headings/labels** (do NOT display `POST /access-control/roles` or `200 OK · null` as user-facing titles).

---

## 2. Global App Shell, Navigation & Fallbacks

### 2.1 Sidebar Navigation (`AdminSidebar`)
* **Brand Header (link to `/roles`):**
  * Title: `Access Control`
  * Subtitle: `RBAC Console`
  * Mobile close button aria-label: `Close navigation menu`
* **Section Label:** `Workspace`
* **Exactly 3 Navigation Links:**
  1. `Roles & Creation` → `/roles`
  2. `Users & Access` → `/access`
  3. `Permissions Catalog` → `/permissions`
* **Sidebar Footer Actions:**
  1. Theme Toggle Button: `Switch to Light Mode` (when dark) / `Switch to Dark Mode` (when light)
  2. Sign Out Button: `Sign Out` → clears auth store and navigates to `/`

### 2.2 Top Control Bar (`AdminLayout` + `Breadcrumbs`)
* Mobile hamburger button aria-label: `Open navigation menu`
* **Breadcrumbs:**
  * Root link (`/roles`): `Access Control`
  * Current route label:
    * `/roles` → `Roles & Creation`
    * `/access` → `Users & Access`
    * `/permissions` → `Permissions Catalog`
* Right controls:
  * Theme toggle icon button (`Switch to light mode` / `Switch to dark mode`)
  * Signed-in User Badge:
    * Line 1: `{user?.name || 'Administrator'}`
    * Line 2: truncated `{user.id}` (`xxxxxxxx…xxxx`) OR `Token Session`

### 2.3 Auth Guard & 404 Fallback (`router.jsx` / `AccessControlRoutes.jsx`)
* Unauthenticated visit to `/roles`, `/access`, or `/permissions` → redirects to `/`.
* Authenticated visit to `/` → redirects to `/roles`.
* Unknown route (404):
  * Eyebrow: `404 — Route Not Found`
  * Heading: `Page Unavailable`
  * Body: `The requested route does not exist in the Access Control console. Return to a verified workspace view.`
  * Button: `Back to Roles` (if authenticated) or `Back to Sign In` (if logged out).

---

## 3. Page 0: `/` — Administrator Sign In (`Login`)

### Header
* Brand: `Precision Access`
* Theme toggle button (`Switch to light mode` / `Switch to dark mode`)

### Card Content
* Badge: `Administrator Sign In`
* Heading (`<h1>`): `Access Control Console`
* Subtitle: `Sign in with your Auth credentials to manage roles, user role assignments, and the permissions catalog.`

### Form Fields, Exact Placeholders & Validation (`react-hook-form`)
1. **Email** (`required` `*`):
   * Label: `Email`
   * Placeholder: `"admin@company.com"`
   * Validation: required (`"Email is required"`), email regex (`"Enter a valid email address"`)
2. **Password** (`required` `*`):
   * Label: `Password`
   * Placeholder: `"Enter your password"`
   * Right toggle button inside input: `Show password` / `Hide password`
   * Validation: required (`"Password is required"`), maxLength `128` (`"Password must be 128 characters or fewer"`)
3. **Submit Button:** `Sign In` (while pending: `Signing In…`)
   * Action: Calls Auth login (`useLoginMutation` → `POST /auth/login`); on `access_token`, navigates to `/roles`.

---

## 4. Page 1: `/roles` — Roles & Role Creation

### 4.1 Header
* Heading (`<h1>`): `Roles & Role Creation`
* Subtitle: `Create least-privilege roles, inspect granted permissions and user assignments, or jump directly to access management.`
* Primary Button: `+ Create Role` → opens `RoleFormSheet` in `create` mode.

### 4.2 Summary Metric Cards (4 Cards — 3 Clickable Filters + 1 Count)
1. **`Total Active Roles`** — Value: `{roles.length}` | Desc: `Show all active roles` | Action: sets filter to `all`
2. **`Assigned Roles`** — Value: count of roles with 1+ users (or `—` if 403) | Desc: `Roles with 1+ assigned users` (or `Restricted (requires user_role.manage)`) | Action: sets filter to `with_users`
3. **`Unassigned Roles`** — Value: count of roles with 0 users (or `—` if 403) | Desc: `Roles with 0 assigned users` (or `Restricted (requires user_role.manage)`) | Action: sets filter to `unassigned`
4. **`Total Assigned Users`** — Value: sum of assigned users across active roles (or `—` if 403) | Desc: `Total user-role assignments` (or `Restricted (requires user_role.manage)`) | Display-only

### 4.3 Partial 403 Notice (Shown only if `permission.manage` or `user_role.manage` returns 403)
* Title: `Partial Access Restriction (403)`
* Shows which secondary permission is restricted while keeping Roles directory usable.

### 4.4 Search & Filter Bar (`react-hook-form`)
1. **Search Input**
   * Label: `Search Roles`
   * Placeholder: `"Search by role name, description, or UUID..."`
   * Filters client-side across `role.name`, `role.description`, and `role.id`.
2. **Dropdown Select**
   * Label: `Assignment Filter`
   * Options:
     * `all` → `All Active Roles`
     * `with_users` → `Assigned to Users` (disabled with ` (Restricted)` if 403)
     * `unassigned` → `Unassigned Roles` (disabled with ` (Restricted)` if 403)
3. **Reset Button (shown when search or filter is active):** `Clear`

### 4.5 Empty States
* **No roles exist (`roles.length === 0`):**
  * Heading: `No Active Roles Found`
  * Body: `Create your first RBAC role to establish least-privilege access policies across your services.`
  * Button: `Create Role`
* **Search/filter yields 0 matches (`filteredRoles.length === 0`):**
  * Heading: `No Roles Match Your Filters`
  * Body: `Adjust your search keywords or clear the active assignment filter.`
  * Button: `Reset Filters`

### 4.6 Directory List / Table (`Showing {filtered} of {total} active roles`)
* **Desktop Table Columns:**
  1. `Role` → `{role.name}`, `{role.description || 'No description provided'}`, `{role.id}`
  2. `Status` → Badge `Active`
  3. `Permissions` → Permission count (or `Restricted` badge)
  4. `Assigned Users` → User count (or `Restricted` badge)
  5. `Actions` →
     * `Inspect` → opens `RoleInspectorSheet`
     * `Manage Access` → navigates to `/access?mode=roles&roleId={role.id}&userId=`
     * Edit icon (`Edit Role`) → opens `RoleFormSheet` (`edit`)
     * Clone icon (`Clone Role`) → opens `RoleFormSheet` (`clone`)
     * Delete icon (`Delete Role`) → opens `ConfirmActionModal` (`high` tier)
* **Mobile Card List:** Same data + action buttons (`Inspect`, `Access`, `Edit`, `Clone`, `Delete`).

### 4.7 Modals / Sheets on `/roles`
1. **`RoleFormSheet` (Create / Edit / Clone)**
   * Titles & Submit Labels:
     * Create: Title `Create Role` | Subtitle `Define a new active role following Least-Privilege defaults.` | Submit `Create Role` | Banner `Least-Privilege Default` (`New roles start with 0 permissions enabled. After creating this role, assign specific permissions in Users & Access.`)
     * Edit: Title `Edit Role` | Subtitle `Update metadata for "{role.name}".` | Submit `Save Changes`
     * Clone: Title `Clone Role` | Subtitle `Create a new role copying permission assignments from "{role.name}".` | Submit `Clone Role` | Banner `Copying permissions from {role.name}` (`All existing permission assignments from the source role will be copied. User assignments are not transferred.`) | Default `name`: `"{role.name} Copy"` (max 100 chars)
   * Fields (`react-hook-form`):
     * **`Role Name` (`*`)**: Placeholder `"e.g., Operations Manager"` | Counter `{len}/100` | Validation: required trimmed 1–100 chars | Hint: `1–100 characters after trimming leading and trailing whitespace.`
     * **`Description` (optional)**: Placeholder `"Describe responsibilities and intended scope..."` | Counter `{len}/500` | Validation: max 500 chars | Hint on Edit: `Leave blank to clear the existing description on save.` (Create/Clone: `Optional summary up to 500 characters.`)
   * Footer buttons: `Cancel`, `{Submit Label}` (pending: `Saving...`)
2. **`RoleInspectorSheet` (Read-Only Inspector)**
   * Header: `{role.name}`, `{role.description || 'No description provided for this role.'}`
   * Identity Card: Status (`Active` / `Inactive`), `{N} Permission(s)`, `{N} User(s)`, `Role UUID` + `Copy UUID` / `Copied` button
   * Section `Granted Permissions` (`{N} total`): lists permissions with Method/Action badge, Risk badge, optional `Inactive` badge. Empty text: `This role currently has 0 granted permissions (Least-Privilege Default). Use "Edit Access Permissions" to assign capabilities.`
   * Section `Assigned Users` (`{N} assigned`): lists `user_id`, `Assigned {date}`, and `Manage User` link → `/access?mode=users&roleId=&userId={assignment.user_id}`. Empty text: `No users are currently assigned to this role.`
   * Footer actions: `Edit`, `Clone`, `Delete`, Primary CTA `Edit Access Permissions` → `/access?mode=roles&roleId={role.id}&userId=`
3. **`ConfirmActionModal` — Delete Role (Tier High / Type-to-Confirm)**
   * Title: `Delete Role "{role.name}"?`
   * Description: `Soft-deleting this role removes it from active access management directories. This action is guarded against active user assignments.`
   * Consequences bullet 1: `{N} user(s) are currently assigned to this role...` + link `Unassign users in Users & Access` (`/access?mode=users`) OR `0 users are currently assigned to this role.`
   * Consequences bullet 2: `{N} permission assignment(s) currently linked to this role will be detached.`
   * Danger Zone: `Type {role.name} to confirm` | Input placeholder: `"{role.name}"` | Disabled until exact match
   * Buttons: `Keep Role`, `Delete Role`

---

## 5. Page 2: `/access` — Users, Roles & Access

### 5.1 Header & Mode Switcher
* Heading (`<h1>`): `Users, Roles & Access`
* Subtitle: `Stage and review role permission changes or manage single-role user assignments with self-lockout safeguards.`
* **Segmented Tab Switcher (`aria-label="Access management mode"`):**
  * Tab 1 (`mode=roles`): `Manage by Role`
  * Tab 2 (`mode=users`): `Manage by User`

### 5.2 Top Summary Metric Cards (4 Cards)
1. `Active Roles` → count | `Available for assignment`
2. `Permissions` → count (or `—`) | `Synced across services`
3. `Services` → count (or `—`) | `Registered domains`
4. `Self-Lockout Guard` → `Active` (`Admin UUID verified`) / `Off` (`No Admin UUID on session`)

---

### 5.3 Mode A: `Manage by Role` (`RoleAccessEditor`)

* **Empty state if no active roles:** `No Active Roles Available` / `Create an active role on the Roles & Creation page before managing role permissions.`
* **Role Selector & Status Card:**
  * Label: `Target Role` → `<select>` of active roles (switching remounts editor / discards unapplied staging cleanly)
  * Status badges: `{N} Baseline Grants`, optional `Your Active Role (Protected)`, optional `{N} Staged`
  * Description text (if present)
  * If editing own active role → Warning banner: **`Tier 4 Self-Lockout Protection Active`** (locks `access_control.*` toggles and excludes them from bulk `Clear All`)
  * If `service.manage` is 403 → Info banner explaining service grouping fallback
* **Save Outcome Banner (after batch save):**
  * All succeeded: `All {N} permission changes saved.`
  * Partial failure: `{S} succeeded, {F} failed (failed changes remain staged below).` + per-permission error list + dismiss button (`Dismiss save status`)
* **Search & Filter Bar (`react-hook-form`):**
  1. `Search Permissions` — Placeholder: `"Search key, module, or description..."`
  2. `Action` — Options: `All Actions`, `View / Read`, `Create`, `Edit / Manage`, `Approve`, `Delete / Remove`
  3. `Service` — Options: `All Services` + service names
  4. `Reset` button (shown when filtered)
* **Empty Filter State:** `No permissions match your current filters.` / `Clear or adjust the search and service filters to view permissions.`
* **Service-Grouped Permission Cards:**
  * Group header: `{service.name}`, `{service.identifier}`, optional `Inactive Service` badge, `{enabled} of {total} permissions enabled`, and 2 bulk action buttons:
    * `Enable All` (skips inactive permissions & locked `access_control.*` self permissions)
    * `Clear All` (skips locked `access_control.*` self permissions)
  * Permission row:
    * Canonical key (`permission.name`), Method badge (`GET` / `POST` / `PATCH` / `APPROVE` / `DELETE` / `CUSTOM`), Risk badge (`Low Risk` / `Medium Risk` / `High Risk` / `Critical Risk`), optional `Inactive` badge, optional `Locked` badge
    * Description (`permission.description || 'No description provided.'`)
    * Edge notes: `Inactive permissions cannot be assigned` OR `Legacy inactive assignment — toggle off to clean up`
    * Right controls: State badge (`Not granted` / `Allowed` / `Staged Add` / `Staged Remove`) + Switch (`aria-label="Toggle {perm.name}"`)
* **Sticky Bottom Pending Action Bar (shown when `pendingCount > 0`):**
  * `{pendingCount} pending change(s)`, `+{N} Grant`, `-{N} Revoke`
  * Buttons: `Review Diff` (opens `DiffReviewSheet`), `Discard` (resets staged changes), `Save Changes` (`Saving Changes...`)
* **`DiffReviewSheet` (`Review Permission Changes`):**
  * Subtitle: `Staged changes for role "{roleName}" ({totalChanges} pending)`
  * High/critical warning box when applicable
  * Sections: `Permissions to Grant ({N})` (`+ Grant`) and `Permissions to Revoke ({N})` (`- Revoke`), showing permission key, risk badge, description, and `{service} · {method}`
  * Footer buttons: `Discard All`, `Keep Editing`, `Confirm & Save ({totalChanges})`

---

### 5.4 Mode B: `Manage by User` (`UserRoleManager`)

* **Card 1: `Lookup User by UUID`:**
  * Description: `Enter an active Auth user UUID or pick a discovered user below. Queries run only when you submit a valid UUID or select a chip.`
  * Form (`react-hook-form`):
    * Hidden/sr-only label: `User UUID`
    * Placeholder: `"e.g. 550e8400-e29b-41d4-a716-446655440000"`
    * Validation: required (`"User UUID is required"`), strict UUID regex (`"Enter a valid UUID"`)
    * Submit button: `Lookup User`
  * Subsection `Quick-Pick Active Identities`:
    * `My Account ({shortUuid})` chip (if logged-in user UUID exists)
    * Discovered assigned user chips: `{shortUuid} · {roleName}`
    * Fallback notes if 403 or none discovered
* **Empty State (before lookup/selection):**
  * Title: `No User Selected`
  * Subtitle: `Submit a valid user UUID or pick a quick-pick chip above to view and manage that user's role assignment.`
* **Card 2: `User Role Assignment` (once valid UUID is loaded):**
  * Header: `User Role Assignment`, optional `Your Account` badge, full `{activeUserId}`, status badge (`Assigned: {roleName}` or `Unassigned`)
  * If assigned:
    * Shows `{currentRole.name || 'Active Role'}`, truncated `{role_id}`, `Assigned {formattedDate}`, and **`Remove Role`** button (disabled with lock icon if `isSelfTarget`)
  * If unassigned:
    * Notice: `This user currently has no active role assigned. Select a role below to grant access.`
  * If `isSelfTarget && currentAssignment`:
    * Warning: `Self-lockout protection: You cannot remove your own active role or replace it with a role that lacks access_control.* management permissions.`
  * Assign / Replace Form (`react-hook-form`):
    * Label: `Replace Active Role (1 Active Role Per User)` (when assigned) OR `Assign Active Role` (when unassigned)
    * Select default option: `"Select an active role..."` + active roles
    * Validation: required (`"Select a role to assign"`)
    * Alert if self downgrade lacks `access_control.*`
    * Submit button: `Replace Role` or `Assign Role` (pending: `Saving...`)
* **Card 3: `Inherited Effective Permissions` (shown when user has active role):**
  * Badge: `Read-Only · Role Inheritance`
  * Subtitle: `Users inherit permissions strictly from their single active role ({roleName}). Per-user overrides are not part of the API contract.`
  * Action button: `Edit Role Permissions` → switches `/access` to `mode=roles&roleId={currentAssignment.role_id}`
  * Service-grouped read-only permission rows showing `{perm.name}`, method badge, description, and `Inherited` / `Inactive on Service` status badge.
* **`ConfirmActionModal` — Remove User Role (Tier Medium):**
  * Title: `Remove User Role?`
  * Description: `Remove the active role "{roleName}" from user {activeUserId}?`
  * Consequences:
    1. `This user will become unassigned immediately.`
    2. `All inherited permissions from "{roleName}" will be revoked.`
  * Buttons: `Keep Role`, `Remove Role`

---

## 6. Page 3: `/permissions` — Available Permissions Catalog

### 6.1 Header & Governance Notice
* Heading (`<h1>`): `Available Permissions Catalog` + Badge: `Read-Only`
* Subtitle: `Audit canonical permission keys, risk classification, lifecycle status, and live role coverage across registered services.`
* Button: `Refresh` (refetches permissions, services, roles)
* Notice bar: `Read-only catalog synced from service permission definitions. Permissions cannot be created manually.` (+ optional `Service names restricted`, `User counts restricted` badges)

### 6.2 Clickable Summary Metric Cards (4 Cards)
1. **`Total Permissions`** — `Show all synced permissions` (sets status/assignment/action = `all`)
2. **`Active Permissions`** — `Enabled in active service definitions` (sets `statusFilter = 'active'`)
3. **`Granted to Roles`** — `Assigned to at least one role` (sets `assignmentFilter = 'granted'`)
4. **`Unassigned Permissions`** — `Zero granting roles currently linked` (sets `assignmentFilter = 'unassigned'`)

### 6.3 Search & Filter Bar (`react-hook-form`)
1. **Search Input** — Label: `Search Permissions` | Placeholder: `"Canonical key, description, or service…"`
2. **Service / Module Dropdown** — Label: `Service` (or `Module Prefix` if 403) | Default: `All Services` (or `All Modules`)
3. **Action Dropdown** — Label: `Action` | Options: `All Actions`, `View / Read`, `Create`, `Edit / Manage`, `Approve`, `Delete / Remove`
4. **Status Dropdown** — Label: `Status` | Options: `All Statuses`, `Active`, `Inactive`
5. **Coverage Dropdown** — Label: `Coverage` | Options: `All Coverage`, `Granted to Roles`, `Unassigned`
6. Footer bar: `Showing {filtered} of {total} permissions` + **`Clear Filters`** button (when any filter is active)

### 6.4 Empty States
* Zero synced permissions: `No permissions synchronized yet` / `Permissions appear automatically once registered services synchronize their configuration files.`
* Filter yields 0: `No permissions match your filters` / `Try adjusting your search text, service filter, action filter, or lifecycle criteria.` + `Clear Filters` button.

### 6.5 Directory View (Desktop Table + Mobile Service-Grouped Lists)
* **Desktop Table Columns:**
  1. `Service / Module` → `{service.name || meta.module}` + `{service.identifier || service_id slice}`
  2. `Canonical Key & Description` → `{permission.name}`, **`Copy`** / **`Copied`** button, `{permission.description || 'No description provided.'}`
  3. `Action / Method` → `{methodLabel} · {actionLabel}` badge
  4. `Risk` → `Low` / `Medium` / `High` / `Critical` badge
  5. `Status` → `Active` / `Inactive` badge
  6. `Granting Roles` → count (or `Restricted`)
  7. `Inspect` → **`Inspect`** button (opens `PermissionInspectorSheet`)
* **Mobile Inset-Grouped Lists (grouped by service or module):**
  * Group header: `{service.name}` / `{identifier}` + item count
  * Row: key, description, badges (`{methodLabel} · {actionLabel}`, `{Risk} Risk`, `Active`/`Inactive`, `{N} role(s)`), and two actions: **`Copy Key`** (`Copied`) + **`Inspect`**.

### 6.6 `PermissionInspectorSheet` (`Permission Coverage & Metadata`)
* Subtitle: `Read-only definition synchronized from trusted service permission declarations.`
* **Identity Card:**
  * `Canonical Permission Key` + **`Copy Key`** (`Copied`) button
  * Badges: `{methodLabel} · {actionLabel}`, `{Low/Medium/High/Critical} Risk`, `Active`/`Inactive`, `Module: {module}`
  * `Description`
  * `Permission UUID` + copy icon button (`Copy permission UUID`)
  * `Owning Service` (name, identifier, optional `Service Inactive` / `Service metadata restricted` badge)
* **Optional Metadata JSON:** Displayed only when `permission.metadata_json !== null && permission.metadata_json !== undefined` (`Metadata JSON`)
* **Granting Roles (`{N}`):**
  * Lists each role with `{role.name}`, `Active` / `Inactive` badge, `{N} user(s)`, description, UUID
  * Action for active roles: **`Edit in Role Management`** → closes sheet and navigates to `/access?mode=roles&roleId={role.id}`
  * Inactive roles show read-only chip: `Inactive role (read-only)`
* **Effective Users via Active Roles (`{N}`):**
  * Lists unique users inheriting this permission through active roles (`user_id`, granting role badge(s), `Assigned {date}`)
  * Action per user: **`Manage User`** → closes sheet and navigates to `/access?mode=users&userId={entry.user_id}`
* **Footer:** `Changes to permissions are managed exclusively via service config sync.` + **`Close`** button.

---

## 7. Allowed Backend API Endpoints (Do Not Invent Others)

* **Auth (Login):** `POST /auth/login`
* **Roles:** `GET /access-control/roles`, `POST /access-control/roles`, `PATCH /access-control/roles/{role_id}`, `POST /access-control/roles/{role_id}/clone`, `DELETE /access-control/roles/{role_id}`
* **Role-Permissions:** `PUT /access-control/roles/{role_id}/permissions/{permission_id}`, `DELETE /access-control/roles/{role_id}/permissions/{permission_id}`
* **User-Roles:** `GET /access-control/users/{user_id}/role`, `PUT /access-control/users/{user_id}/role`, `DELETE /access-control/users/{user_id}/role`, `GET /access-control/roles/{role_id}/users`
* **Permissions:** `GET /access-control/permissions`, `GET /access-control/permissions/{permission_id}`, `GET /access-control/permissions/{permission_id}/roles`
* **Services (Metadata lookup only — no Services UI page):** `GET /access-control/services`

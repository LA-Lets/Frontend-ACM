---
trigger: always_on
---

# Coding Style & Implementation Patterns (Strict)

Follow these exact coding patterns for every feature so all modules stay consistent with the blueprint. Visual design, color tokens, spacing, and UI/UX layout behavior are governed strictly by `.agents/rules/ui-design-constraint.md` and `UI/UX Refernce/`.

---

## 1. Component & Module Style

- Write **functional arrow components** with `export default ComponentName;` at the bottom (named exports may also be included when imported as `{ Name }`).
- Order imports consistently:
  1. React core hooks (`import { useState, useMemo } from 'react';`)
  2. Third-party libraries (`@tanstack/react-router`, `@tanstack/react-query`, `react-hook-form`, `react-toastify`)
  3. Local modules (`../../store/...`, `../../app/query/...`, `../../components/...`, `../../utils/...`)
  4. Icons (`lucide-react`)
- Keep ESLint clean against `eslint.config.js` (`@eslint/js`, `react-hooks`, `react-refresh`). Note that React Compiler (`babel-plugin-react-compiler`) is enabled—follow Rules of React strictly (no mutating props/state, no reading refs during render, use `useWatch` instead of `watch()` from RHF, no synchronous `setState` inside `useEffect`).

---

## 2. Routing Pattern (`@tanstack/react-router`)

- Use **code-based routing** in `src/app/router/`:
  - `router.jsx` defines `const rootRoute = createRootRoute({ component: () => <Outlet /> });`.
  - Define `indexRoute` (`path: '/'`) and attach modular route branches via `create<Module>Routes(rootRoute)`.
  - Each modular `*Routes.jsx` creates a parent layout route (`id` or `path`, `component: <Role>Layout`) and attaches child routes with `parentRoute.addChildren([...])`.
  - Combine everything in `const routeTree = rootRoute.addChildren([...]);` and export `export const router = createRouter({ routeTree });`.
- Navigate using `<Link to="..." />` or `const navigate = useNavigate(); navigate({ to: '...' });` and inspect paths with `useLocation()`.

---

## 3. API & Axios Pattern (`src/app/apis/`)

- Never call `axios` directly in pages, components, or stores. Always use `axiosClient` from `src/app/apis/axiosClient.js`.
- `axiosClient` conventions:
  - Uses `baseURL: import.meta.env.VITE_API_BASE_URL || ...`, `timeout: 15000`, `withCredentials: true`, JSON headers.
  - Request interceptor reads `useAuthStore.getState().token` and sets `config.headers.Authorization = \`Bearer ${token}\``.
  - Response interceptor unwraps `response.data || response` on success, and on error handles `401` (toast + `useAuthStore.getState().logout()` + redirect to `/`), `403`, `404`, `500`, timeout (`ECONNABORTED`), and network errors via `toast.error`, returning `Promise.reject({ status, message, data: error.response?.data })`.
- Re-export API modules cleanly through `src/app/apis/index.js`.

---

## 4. State Management Pattern (`src/store/`)

- Use Zustand with `persist` and `createJSONStorage(() => localStorage)`:
  ```js
  export const useExampleStore = create(
    persist(
      (set, get) => ({
        // state & actions
      }),
      {
        name: 'example-storage',
        storage: createJSONStorage(() => localStorage),
      }
    )
  );
  ```
- Read store slices in components via selector functions (`useAuthStore((state) => state.user)`), and access outside React via `.getState()` (e.g., inside `axiosClient.js`).
- Keep `themeStorage.js` (`useThemeStore`) defaulting to `theme: 'dark'` and toggling `.dark` and `data-theme` on `document.documentElement`.

---

## 5. Layout, Navigation & Page Scope Pattern

- **Layouts (`src/layouts/*Layout.jsx`)**:
  - Shell chrome only: Navigation sidebar/drawer, sticky Control Layer header (`<Breadcrumbs />`, theme toggle, user badge), and `<main>{children || <Outlet />}</main>`.
- **Sidebars (`src/components/sidebar/*Sidebar.jsx`)**:
  - Declare `navItems` above the component, manage mobile drawer state cleanly, navigate via TanStack `<Link>`, and provide a `Logout` action calling `logout()` + `navigate({ to: '/' })`.
- **Breadcrumbs (`src/components/Breadcrumbs.jsx`)**:
  - Derive segments from `useLocation().pathname` mapped against a `ROUTE_LABELS` dictionary.
- **Pages (`src/pages/`)**:
  - Orchestrate data queries/mutations (`src/app/query/`), forms/filter bars (`react-hook-form`), and reusable UI primitives (`src/components/`), styled strictly per `.agents/rules/ui-design-constraint.md`.

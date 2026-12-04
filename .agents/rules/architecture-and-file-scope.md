---
trigger: always_on
---

# Architecture, Stack & File Scope Rules (Strict)

Every file created or modified in the frontend MUST adhere strictly to this blueprint. Deviations, extra top-level folders, TypeScript syntax, or external/unapproved libraries and methods are strictly forbidden.

---

## 1. Language Constraint: JavaScript Only for React

- Use **JavaScript (ES Modules)** exclusively:
  - `.jsx` for any file containing JSX (`App.jsx`, `main.jsx`, `router.jsx`, `*Routes.jsx`, `components/**/*.jsx`, `layouts/**/*.jsx`, `pages/**/*.jsx`).
  - `.js` for non-JSX modules (`src/app/apis/*.js`, `src/app/query/*.js`, `src/store/*.js`, `src/utils/*.js`, `vite.config.js`, `eslint.config.js`).
- **Strictly Forbidden**:
  - `.ts`, `.tsx`, `.d.ts`, `tsconfig.json`.
  - TypeScript annotations (`: string`, `interface`, `type`, `enum`, `as Foo`, `<T>` generics on hooks like `useState<string>()`).
- Optional JSDoc comments (`@param`, `@returns`) are allowed for documentation only.

---

## 2. Approved Tech Stack (No External Methods or Libraries)

Only use the exact libraries and APIs defined in `package.json`:

| Concern | Mandatory Library / Method | Forbidden Alternatives |
| :--- | :--- | :--- |
| Framework | `react`, `react-dom` (React 19 + React Compiler via Babel preset) | Preact, Class components |
| Build Tool | `vite` + `@vitejs/plugin-react` + `@rolldown/plugin-babel` (`babel-plugin-react-compiler`) | Webpack, Parcel, CRA, Next.js |
| Styling | `tailwindcss` v4 via `@tailwindcss/vite` (`src/index.css`) | CSS Modules, Sass/SCSS, styled-components, Emotion, MUI, AntD, Chakra, Bootstrap |
| Routing | `@tanstack/react-router` (code-based route tree) | `react-router-dom`, file-based route generation, manual `window.history` |
| HTTP Client | `axios` via `src/app/apis/axiosClient.js` | `fetch()`, `ky`, `got`, `superagent`, ad-hoc `axios.create()` calls |
| Server State | `@tanstack/react-query` (hooks in `src/app/query/`) | `useEffect` + `useState` manual fetchers, SWR, RTK Query, Apollo |
| Client State | `zustand` (`persist`, `createJSONStorage(() => localStorage)`) | Redux, Redux Toolkit, React Context state stores, Jotai, Recoil, MobX |
| Forms & Filters | `react-hook-form` (`useForm`, `useFieldArray`, `useWatch`) | Formik, uncontrolled `FormData`, manual `useState` per input |
| Notifications | `react-toastify` (`toast`) | `window.alert()`, `sonner`, `react-hot-toast` |
| Icons | `lucide-react` | `react-icons`, `@heroicons`, FontAwesome, custom icon packs |

Do NOT add new npm packages unless the user explicitly instructs you to install them.

---

## 3. Fixed Folder Structure

All project files MUST reside inside this exact fixed directory tree. Do NOT create new directories inside `src/` outside these fixed folders (for example, never create `src/hooks/`, `src/services/`, `src/context/`, `src/types/`, `src/styles/`, or `src/features/`).

```text
<project-root>/
├── .agents/
│   └── rules/                  # Workspace agent rules (always_on)
├── public/                     # Static assets served directly at /
├── src/
│   ├── app/
│   │   ├── apis/               # Axios client & pure API endpoint modules (.js)
│   │   ├── query/              # TanStack Query client & query/mutation hooks (.js)
│   │   └── router/             # TanStack Router code-based route tree (.jsx)
│   ├── assets/                 # Bundled static assets (images, SVGs)
│   ├── components/             # Reusable UI & navigation components (.jsx)
│   ├── layouts/                # Role/section shell layouts (.jsx)
│   ├── pages/                  # Route-level page views (.jsx), grouped by role/module
│   ├── store/                  # Zustand persisted global stores (.js)
│   ├── utils/                  # Pure helper functions, formatters, constants, mock data (.js)
│   ├── App.jsx                 # Root App shell rendering providers + RouterProvider
│   ├── index.css               # Tailwind v4 entry + @custom-variant dark
│   └── main.jsx                # React 19 createRoot mount
├── .gitignore
├── AGENTS.md
├── api_contract.md             # Read-only API contract reference
├── eslint.config.js
├── index.html
├── package.json
└── vite.config.js
```

---

## 4. Strict File Scope Rules

Every file MUST stay strictly within the scope of its folder:

1. **`src/app/apis/` (`.js` only)**
   - Contains `axiosClient.js` (the single shared Axios instance with auth token request interceptor and error-toasting response interceptor), `index.js` (barrel exports), and domain API modules (e.g., `authApi.js`, `usersApi.js`).
   - API modules export plain async functions using `axiosClient`.
   - **Out of scope**: JSX, React hooks, TanStack Query hooks, Zustand store definitions, UI components.

2. **`src/app/query/` (`.js` only)**
   - Contains `queryClient.js` (when configured) and TanStack Query hooks (`useQuery`, `useMutation`, `useQueryClient`) organized by domain.
   - Query hooks MUST call functions imported from `src/app/apis/`, never raw `axios` or `fetch()`.
   - **Out of scope**: JSX, raw Axios instance setup, routing definitions.

3. **`src/app/router/` (`.jsx` only)**
   - Contains `router.jsx` (defining `rootRoute`, `indexRoute`, assembling `routeTree`, and exporting `router`) and modular route-tree factories named `<RoleOrModule>Routes.jsx` exporting `create<RoleOrModule>Routes(rootRoute)`.
   - **Out of scope**: API calls, Zustand store creation, complex page UI (only route definitions linking `layouts/` and `pages/`).

4. **`src/store/` (`.js` only)**
   - Contains Zustand stores using `create(persist(..., { name, storage: createJSONStorage(() => localStorage) }))`.
   - Standard stores: `themeStorage.js` (`useThemeStore`) and `useAuthStore.js` (`useAuthStore`).
   - **Out of scope**: JSX, UI components, React hooks, direct routing calls.

5. **`src/layouts/` (`.jsx` only)**
   - Contains shell layout components (e.g., `AdminLayout.jsx`, `EmployeeLayout.jsx`).
   - Responsible ONLY for page chrome: role sidebar, sticky top header (`<Breadcrumbs />`, theme toggle, user badge), and `<main>{children || <Outlet />}</main>`.
   - **Out of scope**: Form logic, domain tables, API calls.

6. **`src/components/` (`.jsx` only)**
   - Contains shared, reusable UI and navigation components (`Breadcrumbs.jsx`, `sidebar/<Role>Sidebar.jsx`, reusable modals, badges, table widgets).
   - **Out of scope**: Route tree creation, raw Axios setup, top-level page definitions.

7. **`src/pages/` (`.jsx` only)**
   - Contains route-level page components. Top-level shared pages (e.g., `Login.jsx`) sit directly in `src/pages/`; role/module pages sit in subfolders (e.g., `src/pages/admin/...`).
   - Pages orchestrate layout sections, `react-hook-form`, `src/app/query/` hooks, `src/store/`, and `src/components/`.
   - **Out of scope**: Defining `axios.create()`, defining routes, or defining Zustand stores inside page files.

8. **`src/utils/` (`.js` only)**
   - Contains pure helper functions, formatters, static constants, and mock datasets.
   - **Out of scope**: JSX, React hooks, API clients, Zustand stores.

9. **Root Entry Files (`src/main.jsx`, `src/App.jsx`, `src/index.css`)**
   - `src/main.jsx`: Mounts `<StrictMode><App /></StrictMode>` via `createRoot`.
   - `src/App.jsx`: Top-level provider composition (`RouterProvider`, and `QueryClientProvider` / `ToastContainer` when active).
   - `src/index.css`: Tailwind v4 `@import "tailwindcss";` and `@custom-variant dark (&:where(.dark, .dark *));`.

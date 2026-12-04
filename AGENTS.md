# Frontend Project Rules & Blueprint

This workspace uses a strict **JavaScript-only React + Vite** architecture based on the project blueprint. Every agent working in this repository MUST obey all rules in `.agents/rules/` without exception.

## Non-Negotiable Constraints

1. **JavaScript Only (No TypeScript)**: Use `.js` and `.jsx` exclusively. Never create `.ts`, `.tsx`, `tsconfig.json`, or write TypeScript syntax (`interface`, `type`, generics, `as` casts).
2. **Fixed Folder Structure Only**: Only place files in the pre-defined blueprint folders under `src/` (`src/app/apis`, `src/app/query`, `src/app/router`, `src/assets`, `src/components`, `src/layouts`, `src/pages`, `src/store`, `src/utils`). Do NOT invent new top-level `src/` directories (no `hooks/`, `services/`, `context/`, `types/`, `styles/`, `features/`).
3. **No External Methods or Unapproved Libraries**: Strictly use the installed blueprint stack (`@tanstack/react-router`, `@tanstack/react-query`, `axios`, `zustand`, `react-hook-form`, `react-toastify`, `lucide-react`, Tailwind CSS v4). Never substitute `fetch()`, `react-router-dom`, Redux, Context state stores, CSS modules, UI component libraries, or alternative form/icon libraries.
4. **Strict File Scope**: Each directory has one single responsibility (API client vs. React Query hooks vs. TanStack Router vs. Zustand stores vs. Layouts vs. Components vs. Pages vs. Utils). Never cross-mix responsibilities.
5. **Forms & UI**: Every form/filter bar MUST use `react-hook-form`. Every UI component MUST strictly follow `.agents/rules/ui-design-constraint.md` and the specifications in `UI/UX Refernce/` (`Access Control UI_UX Execution Plan.md` and `Apple HIG Web Color Systems.md`) — Mobile-First, Apple HIG / Precision Access tokens, Dark Mode by default (`useThemeStore`).
6. **Frontend-Only Scope & Immutable API Contract**: Work ONLY on the frontend. Never modify `api_contract.md` or invent uncontracted endpoints/fields.
7. **API Contract First**: Always check `.agents/rules/api-contract-first.md` and `api_contract.md` BEFORE implementing any frontend API, query hook, form, or UI flow. Follow all contract routes, schemas, status codes, and domain rules strictly.

Detailed mandatory rules are enforced via `.agents/rules/`:
- `.agents/rules/architecture-and-file-scope.md`
- `.agents/rules/coding-style-and-patterns.md`
- `.agents/rules/form-rules.md`
- `.agents/rules/ui-design-constraint.md`
- `.agents/rules/api-contract-first.md`

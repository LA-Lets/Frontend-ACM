---
trigger: always_on
---

# Form Rules (Strict React Hook Form)

- Use **`react-hook-form`** for **every form** created in this application (authentication forms, create/edit modals, multi-step wizards, and table search/filter bars).
- Use React Hook Form features consistently to keep forms clean, reactive, and convenient:
  - Configure `useForm({ defaultValues: { ... }, mode: 'onTouched' })` for interactive forms.
  - Always put `noValidate` on `<form onSubmit={handleSubmit(onSubmit)} noValidate>` so RHF handles validation messages consistently.
  - Use `register(fieldName, { required: '...', minLength: ..., pattern: ... })` with explicit, user-friendly error messages.
  - Display inline validation errors beneath each field using `formState: { errors }`, styled with the semantic danger token from `.agents/rules/ui-design-constraint.md` (`var(--status-danger)`).
  - Apply conditional error borders using semantic tokens (`var(--status-danger)` on error vs `var(--border-control)` / `var(--accent-primary)` on normal/focus).
  - Use `useWatch({ control, name })` (or `useWatch({ control })`) instead of `watch()` for reactive UI updates and filter bars (required for React Compiler compatibility).
  - Use `useFieldArray({ control, name })` for dynamic repeatable rows/lists.
  - Use `trigger(stepFields)` for per-step validation in multi-step forms.
  - Use `setValue(name, value, { shouldValidate: true, shouldDirty: true })` for programmatic field updates and `reset(...)` when hydrating edit modals or clearing forms.
  - Bind submit button disabled state to `formState.isSubmitting`.
- Never build manual `useState`-per-field form handlers or raw `FormData` parsing.

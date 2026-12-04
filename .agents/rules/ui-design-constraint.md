---
trigger: always_on
---

# UI & Design Constraints (Strict — Apple HIG & Precision Access Only)

All visual design, layout, spacing, typography, color tokens, accessibility, and UX patterns MUST follow these two specification documents strictly:
- [Access Control UI_UX Execution Plan.md](file:///c:/Lets/RBAC/UI/UX%20Refernce/Access%20Control%20UI_UX%20Execution%20Plan.md)
- [Apple HIG Web Color Systems.md](file:///c:/Lets/RBAC/UI/UX%20Refernce/Apple%20HIG%20Web%20Color%20Systems.md)

Never use arbitrary color scales or hardcoded raw hex values in components outside the semantic CSS variables defined in `src/index.css`.

---

## 1. Semantic Color Architecture (Precision Access / Apple HIG)

- Author Light and Dark themes as co-equal designs using CSS `color-scheme: light dark`, `light-dark()`, semantic CSS variables in `src/index.css`, and `useThemeStore` (`src/store/themeStorage.js`, defaulting to `'dark'`, setting `.dark` and `data-theme` on `<html>`).
- Bind UI elements strictly to **semantic CSS token roles** (`var(--surface-canvas)`, `var(--surface-primary)`, `var(--surface-secondary)`, `var(--surface-inset)`, `var(--label-primary)`, `var(--label-secondary)`, `var(--label-tertiary)`, `var(--accent-primary)`, `var(--accent-link)`, `var(--status-allow)`, `var(--status-warning)`, `var(--status-danger)`, `var(--border-subtle)`, `var(--border-control)`, `var(--focus-ring)`), never raw hex values or shade names.
- **Stepped Dark Surfaces & Low-Halation**:
  - Light: `#fafafa` canvas, `#ffffff` cards, `#f5f5f7` secondary surfaces, `#f2f2f7` inset fields, `#1d1d1f` primary text, `#6e6e73` secondary text, `#0071e3` primary CTA, `#0066cc` links, `#1d8649` allow/success, `#bf4800` warning, `#d32f2f` danger/deny.
  - Dark: `#0f1011` canvas, `#191a1b` cards/sidebars, `#242529` / `#28282c` elevated sheets/popovers, `#121212` inset inputs, `#f5f5f7` primary text, `#a1a1a6` secondary text, `rgba(255, 255, 255, 0.08)` hairline borders, `#0071e3` / `#2997ff` / `#0a84ff` accents, `#30d158` allow/success, `#ff9230` warning, `#ff4245` danger/deny.

---

## 2. Mobile-First Layout, 8pt Grid & Apple HIG Ergonomics

- **8pt/4pt Canonical Spacing**: Use `4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px` consistently (`16px` mobile margins/card padding, `24px` section gaps).
- **Touch Targets & Safe Areas**: Minimum `44×44px` hit targets on mobile (≥ `24–28px` on dense desktop grids) and `env(safe-area-inset-*)` protection on sticky bars/sheets.
- **Responsive Patterns**:
  - Replace wide desktop tables with mobile **Inset Grouped** cards/lists (`min-height: 44px` / `60px` rows, zero horizontal scrolling).
  - Render dialogs/inspectors as **Bottom Sheets** on mobile (`< 640px`, with grabber handle) and centered dialogs on desktop.
  - Strictly separate the **Content Layer** (opaque cards, tables, text) from the **Control Layer** (floating/sticky translucent Liquid Glass headers/action bars with `prefers-reduced-transparency`, `prefers-contrast: more`, `forced-colors: active`, and `prefers-reduced-motion` fallbacks).

---

## 3. WCAG 2.2 AA & RBAC Safety UX

- **1.4.1 Use of Color**: Never rely on color alone—pair every status/permission indicator with a distinct Lucide icon + explicit text label.
- **2.4.11 & 2.4.13 Focus**: High-contrast `:focus-visible` outlines (`≥ 2px` perimeter, `≥ 3:1` contrast) and `scroll-margin` offsets so sticky headers/bars never obscure focused controls.
- **Risk-Calibrated Destructive Safeguards**: Match confirmation friction to blast radius (Undo/neutral for Tier 1, Consequence Modal naming affected impact for Tier 2, Danger Zone + Type-to-Confirm for Tier 3, Hard Block for Tier 4 self-lockout).

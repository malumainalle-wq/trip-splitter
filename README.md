# Trip Splitter

A two-page Goa trip expense tracker built with React, strict TypeScript, Redux Toolkit, React Router, CSS Modules, and Vitest.

## Running the App

```bash
npm install
npm run dev
```

Other available scripts:
- `npm run typecheck` — strict TypeScript check (`tsc --noEmit`)
- `npm run lint` — ESLint with `typescript-eslint`
- `npm test` — Vitest + React Testing Library test suite
- `npm run build` — production build (`tsc --noEmit && vite build`)

Everything required in the specification is implemented and verified.

## Paise Allocation Rules

All money is stored and calculated in integer paise and formatted into Indian Rupees (`₹1,00,000.00`) only on display:

- **Equal split:** `base = Math.floor(amount / count)` and `remainder = amount % count`. Extra paise (1 paisa each) are assigned deterministically to the earliest selected members in trip member order.
- **Percentage split:** Percentages are converted to integer basis points (`percent * 100`) and allocated using the Largest Remainder (Hamilton) method, breaking remainder ties by trip member order so allocated shares always sum to the exact expense amount.

## Key Decisions & Why

1. **Redux for domain state, local state for the form:** Redux Toolkit (`membersSlice` and `expensesSlice`) holds canonical trip members and expenses so both pages and balance calculations share a single source of truth. Temporary form inputs, split-mode fields, and validation errors live in `AddExpensePage` local state because nothing outside the form needs draft edits.
2. **Redux middleware for `localStorage` persistence:** Initial expenses load in `createAppStore()` via `loadInitialTripData()` (falling back to `src/data/sample-data.json` with runtime type-guard validation if storage is missing or corrupted). A Redux middleware writes to `localStorage` on `addExpense` and `deleteExpense`. This keeps reducers pure, prevents components from calling `localStorage` directly, and makes store tests isolated.
3. **Pure TypeScript domain modules:** Currency parsing (string-based, avoiding floating-point precision loss), split math, balance aggregation, and form validation live in `src/utils/` without React imports, allowing direct unit testing and full validation across all fields on submit.

## With Another Day

I would add expense editing, a minimal "who pays whom" settlement suggestion list, and end-to-end Playwright coverage at 360px mobile width.

## AI Tools Usage

I used an AI coding assistant to scaffold the project configuration, draft repetitive CSS Modules and test boilerplate, and verify edge cases in the basis-point percentage allocation logic. Every calculation, validation rule, and component was reviewed and verified with unit and integration tests.

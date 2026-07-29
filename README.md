# Calculator

A calculator built as two independent projects: a React + TypeScript frontend and a Go backend microservice that performs the calculations. The UI is based on the mockup in [`mockup/`](mockup/calculator-mockup.png).

## Project structure

```
calculator/
├── frontend/                React + TypeScript + Tailwind CSS calculator UI
├── backend/                 Go microservice that evaluates expressions
├── mockup/                  Reference design for the UI
├── unit-testing-coverage/   Committed coverage reports (frontend + backend)
└── prompts.txt              Prompts used to build this project
```

## Prerequisites

- Node.js 22+ and npm
- Go 1.22+

## Setting up Go

If you don't have Go installed locally:

- **macOS:** `brew install go`, or download the installer from [go.dev/dl](https://go.dev/dl/)
- **Windows / Linux:** download the installer/archive for your OS from [go.dev/dl](https://go.dev/dl/) and follow the instructions there
- **Any OS via a version manager:** e.g. [`gvm`](https://github.com/moovweb/gvm) or [`asdf`](https://asdf-vm.com/) with the Go plugin, if you need to manage multiple Go versions

Verify the install:

```bash
go version   # should print go1.22 or newer
```

No further configuration is needed — the backend has no external dependencies (see [`go.mod`](backend/go.mod)), so `go run .` and `go test ./...` work right after installing Go.

## Running the backend

```bash
cd backend
go run .
```

Starts an HTTP server on **http://localhost:4000** exposing:

```
POST /api/calculate
Content-Type: application/json

{ "expression": "sqrt(144)+2^3" }
```

Response:

```json
{ "result": "20" }
```

or, on an invalid expression / division by zero:

```json
{ "error": "division by zero" }
```

Run the test suite:

```bash
cd backend
go test ./...
```

## Running the frontend

```bash
cd frontend
npm install   # first time only
npm run dev
```

Opens the app on **http://localhost:5173**. The `=` button calls the backend directly at `http://localhost:4000/api/calculate`, so start the backend first (or alongside it) for calculations to work — CORS is already enabled on the backend for this.

Other scripts:

```bash
npm run build          # type-check + production build
npm run lint            # oxlint
npm run preview         # preview the production build
npm test                # run the Vitest suite once
npm run test:watch      # run tests in watch mode
npm run test:coverage   # run tests and print a coverage report
```

## How operators work

The backend receives the whole expression as a single string (e.g. `"(2*3)^3+sqrt(81)"`) and evaluates it with a recursive-descent parser, so normal arithmetic precedence and parentheses work as expected. Supported operators, from lowest to highest precedence:

| Operator | Symbol | Precedence | Associativity | Notes |
|---|---|---|---|---|
| Addition / Subtraction | `+` `-` | lowest | left-to-right | `-` is also used as a unary minus, e.g. `-5+10` |
| Multiplication / Division | `*` `/` | middle | left-to-right | dividing by `0` returns an `error`, not `Infinity` |
| Percent | `%` | binds to the value it follows | — | see below |
| Power | `^` | highest | **right**-to-left | `2^3^2` evaluates as `2^(3^2)` = `512` |
| `sqrt(...)` | — | evaluates its own parenthesized sub-expression first | — | negative input returns an `error` |
| `( ... )` | — | overrides all of the above | — | can be nested arbitrarily |

**Percent (`%`) uses calculator semantics, not programming-language modulo.** Its meaning depends on what precedes it:

- **Standalone** — divides by 100: `50%` → `0.5`
- **After `+` or `-`** — resolves relative to the left operand: `a + b%` → `a + (a * b / 100)`, e.g. `200+10%` → `220`, `200-10%` → `180`
- **After `*` or `/`** — used directly as a fraction: `a * b%` → `a * (b / 100)`, e.g. `200*10%` → `20`, `200/10%` → `2000`
- **Inside parentheses** — resolves using the operator immediately enclosing it before the rest of the expression is evaluated: `(200+10%)*2` → `220*2` → `440`
- **Chained** — each `%` applies cumulatively to the previous result: `50%%` → `0.5%` → `0.005`
- **Malformed input** — a `%` with no preceding number (e.g. `%200`, `5+%3`) returns a parsing error instead of silently coercing to `0`

**Examples combining several operators:**

```
(2*3)^3+sqrt(81)   → 6^3 + 9        → 225
(10-4)^2/(3+3)     → 36 / 6         → 6
(200+10%)*sqrt(4)  → 220 * 2        → 440
```

**Errors:** invalid syntax, division by zero (including `0^negative`), and `sqrt` of a negative number all return a JSON `{ "error": "..." }` response with a `4xx` status instead of crashing or returning `NaN`/`Infinity`.

## Design decisions and assumptions

- **The frontend has no arithmetic logic of its own** — it only builds an expression string from button presses and displays whatever the backend returns. This keeps calculation rules in one place (the Go evaluator) and makes the frontend easy to test independently with a mocked `fetch`.
- **`%` follows calculator conventions, not modulo**, since this is a calculator UI, not a programming expression evaluator — see [How operators work](#how-operators-work) for the full rule set.
- **Results are returned as strings**, formatted with the shortest decimal representation that round-trips exactly (e.g. `4` instead of `4.000000`), so the frontend can render them as-is without extra formatting logic.
- **No dependency on a math/expression-parsing library** — the evaluator is a small hand-written recursive-descent parser, which keeps the backend dependency-free and makes the operator precedence rules explicit and easy to test.
- **Frontend architecture** — kept to three pieces: `FndButton` (a reusable button taking `label`, `size`, `color`, hover state, and `onClick`), `FndDisplay` (renders the current value with font size scaled to its length, 32px–64px), and the `useCalculator` hook (builds the expression string from button input and calls the backend). Layout is a centered main container → display container → button grid (Tailwind CSS grid), responsive down to full-screen on mobile.

## Testing

- **Backend:** `evaluator_test.go` covers each operator individually, error/edge cases (division by zero, negative `sqrt`, malformed input), the full percent rule set, and complex expressions that combine parentheses, power, `sqrt`, and percent in one evaluation. Run with `go test ./... -cover`.
- **Frontend:** `App.test.tsx` drives the UI end-to-end (via React Testing Library) — building expressions from button presses, calling the backend, displaying results/errors, clearing, backspacing, and the same complex multi-operator expressions used on the backend. Run with `npm test`, or `npm run test:coverage` for a coverage report.

### Coverage reports

Generated HTML coverage reports for both layers are committed at [`unit-testing-coverage/`](unit-testing-coverage/) — open `unit-testing-coverage/frontend/index.html` or `unit-testing-coverage/backend/coverage.html` in a browser to view them without re-running the test suites. To regenerate them:

```bash
# backend
cd backend
go test ./... -coverprofile=coverage.out -covermode=atomic
go tool cover -html=coverage.out -o coverage.html

# frontend
cd frontend
npm run test:coverage   # writes to frontend/coverage/
```

## Prompts

This project was built with AI assistance. The prompts used throughout are recorded in [`prompts.txt`](prompts.txt).

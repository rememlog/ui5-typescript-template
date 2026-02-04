# Test Coverage Analysis

## Current State: 0% Coverage

This project has **zero test infrastructure**:

- No test files exist anywhere in the project
- No test framework is installed (no Jest, Mocha, Karma, QUnit, etc.)
- No test scripts in `package.json` (only a stub `echo "Error: no test specified"`)
- No code coverage tools (no Istanbul/nyc, no c8)
- No CI/CD pipeline to enforce testing

## Source Files Requiring Tests

| File | Lines | Testable Logic |
|------|-------|----------------|
| `portal/src/Component.ts` | 17 | Component initialization, router setup |
| `portal/src/controller/App.controller.ts` | 11 | `onInit()` lifecycle |
| `portal/src/controller/Main.controller.ts` | 24 | `onInit()` lifecycle, `ITranslationToken` interface |
| `portal/src/view/App.view.xml` | 10 | View structure, controller binding |
| `portal/src/view/Main.view.xml` | 7 | View structure, text rendering |
| `portal/src/manifest.json` | 76 | Routing config, dependency declarations |

## Proposed Testing Improvements

### 1. Unit Tests (Highest Priority)

- **Component.ts** — Test that `init()` calls `super.init()` and initializes the router.
- **Main.controller.ts** — Test the `onInit()` method. The `ITranslationToken` interface suggests OAuth/token handling will be added here.
- **App.controller.ts** — Test the `onInit()` lifecycle hook.

Recommended framework: QUnit (standard for UI5) or Jest with `ts-jest`.

### 2. Integration / OPA5 Tests (Medium Priority)

- **Navigation/Routing** — Verify the `"main"` route resolves to the Main target view.
- **View rendering** — Confirm App.view.xml renders the App shell and Main.view.xml renders "hello World11".
- **Component startup** — Test the full component lifecycle from bootstrap to rendered view.

Recommended framework: OPA5 (ships with SAPUI5).

### 3. Configuration & Build Validation (Medium Priority)

- **manifest.json validation** — Verify required fields are present and correct.
- **TypeScript compilation** — Integrate `ts-typeCheck` into the test pipeline.
- **Babel transpilation** — Verify compiled webapp/ output matches expected module format.

### 4. Static Analysis Gaps (Quick Wins)

- **ESLint config typo** — Parser is set to `@typescript-esling/parser` (missing 't' in 'eslint'). Linting may not work at all.
- **Unused variables** in Main.controller.ts — `test` and `a` are assigned but never used.

### 5. CI/CD Pipeline (Required Foundation)

Add a CI pipeline that runs:

1. `npm run ts-typeCheck` — type validation
2. `npm run lint` — static analysis (after fixing ESLint config)
3. `npm test` — unit + integration tests
4. Coverage reporting with minimum threshold (e.g., 80%)

## Priority Summary

| Priority | Area | Effort | Impact |
|----------|------|--------|--------|
| 1 | Set up test framework (QUnit/Jest) + npm scripts | Low | Foundational |
| 2 | Unit tests for Component + Controllers | Low | High |
| 3 | Fix ESLint config typo + add lint to CI | Trivial | Medium |
| 4 | OPA5 integration tests for routing + views | Medium | High |
| 5 | CI/CD pipeline (GitHub Actions) | Low | High |
| 6 | manifest.json validation tests | Low | Medium |

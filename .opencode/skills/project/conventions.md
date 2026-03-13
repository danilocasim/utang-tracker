# Conventions — utang-tracker

## Stack

| Layer    | Tech                                          |
| -------- | --------------------------------------------- |
| Runtime  | React Native (Expo managed / dev client)      |
| Language | TypeScript (strict mode)                      |
| Routing  | Expo Router (file-based)                      |
| Testing  | Jest + React Native Testing Library / Maestro |
| CI       | _Not configured yet_                          |

> Stack detected: **none** (repo is empty, no commits).
> Everything below is **Proposed** based on the chosen stack (React Native + Expo + TypeScript).

## Repo Structure

```text
app/                    # Expo Router file-based routes
  (auth)/               # Auth route group (login, register)
  (app)/                # Authenticated route group
    _layout.tsx         # Stack/Tab layout for authenticated screens
src/
  features/             # Feature modules (auth/, debts/, contacts/, etc.)
    <feature>/
      screens/          # Screen components (thin, delegate to hooks)
      components/       # Feature-scoped UI
      hooks/            # Feature hooks and logic
      api/              # API/data layer for the feature
  ui/                   # Shared UI primitives (Button, Text, Card, etc.)
  lib/                  # Platform adapters (http, storage, permissions)
  types/                # Shared TypeScript types
assets/                 # Images, fonts, splash
__tests__/              # Test files (mirrors src/ structure)
```

Ownership rules:

- Each feature owns its screens, components, hooks, and API layer.
- Shared UI primitives live in `src/ui/` — never tied to one feature.
- Platform-specific files use `.ios.tsx` / `.android.tsx` suffixes.
- Business logic lives in hooks/services, not in screen components.

## Commands (Copy/Paste)

> All commands below are **Proposed** — the repo has no `package.json` yet.
> Update this section once the project is initialized.

```bash
# Install dependencies (Proposed)
npx create-expo-app@latest . --template blank-typescript

# Start dev server (Proposed)
npx expo start

# Run on iOS simulator (Proposed)
npx expo run:ios

# Run on Android emulator (Proposed)
npx expo run:android

# Run tests (Proposed)
npx jest

# Run tests in watch mode (Proposed)
npx jest --watch

# Type-check (Proposed)
npx tsc --noEmit

# Lint (Proposed)
npx eslint .

# EAS build (Proposed)
eas build --platform all --profile preview
```

## Boundaries and Ownership

| Directory         | Owns                                       | Does NOT own                  |
| ----------------- | ------------------------------------------ | ----------------------------- |
| `app/`            | Route definitions, layouts, navigation     | Business logic, data fetching |
| `src/features/*/` | Feature screens, hooks, API, components    | Shared UI, platform adapters  |
| `src/ui/`         | Reusable UI primitives                     | Business logic, API calls     |
| `src/lib/`        | HTTP client, storage, permissions adapters | Feature logic, UI             |
| `src/types/`      | Shared type definitions                    | Runtime code                  |
| `assets/`         | Static assets (images, fonts)              | Code                          |

## Testing Strategy (TDD-First)

**Every behavior change starts with a failing test.** Follow Red → Green → Refactor.

| Layer     | Tool                                | Scope                                     |
| --------- | ----------------------------------- | ----------------------------------------- |
| Unit      | Jest                                | Pure functions, hooks, services           |
| Component | Jest + React Native Testing Library | Render + interactions                     |
| E2E       | Maestro (or Detox)                  | Critical journeys only (login, core flow) |

Rules:

- **Write the failing test first** (RED), then implement (GREEN), then refactor.
- Test behavior, not implementation details.
- Mock boundaries (network, storage), not internals.
- No snapshot tests for interactive UI.
- Keep E2E scope minimal and deterministic for CI.
- Use `jest.useFakeTimers()` for all date/time-dependent tests.
- Coverage floor: ≥ 80% statements, ≥ 75% branches.

Test file placement:

```
src/lib/format.ts           → src/lib/__tests__/format.test.ts
src/features/*/hooks/foo.ts → src/features/*/hooks/__tests__/foo.test.ts
src/features/*/components/Bar.tsx → src/features/*/components/__tests__/Bar.test.tsx
```

## Docs and Public APIs

- Use TSDoc (`/** ... */`) for all public exports.
- Document **why**, not just what.
- Update this conventions file when adding new top-level directories or changing the stack.

## Security Notes

- Never commit secrets or API keys. Use Expo's `app.config.ts` + environment variables.
- Validate all route params at the boundary (see Expo Router conventions).
- Store sensitive data with `expo-secure-store`, not `AsyncStorage`.
- Pin dependency versions in `package.json`.

## Load Order

When making changes to this repo, load skills in this order:

1. `.opencode/skills/project/SKILL.md` (this skill — always first)
2. `expo` (Expo Router, config, builds)
3. `react-native` (RN core UI, performance, platform differences)
4. `typescript` (strict typing conventions)
5. Then add task-specific skills as needed:
   - Behavior changes: `testing`
   - API work: `api`
   - Auth: `auth`
   - Database/storage: `database`
   - CI/CD: `devops`
   - Public API changes: `documentation`

## Before You Commit (Checklist)

- [ ] `npx tsc --noEmit` passes (no type errors)
- [ ] `npx jest` passes (all tests green)
- [ ] `npx jest --coverage` meets thresholds (≥ 80% statements, ≥ 75% branches)
- [ ] `npx eslint .` passes (no lint errors)
- [ ] No secrets or API keys in committed files
- [ ] New behavior has tests written **before** the implementation (TDD)
- [ ] TSDoc added for new public exports
- [ ] This conventions file updated if structure changed

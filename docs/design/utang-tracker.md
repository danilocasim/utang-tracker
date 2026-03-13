# Utang Tracker — System Design

> Status: Draft
> Author: Architect Agent
> Date: 2026-03-13

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Data Model](#data-model)
4. [User Experience](#user-experience)
5. [User Interface](#user-interface)
6. [Implementation Plan](#implementation-plan)
7. [Open Questions](#open-questions)

---

## Overview

### Problem Statement

When you buy items on credit ("utang") at a sari-sari store or similar shop, the store owner keeps their own notebook. You have no independent record. This creates problems:

- Items appear on your tab that you didn't buy
- You forget what you actually purchased
- You can't dispute charges because you have no proof
- Multiple family members utang at the same store, and nobody tracks the total

### What This App Is

A **personal/family receipt book** for store credit. Your household maintains its own record of every utang item, independent of the store owner's notebook. Multiple family members can add items to the same store tab.

### What This App Is NOT

- Not a shared ledger between you and the store owner
- Not a POS system or inventory system
- Not a lending/borrowing app between people
- Not a budgeting or expense tracker (it only tracks utang, not cash purchases)

### Goals

- **G1**: Any family member can log an utang item in under 10 seconds
- **G2**: Family sees a shared, real-time view of all utang per store
- **G3**: Track payments so the running balance is always visible
- **G4**: Work offline (utang happens in stores with poor signal)
- **G5**: Simple enough that a lola or tita can use it

### Success Metrics

- Time to log an item: < 10 seconds
- Family members can join a household in < 1 minute
- App loads in < 2 seconds on mid-range Android phones

---

## Architecture

### System Overview

```
┌──────────────────────────────────────────────────┐
│                   Mobile App                      │
│              (React Native + Expo)                 │
│                                                    │
│  ┌────────────┐  ┌────────────┐  ┌─────────────┐ │
│  │  Features   │  │    UI      │  │    Lib      │ │
│  │ ┌────────┐  │  │  Button    │  │  Storage    │ │
│  │ │ Stores │  │  │  Card      │  │  Auth       │ │
│  │ │ Items  │  │  │  Input     │  │  Sync       │ │
│  │ │ Family │  │  │  Modal     │  │             │ │
│  │ └────────┘  │  └────────────┘  └─────────────┘ │
│  └────────────┘                                    │
└────────────────────┬───────────────────────────────┘
                     │
                     │ HTTPS
                     ▼
          ┌─────────────────────┐
          │    Supabase (BaaS)  │
          │                     │
          │  ┌───────────────┐  │
          │  │  Auth          │  │
          │  │  (email/phone) │  │
          │  ├───────────────┤  │
          │  │  PostgreSQL    │  │
          │  │  (data store)  │  │
          │  ├───────────────┤  │
          │  │  Realtime      │  │
          │  │  (live sync)   │  │
          │  ├───────────────┤  │
          │  │  Row Level     │  │
          │  │  Security (RLS)│  │
          │  └───────────────┘  │
          └─────────────────────┘
```

### Why Supabase

- **Auth built-in** — email/phone signup, no custom auth server
- **Realtime subscriptions** — when Mama adds an item, you see it instantly
- **Row Level Security** — family members can only see their household's data
- **PostgreSQL** — proper relational DB for the data model
- **Free tier** — generous enough for a family app
- **Offline queue** — we handle this client-side, sync when online

### Key Architecture Decisions

| Decision         | Choice                                   | Why                                                 |
| ---------------- | ---------------------------------------- | --------------------------------------------------- |
| Backend          | Supabase (BaaS)                          | No custom server needed. Auth, DB, realtime in one. |
| Auth method      | Phone number (primary), email (fallback) | Filipino users are phone-first.                     |
| Offline support  | Client-side queue + sync                 | Sari-sari stores often have poor signal.            |
| State management | React Context + local-first storage      | Simple app, no need for Redux/Zustand.              |
| Data sync        | Supabase Realtime subscriptions          | Family sees updates instantly.                      |

---

## Data Model

### Entity Relationship Diagram

```
┌──────────────┐       ┌──────────────────┐
│   profiles   │       │   households     │
│──────────────│       │──────────────────│
│ id (PK)      │──┐    │ id (PK)          │
│ display_name │  │    │ name             │
│ phone        │  │    │ invite_code      │
│ created_at   │  │    │ created_by (FK)  │
│              │  │    │ created_at       │
└──────────────┘  │    └──────────────────┘
                  │              │
                  │    ┌────────────────────┐
                  │    │ household_members  │
                  └───>│────────────────────│
                       │ id (PK)            │
                       │ household_id (FK)  │
                       │ profile_id (FK)    │
                       │ role               │
                       │ joined_at          │
                       └────────────────────┘
                                │
                       ┌────────────────────┐
                       │   stores           │
                       │────────────────────│
                       │ id (PK)            │
                       │ household_id (FK)  │
                       │ name               │
                       │ created_by (FK)    │
                       │ created_at         │
                       └────────────────────┘
                                │
                       ┌────────────────────┐
                       │   ledger_entries   │
                       │────────────────────│
                       │ id (PK)            │
                       │ store_id (FK)      │
                       │ type               │ ← "item" or "payment"
                       │ description        │
                       │ amount             │ ← positive = utang, negative = payment
                       │ added_by (FK)      │
                       │ created_at         │
                       └────────────────────┘
```

### Entity Details

```
Entity: profiles
Purpose: User identity. Auto-created on signup via Supabase Auth.

Attributes:
- id: UUID (PK) — matches Supabase auth.users.id
- display_name: string (required) — shown in the app ("Mama", "Kuya Dan")
- phone: string (nullable, unique) — phone number if used for auth
- avatar_emoji: string (nullable) — simple emoji avatar ("👩", "👨")
- created_at: timestamp

Indexes:
- phone (unique, for lookup)
```

```
Entity: households
Purpose: A family group. All members share the same store tabs.

Attributes:
- id: UUID (PK)
- name: string (required) — e.g., "Casim Family"
- invite_code: string (unique, 6 chars) — for joining, e.g., "ABC123"
- created_by: UUID (FK → profiles.id)
- created_at: timestamp

Indexes:
- invite_code (unique, for join lookup)

Constraints:
- invite_code: uppercase alphanumeric, 6 characters
```

```
Entity: household_members
Purpose: Join table linking profiles to households with a role.

Attributes:
- id: UUID (PK)
- household_id: UUID (FK → households.id)
- profile_id: UUID (FK → profiles.id)
- role: enum ("admin", "member") — admin can delete entries, manage members
- joined_at: timestamp

Indexes:
- (household_id, profile_id) — unique, prevents duplicate membership

Constraints:
- unique(household_id, profile_id)
```

```
Entity: stores
Purpose: A store/shop where the family has a credit tab.

Attributes:
- id: UUID (PK)
- household_id: UUID (FK → households.id)
- name: string (required) — e.g., "Aling Nena"
- notes: string (nullable) — e.g., "Store near the barangay hall"
- is_archived: boolean (default false) — soft delete
- created_by: UUID (FK → profiles.id)
- created_at: timestamp

Indexes:
- household_id (list stores for a household)
- (household_id, is_archived) (filtered list)
```

```
Entity: ledger_entries
Purpose: A single line item — either an utang item or a payment.

Attributes:
- id: UUID (PK)
- store_id: UUID (FK → stores.id)
- type: enum ("item", "payment")
- description: string (required) — e.g., "1 kg Rice" or "Paid cash"
- amount: integer (required, in centavos) — always positive
- added_by: UUID (FK → profiles.id)
- created_at: timestamp

Indexes:
- store_id (list entries for a store)
- (store_id, created_at DESC) (chronological listing)
- (store_id, type) (filter items vs payments)

Notes:
- Amount is stored in centavos (₱55.50 → 5550) to avoid floating point issues
- The "balance" is computed: SUM(items) - SUM(payments). Never stored.
- Entries are append-only. No edits. If wrong, add a correction entry.
```

### Row Level Security (RLS) Policy

All data access is scoped to household membership:

```
Policy: "Users can only access data belonging to their household"

- profiles: users can read/update their own profile only
- households: users can read households they are a member of
- household_members: users can read members of their own households
- stores: users can CRUD stores in their own households
- ledger_entries: users can CRUD entries in stores belonging to their households
```

---

## User Experience

### Screen Map

```
app/
  (auth)/
    welcome.tsx          ← Landing screen (sign up / sign in)
    login.tsx            ← Phone or email login
    register.tsx         ← Create account (name + phone/email)
  (app)/
    _layout.tsx          ← Tab navigator
    (tabs)/
      index.tsx          ← Home: list of stores + balances
      activity.tsx       ← Recent activity across all stores
      settings.tsx       ← Profile, household, members
    store/
      [id].tsx           ← Store detail: ledger + balance
      [id]/add-item.tsx  ← Add utang item (modal)
      [id]/add-payment.tsx ← Log payment (modal)
    household/
      create.tsx         ← Create new household
      join.tsx           ← Join with invite code
      members.tsx        ← View/manage members
```

### Flow 1: First-Time Setup

```
Flow: First-Time Setup
Trigger: User opens app for the first time
Actor: Any family member

Steps:
1. Welcome screen → two options: "Sign Up" / "I Have an Account"
2. Sign Up → enter display name + phone number (or email)
3. Verify phone (OTP) or email (magic link)
4. After auth → "Create a Household" or "Join a Household"
   a. Create: enter household name (e.g., "Casim Family") → generates invite code
   b. Join: enter 6-digit invite code from family member → joins existing household
5. → Redirect to Home (empty state: "Add your first store")

Edge Cases:
- Phone number already registered: show "This number already has an account. Sign in instead."
- Invalid invite code: show inline error "Code not found. Check with your family."
- Network error during signup: queue locally, retry when online
```

### Flow 2: Add a Store

```
Flow: Add a Store
Trigger: User taps "+" on Home screen
Actor: Any household member

Steps:
1. Tap "+" button or "Add Store" on empty state
2. Modal/sheet opens → enter store name (e.g., "Aling Nena")
3. Optional: add notes (e.g., "Near the church")
4. Tap "Save"
5. → Store appears in the list with ₱0 balance

Validation:
- Store name required, 1-50 characters
- Duplicate name in same household: allowed (different branches)
```

### Flow 3: Add an Utang Item (Core Flow)

```
Flow: Add Utang Item
Trigger: User taps "Add Item" on a store's ledger screen
Actor: Any household member
Precondition: User is in a household, store exists

Steps:
1. On Store Detail screen, tap "+" or "Add Utang" button
2. Bottom sheet opens with:
   - Item description (text input, e.g., "1 kg Rice")
   - Amount in pesos (numeric input with ₱ prefix)
3. Tap "Add"
4. → Entry appears at top of ledger
   → Store balance updates
   → Shows who added it and when

Speed target: < 10 seconds from tap to saved

Validation:
- Description required, 1-100 characters
- Amount required, must be > 0
- Amount max: ₱99,999.99

Edge Cases:
- Offline: save locally, show "pending sync" badge, sync when online
- Rapid entry: allow adding multiple items quickly without closing the sheet
```

### Flow 4: Log a Payment

```
Flow: Log a Payment
Trigger: User taps "Add Payment" on store detail screen
Actor: Any household member

Steps:
1. Tap "Add Payment" button
2. Bottom sheet opens with:
   - Amount in pesos (numeric input with ₱ prefix)
   - Optional note (e.g., "Paid cash to Aling Nena")
3. Tap "Record Payment"
4. → Payment entry appears in ledger (visually distinct from items)
   → Balance decreases

Validation:
- Amount required, must be > 0
- Warning (not blocking) if payment exceeds current balance
```

### Flow 5: View Store Ledger

```
Flow: View Store Ledger
Trigger: User taps a store from Home screen
Actor: Any household member

Display:
- Store name at top
- Current balance (large, prominent)
- Ledger list (newest first):
  - Each entry shows: description, amount, who added it, when
  - Items styled differently from payments (e.g., red vs green)
- "Add Utang" and "Add Payment" buttons at bottom

States:
- Empty: "No entries yet. Add your first utang item."
- Loaded: chronological list with balance
- Fully paid: balance shows ₱0 with a celebratory indicator
- Overpaid: balance shows negative with note "You overpaid by ₱X"
```

### Flow 6: Invite Family Member

```
Flow: Invite Family Member
Trigger: User goes to Settings → Household → Invite
Actor: Household admin or member

Steps:
1. Go to Settings → Household
2. See invite code displayed prominently (e.g., "ABC123")
3. Tap "Share" → opens native share sheet with message:
   "Join our family on Utang Tracker! Use code: ABC123"
4. Family member opens app → Join Household → enters code → done

The invite code is permanent per household (doesn't expire).
Admins can regenerate it if needed.
```

### State Definitions

```
State: Home Screen States

| State    | Trigger              | Display                              | Actions          |
|----------|----------------------|--------------------------------------|------------------|
| No house | User has no household| "Create or join a household" CTA     | Create / Join    |
| Empty    | Household, no stores | "Add your first store" illustration  | Add Store        |
| Loaded   | Has stores           | Store cards with names + balances    | Tap store, Add   |
| Offline  | No network           | Cached data + "Offline" badge        | All (queued)     |
```

```
State: Store Detail States

| State     | Trigger             | Display                              | Actions              |
|-----------|---------------------|--------------------------------------|-----------------------|
| Empty     | No entries          | Empty illustration + CTA             | Add Item             |
| Has items | Entries exist       | Ledger list + balance                | Add Item/Payment     |
| Paid off  | Balance = 0         | ₱0 balance + checkmark               | Add Item/Payment     |
| Offline   | No network          | Cached data + pending indicator      | Add (queued)         |
```

---

## User Interface

### Design Tokens

```
Colors:
  Primary: #2563EB (blue) — trust, reliability
  Danger/Utang: #EF4444 (red) — debt, amount owed
  Success/Payment: #22C55E (green) — payments, paid off
  Background: #F8FAFC (light gray)
  Surface: #FFFFFF (white cards)
  Text Primary: #0F172A (near-black)
  Text Secondary: #64748B (gray)
  Text Muted: #94A3B8 (light gray)

Typography:
  Heading: 24px, bold (Inter or system default)
  Subheading: 18px, semibold
  Body: 16px, regular
  Caption: 13px, regular
  Balance: 32px, bold (large number display)

Spacing: 4, 8, 12, 16, 20, 24, 32 (px)
Radius: 8 (cards), 12 (buttons), 16 (bottom sheets), 9999 (pills)
```

### Component: HomeScreen (Store List)

```
Component: HomeScreen
Purpose: Shows all stores with their current balances
Location: app/(app)/(tabs)/index.tsx

Layout:
  ┌──────────────────────────────┐
  │  Utang Tracker        [👤]  │ ← Header with profile avatar
  ├──────────────────────────────┤
  │                              │
  │  Total Utang: ₱1,250.00     │ ← Sum of all store balances
  │                              │
  │  ┌──────────────────────┐    │
  │  │ 🏪 Aling Nena        │    │
  │  │    ₱520.00           │    │ ← Store card
  │  │    3 items · Last: today │ │
  │  └──────────────────────┘    │
  │                              │
  │  ┌──────────────────────┐    │
  │  │ 🏪 Kuya Boy          │    │
  │  │    ₱730.00           │    │ ← Store card
  │  │    5 items · Last: Jun 10│ │
  │  └──────────────────────┘    │
  │                              │
  │              [+ Add Store]   │ ← FAB or button
  └──────────────────────────────┘

States:
  - No household: full-screen CTA to create/join
  - Empty: illustration + "Add your first store"
  - Loaded: store cards sorted by most recent activity
  - Offline: shows cached data + subtle "Offline" chip at top
```

### Component: StoreDetailScreen (Ledger)

```
Component: StoreDetailScreen
Purpose: Shows the ledger for one store — all items and payments
Location: app/(app)/store/[id].tsx

Layout:
  ┌──────────────────────────────┐
  │  ← Aling Nena         [⋮]  │ ← Back + store name + menu
  ├──────────────────────────────┤
  │                              │
  │       Balance                │
  │      ₱520.00                 │ ← Large, prominent, red if > 0
  │                              │
  ├──────────────────────────────┤
  │  Today                       │ ← Date grouping
  │  ┌──────────────────────┐    │
  │  │ 🔴 1 kg Rice   ₱55.00│    │ ← Utang item (red dot)
  │  │    Mama · 2:30 PM     │    │
  │  └──────────────────────┘    │
  │  ┌──────────────────────┐    │
  │  │ 🔴 Coke 1.5L   ₱65.00│   │
  │  │    You · 11:00 AM     │    │
  │  └──────────────────────┘    │
  │                              │
  │  Yesterday                   │
  │  ┌──────────────────────┐    │
  │  │ 🟢 Payment   -₱100.00│    │ ← Payment (green dot)
  │  │    Papa · 5:00 PM     │    │
  │  └──────────────────────┘    │
  │                              │
  ├──────────────────────────────┤
  │  [+ Add Utang]  [+ Payment] │ ← Bottom action bar (sticky)
  └──────────────────────────────┘

Responsive:
  - This is mobile-only. Full-width layout.
  - Bottom action bar is fixed/sticky above safe area.
```

### Component: AddItemSheet

```
Component: AddItemSheet
Purpose: Quick-entry bottom sheet for adding an utang item
Location: app/(app)/store/[id]/add-item.tsx (presented as modal)

Layout:
  ┌──────────────────────────────┐
  │  ─── (drag handle)          │
  │                              │
  │  Add Utang Item              │ ← Sheet title
  │                              │
  │  What did you get?           │
  │  ┌──────────────────────┐    │
  │  │ e.g., 1 kg Rice      │    │ ← Text input, auto-focused
  │  └──────────────────────┘    │
  │                              │
  │  How much?                   │
  │  ┌──────────────────────┐    │
  │  │ ₱  0.00              │    │ ← Numeric input with peso prefix
  │  └──────────────────────┘    │
  │                              │
  │  ┌──────────────────────┐    │
  │  │      Add Item         │    │ ← Primary button, full-width
  │  └──────────────────────┘    │
  │                              │
  └──────────────────────────────┘

Behavior:
  - Opens as bottom sheet (not full screen) for speed
  - Description input auto-focused, keyboard opens immediately
  - After "Add Item": sheet stays open, fields clear, for rapid entry
  - Swipe down or tap outside to dismiss
  - "Add Item" button disabled until both fields valid

States:
  - Default: empty fields, button disabled
  - Valid: both fields filled, button enabled (blue)
  - Submitting: button shows spinner, fields disabled
  - Offline: same flow, but entry shows "pending" badge in ledger
```

### Component: AddPaymentSheet

```
Component: AddPaymentSheet
Purpose: Log a payment made to the store
Location: app/(app)/store/[id]/add-payment.tsx (presented as modal)

Layout:
  Same structure as AddItemSheet but:
  - Title: "Record Payment"
  - Single input: amount (₱)
  - Optional note field
  - Button: "Record Payment" (green instead of blue)
  - If amount > balance, show warning: "This is more than your current balance"
```

### Component: HouseholdSetup

```
Component: HouseholdSetup
Purpose: Create or join a household (shown after first login)
Location: app/(app)/household/create.tsx and join.tsx

Create Layout:
  ┌──────────────────────────────┐
  │                              │
  │  👨‍👩‍👧‍👦                        │ ← Illustration
  │                              │
  │  Name your household         │
  │  ┌──────────────────────┐    │
  │  │ e.g., Casim Family   │    │
  │  └──────────────────────┘    │
  │                              │
  │  [Create Household]          │
  │                              │
  │  ── or ──                    │
  │                              │
  │  Have a code? [Join instead] │
  └──────────────────────────────┘

Join Layout:
  ┌──────────────────────────────┐
  │                              │
  │  Enter invite code           │
  │                              │
  │  ┌──┬──┬──┬──┬──┬──┐        │
  │  │ A│ B│ C│ 1│ 2│ 3│        │ ← 6-character code input
  │  └──┴──┴──┴──┴──┴──┘        │
  │                              │
  │  [Join Household]            │
  └──────────────────────────────┘
```

### Tab Navigation

```
Bottom Tabs:
  ┌────────┬────────────┬──────────┐
  │  🏠    │    📋      │    ⚙️    │
  │ Home   │  Activity  │ Settings │
  └────────┴────────────┴──────────┘

  Home: Store list + balances (primary screen)
  Activity: Recent entries across all stores (chronological feed)
  Settings: Profile, household management, invite members
```

---

## Testing Philosophy (TDD)

This project follows **Test-Driven Development** — every behavior change starts with a failing test.

### Red → Green → Refactor

Every implementation step follows this loop:

1. **Red**: Write the smallest failing test that describes the behavior.
2. **Green**: Write the minimum code to make it pass.
3. **Refactor**: Improve the code/tests while staying green.

### Test Levels

| Level       | Tool                      | Scope                                    | When to use                                      |
| ----------- | ------------------------- | ---------------------------------------- | ------------------------------------------------ |
| Unit        | Jest                      | Pure functions, hooks, services          | Default start. Logic, formatting, validation.    |
| Component   | Jest + RN Testing Library | Render + user interactions               | UI behavior: forms, sheets, cards, empty states. |
| Integration | Jest + Supabase mock      | Multi-module flows (auth, create, fetch) | Boundary correctness, data flow.                 |
| E2E         | Maestro                   | Critical user journeys                   | Happy path only. Minimal count in CI.            |

### What We Test (and Don't)

**DO test:**

- Behavior (outputs, UI changes, emitted events), not internals
- Edge cases: empty input, max length, zero amounts, negative values, offline state
- Error paths: invalid credentials, network failure, missing data

**DON'T test:**

- Implementation details (private methods, internal state shapes)
- Snapshot tests for interactive UI
- Third-party library internals (Supabase, Expo Router)

### Mocking Discipline

- Mock **boundaries** (network, storage, navigation), never internals
- Use a Supabase mock client for all data tests — never hit real Supabase in unit/component tests
- Control time with `jest.useFakeTimers()` for date-dependent logic
- Control network with a mock or spy on `supabase.from(...)`

### Test File Placement

Tests live beside the code they test using `__tests__/` directories:

```
src/lib/format.ts                      → src/lib/__tests__/format.test.ts
src/features/ledger/hooks/use-ledger.ts → src/features/ledger/hooks/__tests__/use-ledger.test.ts
src/features/stores/components/StoreCard.tsx → src/features/stores/components/__tests__/StoreCard.test.tsx
```

### Coverage Targets

| Metric     | Target |
| ---------- | ------ |
| Statements | ≥ 80%  |
| Branches   | ≥ 75%  |
| Functions  | ≥ 80%  |

These are floors, not ceilings. Critical paths (balance computation, offline queue) should approach 100%.

### Key Behaviors to Test First (by priority)

1. **Balance computation**: `SUM(items) - SUM(payments)` in centavos → formatted peso string
2. **Amount parsing**: peso input string → centavos integer (and back)
3. **Invite code generation**: 6-char uppercase alphanumeric, uniqueness
4. **Offline queue**: enqueue, persist, process on reconnect, dequeue on success
5. **Auth state routing**: signed out → auth screens, signed in + no household → household setup, signed in + household → home
6. **Add item validation**: description required (1-100 chars), amount > 0, amount ≤ ₱99,999.99
7. **Date grouping**: entries grouped by "Today", "Yesterday", formatted date
8. **Store card display**: name, formatted balance, item count, last activity
9. **Ledger entry display**: item vs payment styling, who added, when
10. **Overpayment warning**: shown when payment amount > current balance

---

## Implementation Plan

> See [docs/plans/implementation-plan.md](../plans/implementation-plan.md) for the full step-by-step TDD implementation plan. Every step follows Red → Green → Refactor.

### Phase 1: Project Setup (estimated: 1 session)

- [ ] Initialize Expo project with TypeScript
- [ ] Set up directory structure per conventions
- [ ] Install core dependencies (expo-router, supabase-js)
- [ ] Configure Jest + React Native Testing Library
- [ ] Configure Supabase project (auth, database)
- [ ] Set up navigation skeleton (auth group + app group + tabs)
- [ ] Verify: app runs, tabs navigate, tests run green

### Phase 2: Auth + Household (estimated: 1-2 sessions)

- [ ] **RED**: Write tests for auth state hook (loading → signed_out → signed_in)
- [ ] **GREEN**: Implement auth with Supabase
- [ ] **RED**: Write tests for household create/join (invite code, role assignment)
- [ ] **GREEN**: Implement household flows
- [ ] RLS policies for profiles and households
- [ ] **REFACTOR**: Extract shared auth/household patterns

### Phase 3: Stores + Ledger — Core Feature (estimated: 2 sessions)

- [ ] **RED**: Write tests for `formatPeso()`, `parsePesoInput()`, balance computation
- [ ] **GREEN**: Implement pure utility functions
- [ ] **RED**: Write tests for AddItemSheet (validation, submit, rapid entry)
- [ ] **GREEN**: Implement store creation + add item flows
- [ ] **RED**: Write tests for AddPaymentSheet (validation, overpayment warning)
- [ ] **GREEN**: Implement payment flow + balance updates
- [ ] RLS policies for stores and ledger entries
- [ ] **REFACTOR**: Extract shared form patterns

### Phase 4: Activity Feed + Polish (estimated: 1 session)

- [ ] **RED**: Write tests for `groupByDate()`, `formatRelativeDate()`
- [ ] **GREEN**: Implement date grouping + activity feed
- [ ] **RED**: Write tests for EmptyState, LoadingSkeleton, ErrorState components
- [ ] **GREEN**: Implement UI states for all screens

### Phase 5: Offline Support (estimated: 1 session)

- [ ] **RED**: Write tests for offline queue (enqueue, persist, process, dequeue)
- [ ] **GREEN**: Implement offline queue with AsyncStorage
- [ ] **RED**: Write tests for sync behavior (reconnect → process → clear pending)
- [ ] **GREEN**: Implement sync + pending badge UI

### Phase 6: Settings + Household Management (estimated: 1 session)

- [ ] **RED**: Write tests for profile update, member list, archive store
- [ ] **GREEN**: Implement settings, members, archive flows
- [ ] **REFACTOR**: Final cleanup pass

---

## Risks & Mitigations

| Risk                                | Impact | Likelihood | Mitigation                                         |
| ----------------------------------- | ------ | ---------- | -------------------------------------------------- |
| Poor network at stores              | High   | High       | Offline-first architecture (Phase 5)               |
| Family members adding wrong amounts | Medium | Medium     | Append-only ledger — anyone can see who added what |
| Supabase free tier limits           | Low    | Low        | Generous for a family app; upgrade path exists     |
| Phone number auth UX friction       | Medium | Medium     | Offer email as fallback; keep OTP flow simple      |

---

## Alternatives Considered

### Data Storage

**Option A: Local-only (SQLite/AsyncStorage)**

- Pros: No server, no cost, instant, always offline
- Cons: No family sharing, data stuck on one device

**Option B: Supabase (Recommended)**

- Pros: Family sharing, realtime sync, auth built-in, free tier
- Cons: Requires internet for sync, small vendor dependency

**Option C: Firebase**

- Pros: Similar to Supabase, good offline support
- Cons: NoSQL makes relational queries harder, vendor lock-in stronger

### Ledger Design

**Option A: Mutable entries (edit/delete allowed)**

- Pros: Users can fix mistakes directly
- Cons: Defeats the purpose — someone could alter the record

**Option B: Append-only ledger (Recommended)**

- Pros: Tamper-evident — every entry has a creator and timestamp. Mistakes fixed by adding correction entries.
- Cons: Slightly more entries in the list

---

## Open Questions

- [ ] Should we support multiple households per user? (e.g., user is in both "Casim Family" and "Office Pantry") — **Recommend: yes, design supports it, but v1 UI assumes one household.**
- [ ] Should there be a "correction" entry type for mistakes? Or just add a negative item? — **Recommend: v1 uses negative item with note, add correction type later if needed.**
- [ ] Do we need entry deletion at all? If so, only by the person who added it, or by admins too? — **Recommend: admins can delete, but entry is soft-deleted (hidden, not removed).**
- [ ] Currency: PHP only, or support other currencies? — **Recommend: PHP only for v1. Hard-coded ₱ symbol.**

---

## Appendix

### Glossary

- **Utang**: Filipino term for buying on credit / debt at a store
- **Sari-sari store**: Small neighborhood convenience store, common in the Philippines
- **Household**: A family group that shares store tabs
- **Ledger**: The list of all utang items and payments for one store
- **Balance**: Computed value = total items - total payments
- **Invite code**: 6-character code to join a household

### Tech References

- Expo Router: https://docs.expo.dev/router/introduction/
- Supabase JS Client: https://supabase.com/docs/reference/javascript/
- Supabase Auth (Phone): https://supabase.com/docs/guides/auth/phone-login
- Supabase Realtime: https://supabase.com/docs/guides/realtime
- Supabase RLS: https://supabase.com/docs/guides/auth/row-level-security

# Utang Tracker — Implementation Plan (TDD)

> Source: [Design Doc](../design/utang-tracker.md)
> Date: 2026-03-13
> Total phases: 6
> Estimated effort: 25 steps across 6 phases
> Methodology: **Test-Driven Development (Red → Green → Refactor)**

---

## 0. TDD Ground Rules

Every step that produces behavior follows this loop:

1. **RED** — Write the smallest failing test that describes the behavior.
2. **GREEN** — Write the minimum code to make the test pass.
3. **REFACTOR** — Improve code/tests while keeping the suite green.

Infrastructure-only steps (project init, dependency install, SQL migrations) don't need tests, but the **next** step after them always starts with RED.

### Test naming convention

```
describe("<module>", () => {
  it("should <expected behavior> when <condition>", () => { ... });
});
```

### Before moving to the next step

- All tests green: `npx jest`
- No type errors: `npx tsc --noEmit`
- No lint errors: `npx eslint .`

---

## 1. Goal

Build a React Native (Expo) mobile app that lets a Filipino household independently track their store credit (utang). Family members share a household, add stores, log utang items and payments, and see a running balance — all synced in realtime via Supabase.

## 2. Success Criteria

- Any family member can add an utang item in < 10 seconds
- Two family members on different phones see the same ledger in realtime
- App works offline (entries queue and sync when back online)
- Simple enough for a lola to use (minimal screens, big tap targets)
- Type-checks pass (`tsc --noEmit`), **all tests pass** (`jest`), lint passes (`eslint`)
- Test coverage ≥ 80% statements, ≥ 75% branches

## 3. Assumptions

- Supabase free tier is sufficient (household size < 10 users, < 1000 entries/month)
- PHP (₱) is the only currency for v1
- One household per user in v1 UI (data model supports multiple)
- Phone auth is primary; email is fallback
- Append-only ledger (no edit/delete in v1; corrections via negative entries)
- The developer has Node.js, Expo CLI, and a Supabase project ready

## 4. Current State

- **Repo**: Empty git repo. No commits, no source code, no `package.json`.
- **Files that exist**: `.opencode/skills/project/`, `docs/design/utang-tracker.md`
- **Supabase**: Not yet created (will be set up in Phase 1)

---

## 5. Step Plan

Each step is < 30 minutes. Steps within a phase are sequential. Phases are sequential.

---

### Phase 1: Project Scaffolding (5 steps, ~2 hours)

#### Step 1.1 — Initialize Expo project

**Estimate:** 15 min
**Dependencies:** None
**TDD:** Infrastructure — no tests yet (test runner not installed).

**Changes:**

- Run `npx create-expo-app@latest . --template blank-typescript`
- Verify the generated `package.json`, `tsconfig.json`, `app.json` exist

**Verification:**

- [ ] `npx expo start` launches without errors
- [ ] App renders default Expo welcome screen on simulator/device

---

#### Step 1.2 — Install core dependencies and configure TypeScript strict mode

**Estimate:** 15 min
**Dependencies:** Step 1.1
**TDD:** Infrastructure — installing deps.

**Changes:**

- Install: `expo-router`, `expo-linking`, `expo-constants`, `expo-status-bar`, `react-native-safe-area-context`, `react-native-screens`, `react-native-gesture-handler`, `react-native-reanimated`
- Install: `@supabase/supabase-js`, `react-native-url-polyfill`, `@react-native-async-storage/async-storage`
- Install dev: `@types/react`, `@types/react-native`
- Update `tsconfig.json` to strict mode:
  ```json
  {
    "compilerOptions": {
      "strict": true,
      "noUncheckedIndexedAccess": true,
      "noImplicitReturns": true
    }
  }
  ```
- Update `app.json` to use `expo-router` scheme

**Verification:**

- [ ] `npx tsc --noEmit` passes
- [ ] No dependency resolution errors

---

#### Step 1.3 — Set up Jest + React Native Testing Library

**Estimate:** 20 min
**Dependencies:** Step 1.2
**TDD:** Infrastructure — setting up the test runner so all future steps start with RED.

**Changes:**

- Install dev: `jest`, `@jest/types`, `jest-expo`, `@testing-library/react-native`, `@testing-library/jest-native`
- Create `jest.config.ts`:

  ```ts
  import type { Config } from "@jest/types";

  const config: Config.InitialOptions = {
    preset: "jest-expo",
    setupFilesAfterSetup: ["@testing-library/jest-native/extend-expect"],
    testMatch: ["**/__tests__/**/*.test.ts?(x)"],
    collectCoverageFrom: [
      "src/**/*.{ts,tsx}",
      "!src/types/**",
      "!**/__tests__/**",
    ],
    coverageThreshold: {
      global: {
        statements: 80,
        branches: 75,
        functions: 80,
        lines: 80,
      },
    },
  };

  export default config;
  ```

- Create a smoke test to prove the runner works:
  - `src/lib/__tests__/smoke.test.ts`:
    ```ts
    describe("test runner", () => {
      it("should run tests", () => {
        expect(1 + 1).toBe(2);
      });
    });
    ```
- Add `"test": "jest"` and `"test:watch": "jest --watch"` to `package.json` scripts

**Verification:**

- [ ] `npx jest` runs and passes (1 test, 1 suite)
- [ ] Coverage report generates
- [ ] This is the test runner all future steps will use

---

#### Step 1.4 — Create directory structure and navigation skeleton

**Estimate:** 20 min
**Dependencies:** Step 1.3
**TDD:** Infrastructure — file creation. Tests come in Step 2.4 when behavior exists.

**Changes:**

- Create directory tree:
  ```
  app/
    _layout.tsx          # Root layout (auth check)
    (auth)/
      _layout.tsx        # Auth stack
      welcome.tsx        # Placeholder
    (app)/
      _layout.tsx        # Tab layout
      (tabs)/
        _layout.tsx      # Tab navigator config
        index.tsx        # Home placeholder
        activity.tsx     # Activity placeholder
        settings.tsx     # Settings placeholder
      store/
        [id].tsx         # Store detail placeholder
      household/
        create.tsx       # Create household placeholder
        join.tsx         # Join household placeholder
  src/
    features/
    ui/
    lib/
    types/
  assets/
  ```
- Root `_layout.tsx`: renders `<Slot />` from expo-router
- Auth `_layout.tsx`: renders `<Stack />`
- App `_layout.tsx`: renders `<Slot />`
- Tabs `_layout.tsx`: renders `<Tabs />` with Home, Activity, Settings
- All screen files: minimal placeholder (`<Text>Screen Name</Text>`)

**Verification:**

- [ ] App launches and shows tab bar with 3 tabs
- [ ] Tapping each tab shows the placeholder text
- [ ] No TypeScript errors (`npx tsc --noEmit`)
- [ ] `npx jest` still passes

---

#### Step 1.5 — Set up Supabase client and environment config

**Estimate:** 20 min
**Dependencies:** Step 1.4
**TDD:** Write test for Supabase client export, then implement.

**Changes:**

- Create Supabase project at supabase.com (manual step — note project URL and anon key)
- Create `app.config.ts` (replaces `app.json`) with env vars:
  ```ts
  export default {
    expo: {
      // ... existing config
      extra: {
        supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
        supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
      },
    },
  };
  ```
- Create `.env.local` (git-ignored) with Supabase URL and anon key
- Add `.env.local` to `.gitignore`

**RED — test first:**

- `src/lib/__tests__/supabase.test.ts`:
  ```ts
  describe("supabase client", () => {
    it("should export a supabase client instance", () => {
      // Verify the module exports a client with .from(), .auth, etc.
    });
  });
  ```

**GREEN — implement:**

- Create `src/lib/supabase.ts`: Initialize Supabase client with AsyncStorage for session persistence
- Create `src/types/database.ts`: placeholder for generated Supabase types

**REFACTOR:** Extract env config reading into a helper if needed.

**Verification:**

- [ ] `npx jest` passes (smoke + supabase client tests)
- [ ] `src/lib/supabase.ts` exports a working `supabase` client
- [ ] `.env.local` is in `.gitignore`
- [ ] App still launches with no errors

---

### Phase 2: Database Schema + Auth (5 steps, ~2.5 hours)

#### Step 2.1 — Create database tables in Supabase

**Estimate:** 25 min
**Dependencies:** Step 1.5
**TDD:** Infrastructure (SQL migration) — no app tests. Verified via Supabase dashboard.

**Changes:**

- Write SQL migration (can be run in Supabase SQL editor or via CLI):

  ```sql
  -- profiles (extends auth.users)
  create table profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    display_name text not null,
    phone text unique,
    avatar_emoji text default '😀',
    created_at timestamptz default now()
  );

  -- households
  create table households (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    invite_code text unique not null,
    created_by uuid references profiles(id) not null,
    created_at timestamptz default now()
  );

  -- household_members (join table)
  create table household_members (
    id uuid primary key default gen_random_uuid(),
    household_id uuid references households(id) on delete cascade not null,
    profile_id uuid references profiles(id) on delete cascade not null,
    role text not null default 'member' check (role in ('admin', 'member')),
    joined_at timestamptz default now(),
    unique(household_id, profile_id)
  );

  -- stores
  create table stores (
    id uuid primary key default gen_random_uuid(),
    household_id uuid references households(id) on delete cascade not null,
    name text not null,
    notes text,
    is_archived boolean default false,
    created_by uuid references profiles(id) not null,
    created_at timestamptz default now()
  );

  -- ledger_entries
  create table ledger_entries (
    id uuid primary key default gen_random_uuid(),
    store_id uuid references stores(id) on delete cascade not null,
    type text not null check (type in ('item', 'payment')),
    description text not null,
    amount integer not null check (amount > 0),
    added_by uuid references profiles(id) not null,
    created_at timestamptz default now()
  );
  ```

- Create indexes:
  ```sql
  create index idx_profiles_phone on profiles(phone);
  create index idx_households_invite_code on households(invite_code);
  create index idx_household_members_household on household_members(household_id);
  create index idx_household_members_profile on household_members(profile_id);
  create index idx_stores_household on stores(household_id);
  create index idx_ledger_store on ledger_entries(store_id);
  create index idx_ledger_store_created on ledger_entries(store_id, created_at desc);
  ```
- Create a trigger to auto-create a profile row when a user signs up:

  ```sql
  create or replace function handle_new_user()
  returns trigger as $$
  begin
    insert into profiles (id, display_name, phone)
    values (
      new.id,
      coalesce(new.raw_user_meta_data->>'display_name', 'User'),
      new.phone
    );
    return new;
  end;
  $$ language plpgsql security definer;

  create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function handle_new_user();
  ```

**Verification:**

- [ ] All 5 tables exist in Supabase dashboard
- [ ] Indexes visible in dashboard
- [ ] Creating a test auth user auto-creates a profile row
- [ ] `npx jest` still passes (no regressions)

---

#### Step 2.2 — Set up Row Level Security (RLS)

**Estimate:** 25 min
**Dependencies:** Step 2.1
**TDD:** Infrastructure (SQL policies) — verified via Supabase dashboard + manual queries.

**Changes:**

- Enable RLS on all 5 tables
- Write policies:

  ```sql
  -- profiles: users can read/update only their own
  alter table profiles enable row level security;
  create policy "Users read own profile" on profiles for select using (auth.uid() = id);
  create policy "Users update own profile" on profiles for update using (auth.uid() = id);

  -- households: members can read their households
  alter table households enable row level security;
  create policy "Members read household" on households for select using (
    id in (select household_id from household_members where profile_id = auth.uid())
  );
  create policy "Authenticated users create household" on households for insert with check (
    auth.uid() = created_by
  );

  -- household_members: members can see co-members
  alter table household_members enable row level security;
  create policy "Members read co-members" on household_members for select using (
    household_id in (select household_id from household_members where profile_id = auth.uid())
  );
  create policy "Users join household" on household_members for insert with check (
    auth.uid() = profile_id
  );

  -- stores: household members can CRUD
  alter table stores enable row level security;
  create policy "Members read stores" on stores for select using (
    household_id in (select household_id from household_members where profile_id = auth.uid())
  );
  create policy "Members create stores" on stores for insert with check (
    household_id in (select household_id from household_members where profile_id = auth.uid())
    and auth.uid() = created_by
  );

  -- ledger_entries: household members can read/create
  alter table ledger_entries enable row level security;
  create policy "Members read entries" on ledger_entries for select using (
    store_id in (
      select s.id from stores s
      join household_members hm on hm.household_id = s.household_id
      where hm.profile_id = auth.uid()
    )
  );
  create policy "Members create entries" on ledger_entries for insert with check (
    store_id in (
      select s.id from stores s
      join household_members hm on hm.household_id = s.household_id
      where hm.profile_id = auth.uid()
    )
    and auth.uid() = added_by
  );
  ```

**Verification:**

- [ ] RLS enabled on all 5 tables (check Supabase dashboard)
- [ ] Test: unauthenticated request to any table returns empty
- [ ] Test: authenticated user can only see their own profile

---

#### Step 2.3 — Generate TypeScript types from Supabase schema

**Estimate:** 10 min
**Dependencies:** Step 2.2
**TDD:** Infrastructure — type generation. Type safety verified by `tsc --noEmit`.

**Changes:**

- Install `supabase` CLI (dev dependency or global)
- Run: `npx supabase gen types typescript --project-id <id> > src/types/database.ts`
- Update `src/lib/supabase.ts` to use generated types:
  ```ts
  import type { Database } from '../types/database';
  const supabase = createClient<Database>(url, key, { ... });
  ```

**Verification:**

- [ ] `src/types/database.ts` contains types for all 5 tables
- [ ] `npx tsc --noEmit` passes
- [ ] Supabase client is strongly typed (autocomplete works)
- [ ] `npx jest` still passes

---

#### Step 2.4 — Build auth screens (welcome, login, register)

**Estimate:** 30 min
**Dependencies:** Step 2.3
**TDD:** RED → GREEN → REFACTOR for auth hook and auth screens.

**RED — write failing tests first:**

- `src/features/auth/hooks/__tests__/use-auth.test.ts`:
  ```ts
  describe('useAuth', () => {
    it('should return status "loading" initially', () => { ... });
    it('should return status "signed_out" when no session exists', () => { ... });
    it('should return status "signed_in" when session exists', () => { ... });
    it('should call supabase.auth.signUp with email, password, and metadata', () => { ... });
    it('should call supabase.auth.signInWithPassword with email and password', () => { ... });
    it('should call supabase.auth.signOut', () => { ... });
    it('should set error when signIn fails with invalid credentials', () => { ... });
  });
  ```
- `src/features/auth/components/__tests__/AuthForm.test.tsx`:
  ```ts
  describe('AuthForm', () => {
    it('should disable submit button when email is empty', () => { ... });
    it('should disable submit button when password is less than 6 chars', () => { ... });
    it('should call onSubmit with email and password when form is valid', () => { ... });
    it('should show display name field when mode is "register"', () => { ... });
    it('should display error message when error prop is set', () => { ... });
  });
  ```

**GREEN — implement:**

- Create `src/features/auth/hooks/use-auth.ts`:
  - `useAuth()` hook: returns `{ session, status, signIn, signUp, signOut, error }`
  - Status: `"loading" | "signed_in" | "signed_out"`
  - Uses Supabase `onAuthStateChange` listener
  - Mock Supabase in tests (don't hit real auth)
- Create `src/features/auth/components/AuthForm.tsx`:
  - Shared form component for sign-in and sign-up
  - Inputs: email, password, display name (for sign-up only)
- Update `app/(auth)/welcome.tsx`, `app/(auth)/login.tsx`, `app/(auth)/register.tsx`
- Update `app/_layout.tsx`: auth state routing

**REFACTOR:**

- Extract validation logic into `src/features/auth/validation.ts` if complex
- Ensure all auth tests remain green

**Implementation notes:**

- Start with email auth only (phone OTP can be added later — requires Supabase SMS provider setup)
- Password must be ≥ 6 characters (Supabase default)
- Mock Supabase auth methods in tests using `jest.mock()`

**Verification:**

- [ ] `npx jest` passes — all auth hook + component tests green
- [ ] Can create a new account from the register screen
- [ ] After sign-up, redirected to `(app)` group
- [ ] Can sign out and sign back in
- [ ] Invalid credentials show error message
- [ ] Profile row auto-created in `profiles` table

---

#### Step 2.5 — Build household create/join flow

**Estimate:** 30 min
**Dependencies:** Step 2.4
**TDD:** RED → GREEN → REFACTOR for household logic and screens.

**RED — write failing tests first:**

- `src/features/household/hooks/__tests__/use-household.test.ts`:
  ```ts
  describe('useHousehold', () => {
    it('should return null when user has no household', () => { ... });
    it('should return the household when user is a member', () => { ... });
  });
  ```
- `src/features/household/__tests__/invite-code.test.ts`:
  ```ts
  describe('generateInviteCode', () => {
    it('should return a 6-character string', () => { ... });
    it('should contain only uppercase alphanumeric characters', () => { ... });
    it('should generate unique codes on consecutive calls', () => { ... });
  });
  ```
- `src/features/household/hooks/__tests__/use-create-household.test.ts`:
  ```ts
  describe('createHousehold', () => {
    it('should insert household with generated invite code', () => { ... });
    it('should add creator as admin in household_members', () => { ... });
    it('should return the created household', () => { ... });
  });
  ```
- `src/features/household/hooks/__tests__/use-join-household.test.ts`:
  ```ts
  describe('joinHousehold', () => {
    it('should find household by invite code', () => { ... });
    it('should add user as member role', () => { ... });
    it('should return error when invite code not found', () => { ... });
    it('should return error when user already in household', () => { ... });
  });
  ```

**GREEN — implement:**

- Create `src/features/household/utils/invite-code.ts`: `generateInviteCode()`
- Create `src/features/household/hooks/use-household.ts`
- Create `src/features/household/hooks/use-create-household.ts`
- Create `src/features/household/hooks/use-join-household.ts`
- Create `src/features/household/api/household-api.ts`: Supabase queries
- Update `app/(app)/household/create.tsx` and `join.tsx`
- Update `app/(app)/_layout.tsx`: redirect to household setup if none

**REFACTOR:**

- Extract Supabase API layer cleanly from hooks
- Ensure all tests remain green

**Implementation notes:**

- `createHousehold` must: (1) insert into `households`, (2) insert into `household_members` with role "admin" — do both in sequence (Supabase doesn't support multi-table transactions from client, but the two inserts are safe)

**Verification:**

- [ ] `npx jest` passes — all household tests green
- [ ] New user sees "Create or Join" screen after sign-up
- [ ] Can create a household → redirected to Home
- [ ] Invite code is displayed somewhere (we'll surface it in Settings later)
- [ ] Second user can join with the code → sees same household
- [ ] `household_members` table has correct rows and roles

---

### Phase 3: Stores + Ledger — Core Feature (5 steps, ~2.5 hours)

#### Step 3.1 — Build store creation flow

**Estimate:** 25 min
**Dependencies:** Step 2.5
**TDD:** RED → GREEN → REFACTOR for store hooks and AddStoreSheet.

**RED — write failing tests first:**

- `src/features/stores/hooks/__tests__/use-stores.test.ts`:
  ```ts
  describe('useStores', () => {
    it('should return empty array when no stores exist', () => { ... });
    it('should return stores for the current household', () => { ... });
    it('should not include archived stores', () => { ... });
  });
  ```
- `src/features/stores/hooks/__tests__/use-create-store.test.ts`:
  ```ts
  describe('createStore', () => {
    it('should insert store with household_id and created_by', () => { ... });
    it('should return the created store', () => { ... });
    it('should require a non-empty name', () => { ... });
  });
  ```
- `src/features/stores/components/__tests__/AddStoreSheet.test.tsx`:
  ```ts
  describe('AddStoreSheet', () => {
    it('should disable save button when name is empty', () => { ... });
    it('should call onSubmit with name and notes when saved', () => { ... });
    it('should clear fields after successful save', () => { ... });
  });
  ```

**GREEN — implement:**

- Create `src/features/stores/hooks/use-stores.ts`
- Create `src/features/stores/hooks/use-create-store.ts`
- Create `src/features/stores/api/store-api.ts`
- Create `src/features/stores/components/AddStoreSheet.tsx`
- Update `app/(app)/(tabs)/index.tsx` (Home screen): empty state + FAB

**REFACTOR:** Extract common sheet patterns if shared with AddItemSheet later.

**Verification:**

- [ ] `npx jest` passes — all store tests green
- [ ] Empty state shows on Home when no stores
- [ ] Can add a store via bottom sheet
- [ ] Store appears in the list immediately
- [ ] Store row exists in Supabase `stores` table

---

#### Step 3.2 — Build Home screen with store list and balances

**Estimate:** 25 min
**Dependencies:** Step 3.1
**TDD:** RED → GREEN → REFACTOR for formatting utils and StoreCard.

**RED — write failing tests first:**

- `src/lib/__tests__/format.test.ts`:

  ```ts
  describe('formatPeso', () => {
    it('should format 0 centavos as "₱0.00"', () => { ... });
    it('should format 100 centavos as "₱1.00"', () => { ... });
    it('should format 5550 centavos as "₱55.50"', () => { ... });
    it('should format 9999999 centavos as "₱99,999.99"', () => { ... });
    it('should handle negative values (overpayment) as "-₱10.00"', () => { ... });
  });

  describe('formatRelativeDate', () => {
    it('should return "Today" for today\'s date', () => { ... });
    it('should return "Yesterday" for yesterday\'s date', () => { ... });
    it('should return formatted date for older dates', () => { ... });
  });

  describe('parsePesoInput', () => {
    it('should parse "55.50" to 5550 centavos', () => { ... });
    it('should parse "0.01" to 1 centavo', () => { ... });
    it('should parse "100" to 10000 centavos', () => { ... });
    it('should return 0 for empty string', () => { ... });
    it('should return 0 for non-numeric input', () => { ... });
    it('should clamp to max 9999999 (₱99,999.99)', () => { ... });
  });
  ```

- `src/features/stores/components/__tests__/StoreCard.test.tsx`:
  ```ts
  describe('StoreCard', () => {
    it('should display store name', () => { ... });
    it('should display formatted balance', () => { ... });
    it('should display item count and last activity', () => { ... });
    it('should call onPress when tapped', () => { ... });
    it('should show ₱0.00 for store with no entries', () => { ... });
  });
  ```

**GREEN — implement:**

- Create `src/lib/format.ts`: `formatPeso()`, `formatRelativeDate()`, `parsePesoInput()`
- Create `src/features/stores/components/StoreCard.tsx`
- Create `src/features/stores/hooks/use-store-balance.ts`
- Update `app/(app)/(tabs)/index.tsx`: header, total utang card, FlatList, FAB
- Create Supabase RPC function `get_store_balances(p_household_id uuid)`:
  ```sql
  create or replace function get_store_balances(p_household_id uuid)
  returns table (store_id uuid, items_total bigint, payments_total bigint) as $$
    select
      s.id as store_id,
      coalesce(sum(case when le.type = 'item' then le.amount end), 0) as items_total,
      coalesce(sum(case when le.type = 'payment' then le.amount end), 0) as payments_total
    from stores s
    left join ledger_entries le on le.store_id = s.id
    where s.household_id = p_household_id and s.is_archived = false
    group by s.id;
  $$ language sql security definer;
  ```

**REFACTOR:** Ensure `formatPeso` and `parsePesoInput` are inverse operations. Add fuzz-like test if needed.

**Verification:**

- [ ] `npx jest` passes — all format + StoreCard tests green
- [ ] Home screen shows store cards with ₱0.00 balance
- [ ] Total utang shows ₱0.00
- [ ] Tapping a store navigates to store detail (placeholder is fine)

---

#### Step 3.3 — Build store detail screen with ledger list

**Estimate:** 25 min
**Dependencies:** Step 3.2
**TDD:** RED → GREEN → REFACTOR for ledger hook and entry components.

**RED — write failing tests first:**

- `src/features/ledger/hooks/__tests__/use-ledger.test.ts`:
  ```ts
  describe('useLedger', () => {
    it('should return empty entries and zero balance for new store', () => { ... });
    it('should return entries ordered by created_at DESC', () => { ... });
    it('should compute balance as sum(items) - sum(payments)', () => { ... });
    it('should include added_by display name', () => { ... });
  });
  ```
- `src/features/ledger/components/__tests__/LedgerEntry.test.tsx`:
  ```ts
  describe('LedgerEntry', () => {
    it('should show red indicator for item entries', () => { ... });
    it('should show green indicator for payment entries', () => { ... });
    it('should display description and formatted amount', () => { ... });
    it('should display who added and when', () => { ... });
  });
  ```
- `src/lib/__tests__/format.test.ts` (add to existing):
  ```ts
  describe('groupByDate', () => {
    it('should return empty array for empty entries', () => { ... });
    it('should group entries from same day under one section', () => { ... });
    it('should create separate sections for different days', () => { ... });
    it('should label today as "Today" and yesterday as "Yesterday"', () => { ... });
  });
  ```

**GREEN — implement:**

- Create `src/features/ledger/hooks/use-ledger.ts`
- Create `src/features/ledger/components/LedgerEntry.tsx`
- Create `src/features/ledger/components/DateGroup.tsx`
- Add `groupByDate()` to `src/lib/format.ts`
- Update `app/(app)/store/[id].tsx`: header, balance card, SectionList, bottom bar
- Validate route param `id` at boundary

**REFACTOR:** Extract balance computation into a pure function for testability.

**Verification:**

- [ ] `npx jest` passes — all ledger + entry + groupByDate tests green
- [ ] Navigating to a store shows empty state ("No entries yet")
- [ ] Balance shows ₱0.00
- [ ] Bottom bar has two action buttons
- [ ] Back button returns to Home

---

#### Step 3.4 — Build "Add Utang Item" bottom sheet

**Estimate:** 25 min
**Dependencies:** Step 3.3
**TDD:** RED → GREEN → REFACTOR for add entry hook and AddItemSheet.

**RED — write failing tests first:**

- `src/features/ledger/hooks/__tests__/use-add-entry.test.ts`:
  ```ts
  describe('addEntry', () => {
    it('should insert entry with type "item"', () => { ... });
    it('should convert peso amount to centavos before saving', () => { ... });
    it('should set added_by to current user', () => { ... });
    it('should reject empty description', () => { ... });
    it('should reject amount <= 0', () => { ... });
    it('should reject amount > 9999999 centavos', () => { ... });
  });
  ```
- `src/features/ledger/components/__tests__/AddItemSheet.test.tsx`:
  ```ts
  describe('AddItemSheet', () => {
    it('should disable "Add Item" button when description is empty', () => { ... });
    it('should disable "Add Item" button when amount is 0', () => { ... });
    it('should enable button when both fields are valid', () => { ... });
    it('should call onAdd with description and amount in centavos', () => { ... });
    it('should clear fields after successful add (rapid entry)', () => { ... });
    it('should keep sheet open after adding', () => { ... });
    it('should show spinner while submitting', () => { ... });
  });
  ```

**GREEN — implement:**

- Install `@gorhom/bottom-sheet` (or use Expo Router modal)
- Create `src/features/ledger/hooks/use-add-entry.ts`
- Create `src/features/ledger/components/AddItemSheet.tsx`
- Wire up from store detail screen

**REFACTOR:** Extract form validation into `src/features/ledger/validation.ts`.

**Implementation notes:**

- Amount input: parse to centavos before saving (user enters "55.50" → store 5550)
- Validate: description 1-100 chars, amount > 0, amount ≤ 9999999 (₱99,999.99)

**Verification:**

- [ ] `npx jest` passes — all AddItemSheet + addEntry tests green
- [ ] Tapping "Add Utang" opens bottom sheet
- [ ] Can enter item and amount, tap "Add Item"
- [ ] Entry appears in ledger immediately
- [ ] Balance updates correctly
- [ ] Sheet stays open after adding (fields cleared for next entry)
- [ ] Sheet dismisses on swipe down
- [ ] Entry in Supabase `ledger_entries` table with correct data

---

#### Step 3.5 — Build "Add Payment" bottom sheet + balance computation

**Estimate:** 25 min
**Dependencies:** Step 3.4
**TDD:** RED → GREEN → REFACTOR for AddPaymentSheet.

**RED — write failing tests first:**

- `src/features/ledger/components/__tests__/AddPaymentSheet.test.tsx`:
  ```ts
  describe('AddPaymentSheet', () => {
    it('should disable button when amount is 0', () => { ... });
    it('should call onAdd with type "payment" and amount in centavos', () => { ... });
    it('should show warning when amount exceeds current balance', () => { ... });
    it('should not show warning when amount is less than balance', () => { ... });
    it('should use "Payment" as default description when note is empty', () => { ... });
    it('should use custom note as description when provided', () => { ... });
  });
  ```
- `src/features/ledger/hooks/__tests__/use-ledger.test.ts` (add cases):
  ```ts
  describe('balance computation', () => {
    it('should return positive balance when items > payments', () => { ... });
    it('should return zero when items equal payments', () => { ... });
    it('should return negative balance when payments > items (overpayment)', () => { ... });
  });
  ```

**GREEN — implement:**

- Create `src/features/ledger/components/AddPaymentSheet.tsx`
- Wire up from store detail screen
- Verify balance computation end-to-end
- Update Home screen balances to reflect new entries

**REFACTOR:** Consolidate shared logic between AddItemSheet and AddPaymentSheet.

**Verification:**

- [ ] `npx jest` passes — all payment tests green
- [ ] Can record a payment
- [ ] Balance decreases correctly
- [ ] Warning appears when payment > balance
- [ ] Home screen total updates
- [ ] Paying off fully shows ₱0.00 balance

---

### Phase 4: Realtime Sync + Activity Feed (4 steps, ~2 hours)

#### Step 4.1 — Enable Supabase Realtime on ledger_entries and stores

**Estimate:** 20 min
**Dependencies:** Step 3.5
**TDD:** RED → GREEN → REFACTOR for realtime subscription hook.

**RED — write failing tests first:**

- `src/features/ledger/hooks/__tests__/use-realtime-ledger.test.ts`:
  ```ts
  describe('useRealtimeLedger', () => {
    it('should subscribe to INSERT events on ledger_entries for the given store', () => { ... });
    it('should add new entry to the list when INSERT event received', () => { ... });
    it('should update balance when new entry arrives', () => { ... });
    it('should unsubscribe on unmount', () => { ... });
  });
  ```

**GREEN — implement:**

- Enable Supabase Realtime (in dashboard or via SQL):
  ```sql
  alter publication supabase_realtime add table ledger_entries;
  alter publication supabase_realtime add table stores;
  ```
- Update `useLedger` hook to subscribe to realtime changes:
  ```ts
  supabase
    .channel("ledger-changes")
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "ledger_entries",
        filter: `store_id=eq.${storeId}`,
      },
      handleNewEntry,
    )
    .subscribe();
  ```
- Update `useStores` hook to subscribe to store changes
- Clean up subscriptions on unmount
- Mock `supabase.channel()` in tests

**REFACTOR:** Extract subscription setup into a reusable `useRealtimeSubscription` hook.

**Verification:**

- [ ] `npx jest` passes — all realtime tests green
- [ ] Open app on two devices/simulators with same household
- [ ] Add item on device A → appears on device B within 2 seconds
- [ ] Add payment on device B → balance updates on device A

---

#### Step 4.2 — Build Activity tab (cross-store feed)

**Estimate:** 25 min
**Dependencies:** Step 4.1
**TDD:** RED → GREEN → REFACTOR for activity hook and component.

**RED — write failing tests first:**

- `src/features/activity/hooks/__tests__/use-activity.test.ts`:
  ```ts
  describe('useActivity', () => {
    it('should return entries from all stores in the household', () => { ... });
    it('should include store name and display name in each entry', () => { ... });
    it('should order by created_at DESC', () => { ... });
    it('should return empty array when no entries exist', () => { ... });
  });
  ```
- `src/features/activity/components/__tests__/ActivityItem.test.tsx`:
  ```ts
  describe('ActivityItem', () => {
    it('should format item as "Mama added 1 kg Rice (₱55.00) at Aling Nena\'s"', () => { ... });
    it('should format payment as "Papa paid ₱100.00 at Aling Nena\'s"', () => { ... });
    it('should show relative time', () => { ... });
    it('should call onPress when tapped', () => { ... });
  });
  ```

**GREEN — implement:**

- Create `src/features/activity/hooks/use-activity.ts`
- Create `src/features/activity/components/ActivityItem.tsx`
- Update `app/(app)/(tabs)/activity.tsx`: FlatList, pull-to-refresh, empty state, realtime

**REFACTOR:** Extract activity message formatting into a pure function for testability.

**Verification:**

- [ ] `npx jest` passes — all activity tests green
- [ ] Activity tab shows entries from all stores
- [ ] Entries show store name, person, and time
- [ ] Tapping an entry navigates to the store
- [ ] New entries from other devices appear in realtime

---

#### Step 4.3 — Add date grouping to ledger and activity

**Estimate:** 15 min
**Dependencies:** Step 4.2
**TDD:** Tests for `groupByDate` were written in Step 3.3. Verify they still pass + add edge cases.

**RED — add edge case tests:**

- `src/lib/__tests__/format.test.ts` (extend existing):
  ```ts
  describe('groupByDate edge cases', () => {
    it('should handle entries exactly at midnight boundary', () => { ... });
    it('should handle mixed timezones correctly', () => { ... });
    it('should preserve entry order within a date group', () => { ... });
  });
  ```

**GREEN — implement:**

- Update store detail screen to use `SectionList` with date headers
- Update activity screen to use `SectionList` with date headers
- Style date headers: muted text, uppercase, small font

**REFACTOR:** Use `jest.useFakeTimers()` in all date-dependent tests for determinism.

**Verification:**

- [ ] `npx jest` passes — all date grouping tests green
- [ ] Store ledger groups entries under "Today", "Yesterday", etc.
- [ ] Activity feed groups entries similarly
- [ ] Adding an item today shows under "Today" header

---

#### Step 4.4 — Add empty states, loading skeletons, and error states

**Estimate:** 25 min
**Dependencies:** Step 4.3
**TDD:** RED → GREEN → REFACTOR for shared UI components.

**RED — write failing tests first:**

- `src/ui/__tests__/EmptyState.test.tsx`:
  ```ts
  describe('EmptyState', () => {
    it('should display title and description', () => { ... });
    it('should render action button when actionLabel provided', () => { ... });
    it('should call onAction when button tapped', () => { ... });
    it('should not render button when actionLabel omitted', () => { ... });
  });
  ```
- `src/ui/__tests__/ErrorState.test.tsx`:
  ```ts
  describe('ErrorState', () => {
    it('should display error message', () => { ... });
    it('should call onRetry when "Try Again" tapped', () => { ... });
  });
  ```
- `src/ui/__tests__/LoadingSkeleton.test.tsx`:
  ```ts
  describe('LoadingSkeleton', () => {
    it('should render placeholder blocks for "card" variant', () => { ... });
    it('should render placeholder blocks for "list-item" variant', () => { ... });
  });
  ```

**GREEN — implement:**

- Create `src/ui/EmptyState.tsx`
- Create `src/ui/ErrorState.tsx`
- Create `src/ui/LoadingSkeleton.tsx` (with `react-native-reanimated`)
- Apply to all screens: Home, Store detail, Activity

**REFACTOR:** Extract common patterns. Ensure consistent prop interfaces.

**Verification:**

- [ ] `npx jest` passes — all UI component tests green
- [ ] Each screen shows appropriate state when loading/empty/error
- [ ] Skeletons animate smoothly
- [ ] Error state retry button refetches data

---

### Phase 5: Settings + Household Management (3 steps, ~1.5 hours)

#### Step 5.1 — Build Settings screen with profile editing

**Estimate:** 25 min
**Dependencies:** Step 4.4
**TDD:** RED → GREEN → REFACTOR for profile hook and settings UI.

**RED — write failing tests first:**

- `src/features/auth/hooks/__tests__/use-profile.test.ts`:

  ```ts
  describe('useProfile', () => {
    it('should return current user profile', () => { ... });
    it('should return isLoading true while fetching', () => { ... });
  });

  describe('updateProfile', () => {
    it('should update display_name in profiles table', () => { ... });
    it('should update avatar_emoji in profiles table', () => { ... });
    it('should reject empty display_name', () => { ... });
  });
  ```

- `src/features/auth/components/__tests__/SettingsScreen.test.tsx`:
  ```ts
  describe('Settings screen', () => {
    it('should display profile name and avatar', () => { ... });
    it('should display household name and invite code', () => { ... });
    it('should call signOut when sign out button pressed', () => { ... });
  });
  ```

**GREEN — implement:**

- Create `src/features/auth/hooks/use-profile.ts`
- Update `app/(app)/(tabs)/settings.tsx`: profile section, household section, sign out
- Sign out: call `supabase.auth.signOut()` → redirect to welcome screen

**REFACTOR:** Extract profile form into a reusable component.

**Verification:**

- [ ] `npx jest` passes — all profile + settings tests green
- [ ] Settings shows profile info and household info
- [ ] Can edit display name → persists after app reload
- [ ] Sign out works → returns to welcome screen

---

#### Step 5.2 — Build household members screen + invite sharing

**Estimate:** 25 min
**Dependencies:** Step 5.1
**TDD:** RED → GREEN → REFACTOR for members hook and component.

**RED — write failing tests first:**

- `src/features/household/hooks/__tests__/use-members.test.ts`:
  ```ts
  describe('useMembers', () => {
    it('should return all members of the current household', () => { ... });
    it('should include display_name, avatar_emoji, and role for each member', () => { ... });
    it('should return empty array when household has no members', () => { ... });
  });
  ```
- `src/features/household/components/__tests__/MemberList.test.tsx`:
  ```ts
  describe('MemberList', () => {
    it('should display member name and role badge', () => { ... });
    it('should show "Admin" badge for admin members', () => { ... });
    it('should highlight the current user', () => { ... });
  });
  ```

**GREEN — implement:**

- Create `src/features/household/hooks/use-members.ts`
- Create `src/features/household/components/MemberList.tsx`
- Update `app/(app)/household/members.tsx`: list of members with roles
- Add "Share Invite Code" in Settings:
  - Uses `Share.share()` from React Native
  - Message: "Join our family on Utang Tracker! Use code: ABC123"
- Display invite code prominently in Settings (copyable)

**REFACTOR:** Ensure member list is reusable for future admin features.

**Verification:**

- [ ] `npx jest` passes — all member tests green
- [ ] Members screen shows all household members
- [ ] Roles display correctly (admin for creator, member for joiners)
- [ ] Share button opens native share sheet with invite code
- [ ] Invite code is visible and copyable in Settings

---

#### Step 5.3 — Archive store (soft delete)

**Estimate:** 20 min
**Dependencies:** Step 5.2
**TDD:** RED → GREEN → REFACTOR for archive behavior.

**RED — write failing tests first:**

- `src/features/stores/hooks/__tests__/use-archive-store.test.ts`:
  ```ts
  describe('archiveStore', () => {
    it('should set is_archived to true on the store', () => { ... });
    it('should not delete the store data', () => { ... });
  });
  ```
- `src/features/stores/hooks/__tests__/use-stores.test.ts` (add cases):
  ```ts
  describe('useStores with archived', () => {
    it('should not include archived stores in the list', () => { ... });
  });
  ```

**GREEN — implement:**

- Create `src/features/stores/hooks/use-archive-store.ts`
- Add menu to store detail screen (⋮ button in header): "Archive Store"
- Confirmation dialog: "Archive Aling Nena? This hides the store and its entries."
- Update `useStores` to filter out archived stores

**REFACTOR:** Ensure archive is consistent across Home and Activity.

**Verification:**

- [ ] `npx jest` passes — all archive tests green
- [ ] Can archive a store via menu
- [ ] Archived store disappears from Home
- [ ] Data is NOT deleted (still in database with `is_archived = true`)
- [ ] Activity feed no longer shows entries from archived stores

---

### Phase 6: Offline Support (2 steps, ~1.5 hours)

#### Step 6.1 — Local-first data caching with AsyncStorage

**Estimate:** 30 min
**Dependencies:** Step 5.3
**TDD:** RED → GREEN → REFACTOR for cache module and network hook.

**RED — write failing tests first:**

- `src/lib/__tests__/cache.test.ts`:

  ```ts
  describe('cacheData', () => {
    it('should write JSON to AsyncStorage with the given key', () => { ... });
    it('should overwrite existing data for the same key', () => { ... });
  });

  describe('getCachedData', () => {
    it('should return parsed JSON from AsyncStorage', () => { ... });
    it('should return null when key does not exist', () => { ... });
    it('should return null when stored data is invalid JSON', () => { ... });
  });

  describe('clearCache', () => {
    it('should remove the key from AsyncStorage', () => { ... });
  });
  ```

- `src/lib/__tests__/network.test.ts`:
  ```ts
  describe('useNetworkStatus', () => {
    it('should return isOnline true when network is available', () => { ... });
    it('should return isOnline false when network is unavailable', () => { ... });
    it('should update when network status changes', () => { ... });
  });
  ```

**GREEN — implement:**

- Create `src/lib/cache.ts`: `cacheData()`, `getCachedData()`, `clearCache()`
- Create `src/lib/network.ts`: `useNetworkStatus()` hook using `@react-native-community/netinfo`
- Update `useStores`: cache on fetch, load cache first on mount
- Update `useLedger`: cache per store, load cache first on mount
- Show "Offline" chip in header when offline
- Mock `AsyncStorage` and `NetInfo` in tests

**REFACTOR:** Extract cache-first-then-fetch pattern into a reusable `useCachedQuery` hook.

**Verification:**

- [ ] `npx jest` passes — all cache + network tests green
- [ ] Kill network → app still shows previously loaded data
- [ ] "Offline" indicator appears
- [ ] Restore network → data refreshes

---

#### Step 6.2 — Offline write queue (add items/payments while offline)

**Estimate:** 30 min
**Dependencies:** Step 6.1
**TDD:** RED → GREEN → REFACTOR for offline queue and sync.

**RED — write failing tests first:**

- `src/lib/__tests__/offline-queue.test.ts`:

  ```ts
  describe('queueOperation', () => {
    it('should persist operation to AsyncStorage', () => { ... });
    it('should append to existing queue without overwriting', () => { ... });
    it('should assign a unique id to each operation', () => { ... });
  });

  describe('processQueue', () => {
    it('should attempt all pending operations via Supabase', () => { ... });
    it('should remove successful operations from the queue', () => { ... });
    it('should keep failed operations in the queue for retry', () => { ... });
    it('should process operations in FIFO order', () => { ... });
  });

  describe('getPendingCount', () => {
    it('should return 0 when queue is empty', () => { ... });
    it('should return count of pending operations', () => { ... });
  });
  ```

- `src/lib/__tests__/sync.test.ts`:
  ```ts
  describe('sync', () => {
    it('should call processQueue when network comes back online', () => { ... });
    it('should not call processQueue when going offline', () => { ... });
  });
  ```
- `src/features/ledger/hooks/__tests__/use-add-entry.test.ts` (add offline cases):
  ```ts
  describe('addEntry offline behavior', () => {
    it('should add to offline queue when network is unavailable', () => { ... });
    it('should add to local cache with pending flag when offline', () => { ... });
    it('should insert directly via Supabase when online', () => { ... });
  });
  ```
- `src/features/ledger/components/__tests__/LedgerEntry.test.tsx` (add pending case):
  ```ts
  describe('LedgerEntry pending state', () => {
    it('should show "Pending" badge when entry has pending flag', () => { ... });
    it('should not show "Pending" badge when entry is synced', () => { ... });
  });
  ```

**GREEN — implement:**

- Create `src/lib/offline-queue.ts`: `queueOperation()`, `processQueue()`, `getPendingCount()`
- Create `src/lib/sync.ts`: listen to netinfo, call `processQueue()` on reconnect
- Update `use-add-entry.ts`: if offline → queue + local cache; if online → Supabase
- Update `LedgerEntry.tsx`: show "Pending" badge on unsynced entries

**REFACTOR:** Ensure queue processing is idempotent (safe to retry). Add exponential backoff if needed.

**Verification:**

- [ ] `npx jest` passes — all offline queue + sync + pending tests green
- [ ] Go offline → add an item → appears in ledger with "Pending" badge
- [ ] Go online → entry syncs to Supabase → "Pending" badge disappears
- [ ] Entry appears on other devices after sync
- [ ] Multiple offline entries all sync correctly

---

## 6. Alternatives (with tradeoffs)

### State Management

| Option        | Pros                            | Cons                     | Verdict                        |
| ------------- | ------------------------------- | ------------------------ | ------------------------------ |
| React Context | Simple, no deps, fits small app | Re-renders on deep trees | **Use for v1**                 |
| Zustand       | Minimal, good DX                | Extra dependency         | Consider if Context gets messy |
| Redux Toolkit | Powerful, DevTools              | Overkill for this app    | Skip                           |

### Offline Storage

| Option                      | Pros                            | Cons                           | Verdict         |
| --------------------------- | ------------------------------- | ------------------------------ | --------------- |
| AsyncStorage + manual queue | Simple, no extra deps           | Manual cache invalidation      | **Use for v1**  |
| WatermelonDB                | True local-first, sync built-in | Complex setup, learning curve  | Consider for v2 |
| PowerSync                   | Supabase-compatible sync        | New product, smaller community | Watch           |

### Bottom Sheet Library

| Option               | Pros                                   | Cons                             | Verdict         |
| -------------------- | -------------------------------------- | -------------------------------- | --------------- |
| @gorhom/bottom-sheet | Feature-rich, gestures, keyboard-aware | Extra dep                        | **Use**         |
| Expo Router modal    | Built-in, no dep                       | Less control over sheet behavior | Fallback option |

---

## 7. Test Plan (TDD-First)

### Philosophy

Tests are written **before** implementation. Every step that adds behavior starts with RED (failing test). The test suite is the living specification.

### Test Stack

| Tool                         | Purpose                              |
| ---------------------------- | ------------------------------------ |
| Jest (via `jest-expo`)       | Runner, assertions, mocking          |
| React Native Testing Library | Component rendering + interaction    |
| `jest.useFakeTimers()`       | Deterministic date/time tests        |
| `jest.mock()`                | Mock Supabase, AsyncStorage, NetInfo |
| Maestro (v2)                 | E2E on real devices                  |

### Mocking Boundaries

| Boundary        | Mock Strategy                                                          |
| --------------- | ---------------------------------------------------------------------- |
| Supabase client | `jest.mock('../lib/supabase')` — mock `.from()`, `.auth`, `.channel()` |
| AsyncStorage    | `jest.mock('@react-native-async-storage/async-storage')`               |
| NetInfo         | `jest.mock('@react-native-community/netinfo')`                         |
| Navigation      | `jest.mock('expo-router')` — mock `useRouter`, `useLocalSearchParams`  |
| Share API       | `jest.mock('react-native')` — mock `Share.share`                       |

### Unit Tests (written during RED phase)

| What                   | File                                                   | Key Cases                                | Written in Step |
| ---------------------- | ------------------------------------------------------ | ---------------------------------------- | --------------- |
| `formatPeso()`         | `src/lib/__tests__/format.test.ts`                     | 0, 100, 5550, 9999999, negative          | 3.2             |
| `parsePesoInput()`     | `src/lib/__tests__/format.test.ts`                     | "55.50"→5550, "0.01"→1, empty, max       | 3.2             |
| `formatRelativeDate()` | `src/lib/__tests__/format.test.ts`                     | today, yesterday, last week, old         | 3.2             |
| `groupByDate()`        | `src/lib/__tests__/format.test.ts`                     | empty, same day, multiple days, midnight | 3.3, 4.3        |
| `generateInviteCode()` | `src/features/household/__tests__/invite-code.test.ts` | Length, charset, uniqueness              | 2.5             |
| Offline queue          | `src/lib/__tests__/offline-queue.test.ts`              | Enqueue, process, FIFO, failure retry    | 6.2             |
| Cache module           | `src/lib/__tests__/cache.test.ts`                      | Write, read, null, invalid JSON, clear   | 6.1             |
| Network status         | `src/lib/__tests__/network.test.ts`                    | Online, offline, status change           | 6.1             |
| Sync                   | `src/lib/__tests__/sync.test.ts`                       | Reconnect triggers processQueue          | 6.2             |

### Hook Tests (written during RED phase)

| What              | File                                                                  | Key Cases                                             | Written in Step |
| ----------------- | --------------------------------------------------------------------- | ----------------------------------------------------- | --------------- |
| `useAuth`         | `src/features/auth/hooks/__tests__/use-auth.test.ts`                  | Loading, signed_in, signed_out, signUp, signIn, error | 2.4             |
| `useProfile`      | `src/features/auth/hooks/__tests__/use-profile.test.ts`               | Fetch profile, update name, reject empty name         | 5.1             |
| `useHousehold`    | `src/features/household/hooks/__tests__/use-household.test.ts`        | No household, has household                           | 2.5             |
| `createHousehold` | `src/features/household/hooks/__tests__/use-create-household.test.ts` | Insert household, add admin, return result            | 2.5             |
| `joinHousehold`   | `src/features/household/hooks/__tests__/use-join-household.test.ts`   | Find by code, add member, invalid code, duplicate     | 2.5             |
| `useMembers`      | `src/features/household/hooks/__tests__/use-members.test.ts`          | Return all members, include profiles and roles        | 5.2             |
| `useStores`       | `src/features/stores/hooks/__tests__/use-stores.test.ts`              | Empty, loaded, excludes archived                      | 3.1             |
| `useCreateStore`  | `src/features/stores/hooks/__tests__/use-create-store.test.ts`        | Insert, return, require name                          | 3.1             |
| `useArchiveStore` | `src/features/stores/hooks/__tests__/use-archive-store.test.ts`       | Set archived, don't delete                            | 5.3             |
| `useLedger`       | `src/features/ledger/hooks/__tests__/use-ledger.test.ts`              | Empty, ordered, balance, includes display name        | 3.3             |
| `useAddEntry`     | `src/features/ledger/hooks/__tests__/use-add-entry.test.ts`           | Insert item/payment, validation, offline queue        | 3.4, 6.2        |
| `useActivity`     | `src/features/activity/hooks/__tests__/use-activity.test.ts`          | Cross-store, ordered, includes names, empty           | 4.2             |
| Realtime ledger   | `src/features/ledger/hooks/__tests__/use-realtime-ledger.test.ts`     | Subscribe, add entry on event, unsubscribe            | 4.1             |

### Component Tests (written during RED phase)

| What            | Key Cases                                                                      | Written in Step |
| --------------- | ------------------------------------------------------------------------------ | --------------- |
| AuthForm        | Validation (empty fields disabled), submit calls handler, register/login modes | 2.4             |
| AddStoreSheet   | Validation, submit, clear after save                                           | 3.1             |
| StoreCard       | Displays name + formatted balance, tap fires onPress                           | 3.2             |
| LedgerEntry     | Item vs payment styling, pending badge when unsynced, who/when display         | 3.3, 6.2        |
| AddItemSheet    | Validation (empty disabled), submit, fields clear, stays open (rapid entry)    | 3.4             |
| AddPaymentSheet | Validation, overpayment warning shown, default description                     | 3.5             |
| ActivityItem    | Item format, payment format, relative time, tap navigates                      | 4.2             |
| EmptyState      | Renders title + description, action button, no button when omitted             | 4.4             |
| ErrorState      | Renders message, retry button calls onRetry                                    | 4.4             |
| LoadingSkeleton | Renders placeholders for card and list-item variants                           | 4.4             |
| MemberList      | Display names, role badges, current user highlighted                           | 5.2             |
| Settings screen | Profile info, household info, sign out                                         | 5.1             |

### Integration Tests (written after unit + component tests pass)

| What           | Key Cases                                                                           |
| -------------- | ----------------------------------------------------------------------------------- |
| Auth flow      | Sign up → profile created → household screen shown                                  |
| Core flow      | Create store → add item → balance updates → add payment → balance decreases         |
| Household join | User A creates household → User B joins with code → both see same stores            |
| Offline flow   | Go offline → add item → goes to queue → go online → syncs → appears on other device |

### E2E (Maestro) — v2

| Flow        | Steps                                                              |
| ----------- | ------------------------------------------------------------------ |
| Happy path  | Sign up → create household → add store → add item → verify balance |
| Family sync | Two devices, add item on one, verify on other                      |

### Test Execution Order (per step)

1. **Write failing tests** (RED) — tests describe the behavior
2. **Run tests** — confirm they fail for the right reason
3. **Implement** (GREEN) — minimum code to pass
4. **Run tests** — confirm they pass
5. **Refactor** — improve code, keep tests green
6. **Run full suite** — `npx jest` to catch regressions
7. **Type check** — `npx tsc --noEmit`

### Coverage Rules

- New code must maintain ≥ 80% statement coverage
- Critical paths (balance computation, offline queue, auth routing) must approach 100%
- Run `npx jest --coverage` before each PR

---

## 8. Rollout & Rollback

### Rollout

This is a new app (greenfield). No existing users, no migration needed.

1. Build and test locally on simulators
2. Test on physical devices (Android + iOS) via Expo Go or dev client
3. Beta test with your own family (internal testing track)
4. Public release on App Store / Google Play via EAS Submit

### Rollback

- **App crashes**: push OTA update via `expo-updates` (no store review needed)
- **Database issues**: Supabase point-in-time recovery (PITR) on paid plan, or manual SQL fixes
- **Auth issues**: Supabase dashboard has user management tools

---

## 9. Risks & Mitigations

| Risk                                       | Impact                | Likelihood | Mitigation                                           |
| ------------------------------------------ | --------------------- | ---------- | ---------------------------------------------------- |
| Supabase free tier rate limits             | Users can't add items | Low        | Monitor usage; upgrade if needed ($25/mo)            |
| Offline queue data loss (app killed)       | Lost entries          | Medium     | Persist queue to AsyncStorage (survives app restart) |
| Phone OTP costs money on Supabase          | Can't sign up         | Medium     | Start with email auth, add phone later               |
| Realtime subscription drops                | Stale data            | Medium     | Refetch on app foreground (`AppState` listener)      |
| Family member disputes "I didn't add that" | Trust issue           | Low        | Entries are immutable + attributed to the adder      |

---

## 10. Open Questions

- [ ] **Phone auth**: Supabase charges for SMS. Start with email-only and add phone later? **Recommend: yes, email first.**
- [ ] **Multiple households**: Should the UI support switching households in v1? **Recommend: no, v1 assumes one household.**
- [ ] **Entry deletion**: Should admins be able to soft-delete entries? **Recommend: defer to v2. Corrections via negative entries for now.**
- [ ] **Notifications**: Should family get push notifications when someone adds an item? **Recommend: defer to v2.**
- [ ] **Search/filter**: Should the ledger be searchable? **Recommend: defer to v2. List is short enough in v1.**

---

## Commit / PR Breakdown

| PR                                     | Covers  | Steps         | Key Tests Introduced                                                              |
| -------------------------------------- | ------- | ------------- | --------------------------------------------------------------------------------- |
| PR 1: Project scaffolding + test setup | Phase 1 | Steps 1.1–1.5 | Smoke test, Supabase client test                                                  |
| PR 2: Database + Auth                  | Phase 2 | Steps 2.1–2.5 | Auth hook, AuthForm, invite code, household create/join                           |
| PR 3: Core feature (stores + ledger)   | Phase 3 | Steps 3.1–3.5 | formatPeso, parsePesoInput, StoreCard, LedgerEntry, AddItemSheet, AddPaymentSheet |
| PR 4: Realtime + Activity + Polish     | Phase 4 | Steps 4.1–4.4 | Realtime subscription, ActivityItem, groupByDate, EmptyState, ErrorState          |
| PR 5: Settings + Household mgmt        | Phase 5 | Steps 5.1–5.3 | useProfile, MemberList, archiveStore                                              |
| PR 6: Offline support                  | Phase 6 | Steps 6.1–6.2 | Cache, network status, offline queue, sync, pending badge                         |

### PR Checklist (every PR)

- [ ] All tests pass: `npx jest`
- [ ] No type errors: `npx tsc --noEmit`
- [ ] No lint errors: `npx eslint .`
- [ ] Coverage ≥ 80%: `npx jest --coverage`
- [ ] No secrets committed
- [ ] TSDoc on new public exports
- [ ] Conventions file updated if structure changed

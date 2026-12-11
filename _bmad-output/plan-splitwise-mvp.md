---
title: 'Splitwise MVP: Groups, Expenses, and Balances'
type: feature
ticket: ''
created: '2026-12-11'
status: built
baseline_revision: 'd964fc447f266424796a9b6b7349cd1a7b655ba9'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** This repository has no application code, so people cannot record shared group expenses or determine fair balances.

**Approach:** Build a responsive, local-only Splitwise-style app with React, Vite, and TypeScript. Persist groups, members, and expenses in browser localStorage, record equal or exact splits in integer paise, and derive simplified net debts from each group's expense ledger. Display amounts in INR (₹); do not add sign-in or shared server storage.

**Success signal:** In one browser, a person can create a group, add members, record equal and exact INR expenses, see correct simplified balances, and retain the data after refreshing or reopening the app.

**Confirmed decisions:** Persistence and identity are localStorage-only with no sign-in; the stack is React, Vite, and TypeScript; the display currency is INR (₹), with integer paise as the stored money unit.

## Boundaries & Constraints

**Always:** Represent INR money as integer paise; accept rupee amounts to at most two decimal places; reject non-positive totals and invalid participants; exact splits must sum exactly to the expense total; equal splits distribute remaining paise deterministically; balances derive from expenses and omit zero-net members; isolate each group's ledger in localStorage.

**Never:** Implement payment processing, currency conversion, cross-group balances, or unrelated Splitwise features. Do not alter BMad setup files or copied skills as part of the application build.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| REQ-01 | Create group and add members | Non-empty group and member names | Group detail shows the group and its members | Reject blank names without creating partial records |
| REQ-02 | Equal split with remainder paise | Positive amount and selected group members | Shares total exactly to the expense amount; remainder paise are assigned deterministically | Reject missing payer or participants |
| REQ-02 | Exact split mismatch | Per-member amounts total less or more than expense | Expense is not recorded | Show validation error stating the required total |
| REQ-03 | Net balances across expenses | Ledger includes payments and shares, including offsetting debts | Show simplified net transfers; omit zero balances | Invalid expense data never changes balances |
| REQ-04 | Reload local data | Group, members, and expenses saved in localStorage | Same ledger and balances render after refresh | Storage read/write failure is surfaced without silently claiming data was saved |
| REQ-05 | INR amount entry and display | Rupee amount with up to two decimal places | Values display with INR formatting and match integer paise | Reject amounts with more than two decimal places |

</frozen-after-approval>

## Code Map

- `_bmad/config.toml` -- BMad project configuration only; confirms `_bmad-output` as the planning location and contains no application-stack choice.
- `.github/skills/` -- copied BMad skills, not application code; preserve as-is.
- `_bmad/method/scripts/` -- BMad workflow tooling, not product code; preserve as-is.
- No application source, package manifest, runtime, test suite, or project-specific build instructions exist; scaffold the confirmed React/Vite/TypeScript stack without changing BMad tooling.

## Tasks & Acceptance

**Execution:**
- [x] `package.json`, `index.html`, `tsconfig.json`, and `vite.config.ts` -- scaffold React, Vite, TypeScript, Vitest, scripts, and the app entry point.
- [x] `src/domain/models.ts`, `src/domain/money.ts`, `src/domain/expenses.ts`, and `src/domain/balances.ts` -- define groups, members, expenses, paise-safe split validation/allocation, INR formatting, and simplified net balances as testable pure logic.
- [x] `src/domain/*.test.ts` -- cover equal and exact splits, remainder paise, invalid totals/participants/precision, offsets, zero balances, and INR formatting.
- [x] `src/data/groupRepository.ts` -- persist and retrieve each group's members and expense ledger using localStorage, with explicit handling for unavailable or invalid stored data.
- [x] `src/App.tsx`, `src/components/`, and `src/styles.css` -- provide responsive group selection/detail, member entry, expense entry, and balance views with visible validation and storage-error states.
- [x] `src/App.test.tsx` and/or integration tests -- verify the create-group-to-expense-to-balance workflow and persistence after reload.

**Acceptance Criteria:**
- REQ-01: WHEN a valid group and member are submitted, the system shall persist and display them in the correct group.
- REQ-02: WHEN an expense is submitted with a valid payer, participants, amount, and equal or exact splits, the system shall record shares whose integer-paise total equals the expense total.
- REQ-02: WHEN an exact split does not total the expense amount or a required value is invalid, the system shall reject the expense and leave the ledger unchanged.
- REQ-03: WHEN group expenses are recorded, the system shall net each member's paid and owed amounts and display simplified transfers that settle the resulting balances, omitting members with a zero net balance.
- REQ-04: WHEN the app is refreshed or reopened in the same browser, the system shall load saved groups, members, and expenses from localStorage and show balances derived from that data.
- REQ-05: WHEN a valid amount is entered or displayed, the system shall interpret it as INR to two decimal places and format it with the INR currency symbol.
- REQ-06: WHEN the app is viewed on narrow or wide screens, the primary group, expense, and balance workflows shall remain usable without overlapping content.

## Implementation Notes


## Plan Change Log


## Review Triage Log

- low / patch — Exact-split validation did not show the total participants needed to match (REQ-02); the mismatch error now includes the INR amount.
- low / patch — Long member names could overflow transfer and member rows on narrow screens (REQ-06); wrapping constraints now keep names within the layout.
- low / patch — Group/member forms cleared entered names when localStorage rejected a write; callbacks now report save success and regression tests confirm input is retained on failure.

## Design Notes

Use one canonical expense ledger per group: each expense records its payer, total in paise, participants, split mode, and per-member shares. Derive balances rather than storing a second mutable balance ledger. Validate exact shares before saving. For equal splits, divide integer paise and allocate remainder paise in stable participant order. Compute each member's net as paid minus owed, then greedily pair creditors and debtors until settled. Keep domain calculations independent from the UI and localStorage adapter. Display rupee values through `Intl.NumberFormat` with locale `en-IN` and currency `INR`; never use floating-point values as stored money.

Risk is high because incorrect paise allocation or balance netting can tell users the wrong person owes money. Tests must assert exact integer-paise outcomes, not rounded display strings.

## Verification

**Commands:**
- `npm test` -- expected: all domain and workflow tests pass, including exact-paise and balance cases.
- `npm run build` -- expected: the React/Vite/TypeScript app produces a successful production build.


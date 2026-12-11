# Settle

A local-only, Splitwise-style shared expense tracker MVP. Create groups, add members, record equal or exact expense splits, and see simplified balances in INR.

## Features

- Create multiple groups and add members to each group.
- Record an expense, choose who paid, and select who shared it.
- Split an expense equally or enter an exact amount for each participant.
- Calculate simplified transfers from the group's expense history.
- Store amounts as integer paise and display them as Indian rupees (INR).
- Persist groups and expenses in the current browser's `localStorage`.
- Validate saved ledger data and show storage errors instead of silently treating invalid data as an empty ledger.
- Use the responsive interface on desktop and mobile screens.

## Requirements

- Node.js 20.19 or newer, or 22.12 or newer
- npm

## Run Locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173/`.

## Checks

```bash
npm test
npm run build
```

Run the test suite once with `npm test`, or use `npm run test:watch` while developing.

## How Balances Work

Each expense stores its payer, total, participants, split type, and participant shares. Equal splits allocate any leftover paise deterministically. Exact splits are saved only when all entered shares add up to the expense total. Balances are derived from the ledger and simplified into transfers between net debtors and creditors; no separate balance records are stored.

## Data and Limitations

This MVP has no accounts, backend, or cross-device synchronization. Data is available only in the same browser profile where it was entered. Clearing that browser's site data, using private browsing, or switching browsers may make the ledger unavailable. Export and backup are not currently provided.

The app suggests simplified balances; it does not record repayments. Expense editing/deletion, currency conversion, and payment processing are outside the current MVP.

## Technology

- React 18
- TypeScript
- Vite
- Vitest and Testing Library

# Jobsite Ledger

A mobile-first jobsite ledger for contractors. Capture receipts, log cash and sub payouts, track site mileage, and see whether each job is making money.

## Fast flows

- **Money** — jobs ranked worst-first, with net profit, budget saved or lost, and tax/mileage deductions
- **Receipt** — photo or sample Home Depot scan, then tap a job and save
- **Cash** — big numpad payout to crew or subcontractors, with 1099 totals
- **Job profit** — contract-line spend bar, budget savings, and the full job ledger
- **Tax** — CSV exports for profit/expenses, IRS mileage, and 1099 subs
- **Setup** — jobs, workers, mileage rate, tax rate, demo reset, drive-notification replay

## Run locally

```bash
npm install
npm run dev
```

The app runs on [http://127.0.0.1:5173](http://127.0.0.1:5173). The API listens on port 3001.

## Production

```bash
npm run build
npm start
```

`npm start` serves the built app and API on port 3000, or `PORT` if set. Data lives in `data/store.json`, with receipt images in `data/receipts/`.

# LedgerSnap

A simple ledger for home spending, office costs, and contractor projects.

Switch between **All**, **Projects**, **Home**, and **Office**. Scan a receipt and the category fills in from the store or note. Home and Office show weekly and monthly spending against a budget. Projects keep the contract line, profit, mileage, and 1099 exports.

## Run locally

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). The API listens on port 3001.

## Production

```bash
npm run build
npm start
```

`npm start` serves the app and API on port 3000, or `PORT` if set. Data is stored in `data/store.json`.

import { getBusinessMoney, getSubcontractorTotals } from '../../shared/calc.ts'
import { useAppState } from '../context/AppState.tsx'
import { downloadCsv, form1099Rows, jobProfitExpenseRows, mileageLogRows } from '../lib/csv.ts'
import { formatMiles, formatMoney } from '../lib/format.ts'

export function TaxExportPage() {
  const state = useAppState()
  const totals = getBusinessMoney(state)
  const subs = getSubcontractorTotals(state)

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Accountant export</p>
      <h1 className="mt-1 text-2xl font-bold">Tax & books</h1>

      <div className="mt-4 border-y border-rule">
        <Row label="Budget savings" value={formatMoney(totals.budgetSaved)} tone="good" />
        <Row label="Budget overruns" value={formatMoney(totals.budgetLost)} tone="bad" />
        <Row
          label={`Mileage deduction (${formatMoney(state.settings.mileageRate)}/mi)`}
          value={formatMoney(totals.mileageDeduction)}
          hint={formatMiles(totals.mileageMiles)}
        />
        <Row
          label={`Estimated tax savings (${state.settings.taxRate}%)`}
          value={formatMoney(totals.estimatedTaxSavings)}
          tone="good"
        />
      </div>

      <div className="mt-5 grid gap-2">
        <button
          type="button"
          className="min-h-12 border border-ink bg-sheet px-4 text-left font-bold"
          onClick={() => downloadCsv('jobsite-profit-expenses.csv', jobProfitExpenseRows(state))}
        >
          CSV Export · Job Profit & Expenses
        </button>
        <button
          type="button"
          className="min-h-12 border border-ink bg-sheet px-4 text-left font-bold"
          onClick={() => downloadCsv('irs-mileage-log.csv', mileageLogRows(state))}
        >
          IRS-Format Mileage Log CSV
        </button>
        <button
          type="button"
          className="min-h-12 border border-ink bg-sheet px-4 text-left font-bold"
          onClick={() => downloadCsv('1099-subcontractor-summary.csv', form1099Rows(state))}
        >
          1099 Subcontractor Summary
        </button>
      </div>

      <section className="mt-6">
        <h2 className="text-sm font-bold uppercase tracking-wide">1099 watch</h2>
        {subs.map((row) => (
          <div key={row.worker.id} className="flex items-center justify-between border-b border-rule py-3">
            <div>
              <p className="font-bold">{row.worker.name}</p>
              <p className="text-sm text-muted">{row.jobs.join(', ') || 'No payments yet'}</p>
            </div>
            <div className="text-right">
              <p className="money text-2xl">{formatMoney(row.totalPaid)}</p>
              <p className="text-xs font-bold uppercase">{row.needs1099 ? '1099 required' : 'Under $600'}</p>
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}

function Row({
  label,
  value,
  hint,
  tone,
}: {
  label: string
  value: string
  hint?: string
  tone?: 'good' | 'bad'
}) {
  return (
    <div className="flex items-end justify-between border-b border-rule py-3 last:border-b-0">
      <div>
        <p className="font-semibold">{label}</p>
        {hint ? <p className="text-sm text-muted">{hint}</p> : null}
      </div>
      <p className={`money text-3xl ${tone === 'good' ? 'text-good' : tone === 'bad' ? 'text-bad' : 'text-ink'}`}>
        {value}
      </p>
    </div>
  )
}

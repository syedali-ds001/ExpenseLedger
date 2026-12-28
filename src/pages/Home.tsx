import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getBusinessMoney, getJobMoney, rankJobsBestFirst, rankJobsWorstFirst } from '../../shared/calc.ts'
import { SpendBar } from '../components/SpendBar.tsx'
import { useAppState } from '../context/AppState.tsx'
import { formatMoney, formatSignedMoney, moneyClass } from '../lib/format.ts'

export function HomePage() {
  const state = useAppState()
  const [sort, setSort] = useState<'worst' | 'best'>('worst')
  const totals = getBusinessMoney(state)
  const jobs = useMemo(
    () => (sort === 'worst' ? rankJobsWorstFirst(state.jobs, state) : rankJobsBestFirst(state.jobs, state)),
    [sort, state],
  )

  return (
    <div>
      <div className="border-b border-rule pb-4">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Money screen</p>
        <h1 className="mt-1 text-2xl font-bold">Jobs ranked by profit</h1>
      </div>

      <div className="border-b border-rule sm:grid sm:grid-cols-3">
        <Total label="Net profit" value={formatSignedMoney(totals.netProfit)} tone={totals.netProfit} />
        <Total
          label={totals.budgetNet >= 0 ? 'Budget saved' : 'Budget lost'}
          value={formatSignedMoney(totals.budgetNet)}
          tone={totals.budgetNet}
        />
        <Total
          label="Tax / mileage deductions"
          value={formatMoney(totals.totalDeductions)}
          tone={0}
          hint={`${formatMoney(totals.mileageDeduction)} from mileage`}
        />
      </div>

      <div className="flex items-center justify-between border-b border-rule py-3">
        <p className="text-sm font-semibold text-muted">
          {sort === 'worst' ? 'Worst first' : 'Best first'}
        </p>
        <button
          type="button"
          className="min-h-11 border border-ink px-3 text-sm font-bold uppercase tracking-wide"
          onClick={() => setSort((current) => (current === 'worst' ? 'best' : 'worst'))}
        >
          Sort {sort === 'worst' ? 'best first' : 'worst first'}
        </button>
      </div>

      {jobs.length === 0 ? (
        <div className="py-10">
          <p className="font-semibold">No jobs yet.</p>
          <Link to="/settings" className="mt-2 inline-block font-semibold underline">
            Add a job in Setup
          </Link>
        </div>
      ) : (
        <div>
          {jobs.map((job) => {
            const money = getJobMoney(job, state)
            return (
              <Link key={job.id} to={`/jobs/${job.id}`} className="block border-b border-rule py-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold">{job.name}</p>
                    <p className="text-sm text-muted">{job.address}</p>
                  </div>
                  <p className={`money text-4xl leading-none ${moneyClass(money.netProfit)}`}>
                    {formatSignedMoney(money.netProfit)}
                  </p>
                </div>
                <div className="mt-3">
                  <SpendBar spend={money.actualSpend} contract={job.contractPrice} compact />
                </div>
                <p className={`mt-2 text-sm font-semibold ${money.budgetVariance >= 0 ? 'text-good' : 'text-bad'}`}>
                  {money.budgetVariance >= 0
                    ? `Saved ${formatMoney(money.budgetVariance)} vs budget`
                    : `Over budget by ${formatMoney(Math.abs(money.budgetVariance))}`}
                </p>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Total({
  label,
  value,
  tone,
  hint,
}: {
  label: string
  value: string
  tone: number
  hint?: string
}) {
  return (
    <div className="flex items-end justify-between gap-3 border-b border-rule py-3 last:border-b-0 sm:block sm:border-b-0 sm:border-r sm:px-3 sm:last:border-r-0">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-wide text-muted">{label}</p>
        {hint ? <p className="mt-1 text-xs text-muted sm:mt-1">{hint}</p> : null}
      </div>
      <p className={`money text-4xl leading-none sm:mt-1 sm:text-3xl ${tone === 0 ? 'text-ink' : moneyClass(tone)}`}>{value}</p>
    </div>
  )
}

import {
  budgetFor,
  categoryTotals,
  linesForSpace,
  periodRange,
  spacePeriod,
  spendLines,
  type PeriodKind,
} from '../../shared/calc.ts'
import type { AppState, SpaceFilter } from '../../shared/types.ts'
import { formatMoney, moneyClass } from '../lib/format.ts'

export function PeriodStatus({
  state,
  filter,
  period,
  onPeriod,
}: {
  state: AppState
  filter: SpaceFilter
  period: PeriodKind
  onPeriod: (next: PeriodKind) => void
}) {
  const range = periodRange(period)
  const lines = linesForSpace(spendLines(state), filter).filter(
    (line) => line.date >= range.start && line.date <= range.end,
  )
  const categories = categoryTotals(lines)
  const max = Math.max(...categories.map((row) => row.amount), 1)
  const home = spacePeriod(
    lines.filter((line) => line.space === 'home'),
    budgetFor(state.settings, 'home', period),
  )
  const office = spacePeriod(
    lines.filter((line) => line.space === 'office'),
    budgetFor(state.settings, 'office', period),
  )
  const projectSpent = lines
    .filter((line) => line.space === 'project')
    .reduce((total, line) => total + line.amount, 0)

  const focus = filter === 'home' ? home : filter === 'office' ? office : null

  return (
    <section className="border-b border-rule py-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{period === 'week' ? 'This week' : 'This month'}</h2>
        </div>
        <div className="grid grid-cols-2 border border-ink">
          <button
            type="button"
            className={`min-h-11 px-3 text-sm font-bold ${period === 'week' ? 'bg-ink text-white' : 'bg-sheet'}`}
            onClick={() => onPeriod('week')}
          >
            Weekly
          </button>
          <button
            type="button"
            className={`min-h-11 px-3 text-sm font-bold ${period === 'month' ? 'bg-ink text-white' : 'bg-sheet'}`}
            onClick={() => onPeriod('month')}
          >
            Monthly
          </button>
        </div>
      </div>

      {filter === 'projects' ? (
        <div className="mt-3">
          <p className="text-sm text-muted">Logged on projects</p>
          <p className="money text-4xl">{formatMoney(projectSpent)}</p>
        </div>
      ) : focus ? (
        <Variance spent={focus.spent} variance={focus.variance} budget={focus.budget} />
      ) : (
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <Mini label="Home" spent={home.spent} variance={home.variance} />
          <Mini label="Office" spent={office.spent} variance={office.variance} />
          <Mini label="Projects" spent={projectSpent} />
        </div>
      )}

      <div className="mt-4 space-y-2">
        {categories.length === 0 ? (
          <p className="text-sm text-muted">Nothing logged in this period yet.</p>
        ) : (
          categories.map((row) => (
            <div key={row.category}>
              <div className="mb-1 flex justify-between text-sm font-semibold">
                <span>{row.category}</span>
                <span className="money text-xl">{formatMoney(row.amount)}</span>
              </div>
              <div className="h-2 bg-[#eceae4]">
                <div className="h-full bg-ink" style={{ width: `${(row.amount / max) * 100}%` }} />
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  )
}

function Variance({ spent, variance, budget }: { spent: number; variance: number; budget: number }) {
  return (
    <div className="mt-3 flex items-end justify-between gap-3">
      <div>
        <p className="text-sm text-muted">Spent {formatMoney(spent)} of {formatMoney(budget)}</p>
        <p className={`money text-4xl ${moneyClass(variance)}`}>
          {variance >= 0 ? `Saved ${formatMoney(variance)}` : `Over by ${formatMoney(Math.abs(variance))}`}
        </p>
      </div>
    </div>
  )
}

function Mini({ label, spent, variance }: { label: string; spent: number; variance?: number }) {
  return (
    <div className="border border-rule px-3 py-2">
      <p className="text-[11px] font-bold uppercase tracking-wide text-muted">{label}</p>
      <p className="money text-3xl">{formatMoney(spent)}</p>
      {variance === undefined ? (
        <p className="text-xs text-muted">Logged on jobs</p>
      ) : (
        <p className={`text-sm font-semibold ${moneyClass(variance)}`}>
          {variance >= 0 ? `Saved ${formatMoney(variance)}` : `Over by ${formatMoney(Math.abs(variance))}`}
        </p>
      )}
    </div>
  )
}

import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getJobMoney, linesForSpace, rankJobsBestFirst, rankJobsWorstFirst, spendLines } from '../../shared/calc.ts'
import { PeriodStatus } from '../components/PeriodStatus.tsx'
import { useSpaceFilter } from '../components/SpaceSwitcher.tsx'
import { SpendBar } from '../components/SpendBar.tsx'
import { useAppState } from '../context/AppState.tsx'
import { formatDate, formatMoney, formatSignedMoney, moneyClass } from '../lib/format.ts'
import type { PeriodKind } from '../../shared/calc.ts'

export function HomePage() {
  const state = useAppState()
  const [space] = useSpaceFilter()
  const [params, setParams] = useSearchParams()
  const period: PeriodKind = params.get('period') === 'month' ? 'month' : 'week'
  const [sort, setSort] = useState<'worst' | 'best'>('worst')

  function setPeriod(next: PeriodKind) {
    const updated = new URLSearchParams(params)
    updated.set('period', next)
    if (!updated.get('space')) updated.set('space', space)
    setParams(updated, { replace: true })
  }

  const jobs = useMemo(
    () => (sort === 'worst' ? rankJobsWorstFirst(state.jobs, state) : rankJobsBestFirst(state.jobs, state)),
    [sort, state],
  )
  const recent = linesForSpace(spendLines(state), space).slice(0, 6)
  const showProjects = space === 'all' || space === 'projects'
  const showRecent = space !== 'projects'

  const titles: Record<typeof space, string> = {
    all: 'Everything in one place',
    projects: 'Projects, ranked by profit',
    home: 'Home spending',
    office: 'Office spending',
  }

  return (
    <div>
      <div className="border-b border-rule pb-4">
        <h1 className="text-2xl font-bold">{titles[space]}</h1>
      </div>

      <PeriodStatus state={state} filter={space} period={period} onPeriod={setPeriod} />

      {showProjects ? (
        <section className="border-b border-rule">
          <div className="flex items-center justify-between py-3">
            <p className="text-sm font-semibold text-muted">{sort === 'worst' ? 'Worst first' : 'Best first'}</p>
            <button
              type="button"
              className="min-h-11 border border-ink px-3 text-sm font-bold uppercase tracking-wide"
              onClick={() => setSort((current) => (current === 'worst' ? 'best' : 'worst'))}
            >
              Sort {sort === 'worst' ? 'best first' : 'worst first'}
            </button>
          </div>
          {jobs.map((job) => {
            const money = getJobMoney(job, state)
            return (
              <Link key={job.id} to={`/jobs/${job.id}`} className="block border-t border-rule py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-lg font-bold">{job.name}</p>
                    <p className="text-sm text-muted">{job.address}</p>
                  </div>
                  <p className={`money shrink-0 text-4xl leading-none ${moneyClass(money.netProfit)}`}>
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
        </section>
      ) : null}

      {showRecent ? (
        <section className="py-4">
          <h2 className="text-sm font-bold uppercase tracking-wide">Recent</h2>
          {recent.length === 0 ? <p className="mt-2 text-muted">No expenses here yet.</p> : null}
          {recent.map((line) => (
            <div key={line.id} className="flex items-start justify-between gap-3 border-b border-rule py-3">
              <div className="min-w-0">
                <p className="font-bold">{line.label}</p>
                <p className="text-sm text-muted">
                  {line.detail} · {line.category} · {formatDate(line.date)}
                </p>
              </div>
              <p className="money text-2xl">{formatMoney(line.amount)}</p>
            </div>
          ))}
          <p className="mt-3 text-xs text-muted">Recent includes the whole ledger, not only this {period}.</p>
        </section>
      ) : null}
    </div>
  )
}

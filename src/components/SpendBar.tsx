import { spendBarLayout } from '../../shared/calc.ts'
import { formatMoney } from '../lib/format.ts'

export function SpendBar({
  spend,
  contract,
  compact = false,
}: {
  spend: number
  contract: number
  compact?: boolean
}) {
  const layout = spendBarLayout(spend, contract)

  return (
    <div>
      <div className={`relative ${compact ? 'h-3' : 'h-4'} w-full bg-[#eceae4]`}>
        <div
          className="absolute inset-y-0 left-0 bg-ink"
          style={{ width: `${layout.fillPct}%` }}
        />
        {layout.overContract ? (
          <div
            className="absolute inset-y-0 bg-bad"
            style={{ left: `${layout.contractPct}%`, width: `${layout.overflowPct}%` }}
          />
        ) : null}
        <div
          className="absolute inset-y-[-3px] w-[2px] bg-ink"
          style={{ left: `${layout.contractPct}%` }}
          title="Contract line"
        />
      </div>
      <div className="mt-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-muted">
        <span>Spent {formatMoney(spend)}</span>
        <span>Contract {formatMoney(contract)}</span>
      </div>
    </div>
  )
}

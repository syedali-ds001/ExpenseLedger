import { getBusinessMoney, getJobMoney, getSubcontractorTotals } from '../../shared/calc.ts'
import type { AppState } from '../../shared/types.ts'

function escapeCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`
  return value
}

function toCsv(rows: string[][]): string {
  return `${rows.map((row) => row.map(escapeCell).join(',')).join('\n')}\n`
}

export function downloadCsv(filename: string, rows: string[][]): void {
  const blob = new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function jobProfitExpenseRows(state: AppState): string[][] {
  const rows: string[][] = [
    [
      'Job',
      'Site Address',
      'Contract Price',
      'Cost Budget',
      'Actual Spend',
      'Budget Savings',
      'Net Profit',
    ],
  ]

  for (const job of state.jobs) {
    const money = getJobMoney(job, state)
    rows.push([
      job.name,
      job.address,
      job.contractPrice.toFixed(2),
      job.costBudget.toFixed(2),
      money.actualSpend.toFixed(2),
      money.budgetVariance.toFixed(2),
      money.netProfit.toFixed(2),
    ])
  }

  rows.push([])
  rows.push(['Date', 'Space', 'Job or Place', 'Site Address', 'Type', 'Payee', 'Category', 'Amount', 'Notes'])

  const jobsById = new Map(state.jobs.map((job) => [job.id, job]))
  const workersById = new Map(state.workers.map((worker) => [worker.id, worker]))

  for (const purchase of state.purchases) {
    const job = purchase.jobId ? jobsById.get(purchase.jobId) : undefined
    const place = purchase.space === 'home' ? 'Home' : purchase.space === 'office' ? 'Office' : (job?.name ?? '')
    rows.push([
      purchase.date,
      purchase.space,
      place,
      job?.address ?? '',
      'Receipt',
      purchase.store,
      purchase.category,
      purchase.amount.toFixed(2),
      purchase.notes,
    ])
  }

  for (const payment of state.cashPayments) {
    const job = jobsById.get(payment.jobId)
    const worker = workersById.get(payment.workerId)
    rows.push([
      payment.date,
      'project',
      job?.name ?? '',
      job?.address ?? '',
      worker?.kind === 'subcontractor' ? 'Subcontractor' : 'Cash / Labor',
      worker?.name ?? '',
      'Labor / Salaries',
      payment.amount.toFixed(2),
      payment.notes,
    ])
  }

  return rows
}

export function mileageLogRows(state: AppState): string[][] {
  const jobsById = new Map(state.jobs.map((job) => [job.id, job]))
  const rate = state.settings.mileageRate
  const rows: string[][] = [
    ['Date', 'Job', 'Job Site Address', 'Miles', 'Rate', 'Deduction'],
  ]
  for (const trip of [...state.mileage].sort((a, b) => a.date.localeCompare(b.date))) {
    const job = jobsById.get(trip.jobId)
    rows.push([
      trip.date,
      job?.name ?? '',
      trip.address || job?.address || '',
      trip.miles.toFixed(1),
      rate.toFixed(2),
      (trip.miles * rate).toFixed(2),
    ])
  }
  return rows
}

export function form1099Rows(state: AppState): string[][] {
  const rows: string[][] = [['Worker / Sub', 'Jobs', 'Total Paid', '1099 Required']]
  for (const row of getSubcontractorTotals(state)) {
    rows.push([
      row.worker.name,
      row.jobs.join('; '),
      row.totalPaid.toFixed(2),
      row.needs1099 ? 'Yes' : 'No',
    ])
  }
  const totals = getBusinessMoney(state)
  rows.push([])
  rows.push(['Mileage miles', totals.mileageMiles.toFixed(1)])
  rows.push(['Mileage deduction', totals.mileageDeduction.toFixed(2)])
  return rows
}

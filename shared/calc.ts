import type {
  AppState,
  CashPayment,
  Job,
  MileageTrip,
  Purchase,
  PurchaseCategory,
  Settings,
  Space,
  SpaceFilter,
  Worker,
} from './types.ts'
import { PURCHASE_CATEGORIES } from './types.ts'

export const IRS_1099_THRESHOLD = 600

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function sumMoney(values: number[]): number {
  return roundMoney(values.reduce((total, value) => total + value, 0))
}

export interface JobMoney {
  receiptSpend: number
  cashSpend: number
  actualSpend: number
  miles: number
  mileageDeduction: number
  budgetVariance: number
  netProfit: number
  profitMargin: number
  overContract: boolean
  overBudget: boolean
}

export interface BusinessMoney {
  contractRevenue: number
  totalSpend: number
  netProfit: number
  budgetSaved: number
  budgetLost: number
  budgetNet: number
  receiptAndCashDeductions: number
  mileageMiles: number
  mileageDeduction: number
  totalDeductions: number
  estimatedTaxSavings: number
}

export function jobPurchases(purchases: Purchase[], jobId: string): Purchase[] {
  return purchases.filter((item) => item.space === 'project' && item.jobId === jobId)
}

export function jobCash(payments: CashPayment[], jobId: string): CashPayment[] {
  return payments.filter((item) => item.jobId === jobId)
}

export function jobMileage(trips: MileageTrip[], jobId: string): MileageTrip[] {
  return trips.filter((item) => item.jobId === jobId)
}

export function getJobMoney(
  job: Job,
  state: Pick<AppState, 'purchases' | 'cashPayments' | 'mileage' | 'settings'>,
): JobMoney {
  const receiptSpend = sumMoney(jobPurchases(state.purchases, job.id).map((item) => item.amount))
  const cashSpend = sumMoney(jobCash(state.cashPayments, job.id).map((item) => item.amount))
  const actualSpend = roundMoney(receiptSpend + cashSpend)
  const miles = roundMoney(jobMileage(state.mileage, job.id).reduce((total, trip) => total + trip.miles, 0))
  const mileageDeduction = roundMoney(miles * state.settings.mileageRate)
  const budgetVariance = roundMoney(job.costBudget - actualSpend)
  const netProfit = roundMoney(job.contractPrice - actualSpend)
  const profitMargin =
    job.contractPrice === 0 ? 0 : roundMoney((netProfit / job.contractPrice) * 100)

  return {
    receiptSpend,
    cashSpend,
    actualSpend,
    miles,
    mileageDeduction,
    budgetVariance,
    netProfit,
    profitMargin,
    overContract: actualSpend > job.contractPrice,
    overBudget: actualSpend > job.costBudget,
  }
}

export function getBusinessMoney(state: AppState): BusinessMoney {
  let contractRevenue = 0
  let totalSpend = 0
  let budgetSaved = 0
  let budgetLost = 0

  for (const job of state.jobs) {
    const money = getJobMoney(job, state)
    contractRevenue += job.contractPrice
    totalSpend += money.actualSpend
    if (money.budgetVariance >= 0) budgetSaved += money.budgetVariance
    else budgetLost += Math.abs(money.budgetVariance)
  }

  contractRevenue = roundMoney(contractRevenue)
  totalSpend = roundMoney(totalSpend)
  budgetSaved = roundMoney(budgetSaved)
  budgetLost = roundMoney(budgetLost)

  const receiptAndCashDeductions = roundMoney(
    sumMoney(state.purchases.filter((item) => item.space !== 'home').map((item) => item.amount)) +
      sumMoney(state.cashPayments.map((item) => item.amount)),
  )
  const mileageMiles = roundMoney(state.mileage.reduce((total, trip) => total + trip.miles, 0))
  const mileageDeduction = roundMoney(mileageMiles * state.settings.mileageRate)
  const totalDeductions = roundMoney(receiptAndCashDeductions + mileageDeduction)
  const estimatedTaxSavings = roundMoney(totalDeductions * (state.settings.taxRate / 100))

  return {
    contractRevenue,
    totalSpend,
    netProfit: roundMoney(contractRevenue - totalSpend),
    budgetSaved,
    budgetLost,
    budgetNet: roundMoney(budgetSaved - budgetLost),
    receiptAndCashDeductions,
    mileageMiles,
    mileageDeduction,
    totalDeductions,
    estimatedTaxSavings,
  }
}

export function rankJobsWorstFirst(jobs: Job[], state: AppState): Job[] {
  return [...jobs].sort((a, b) => {
    const profitA = getJobMoney(a, state).netProfit
    const profitB = getJobMoney(b, state).netProfit
    if (profitA !== profitB) return profitA - profitB
    return a.name.localeCompare(b.name)
  })
}

export function rankJobsBestFirst(jobs: Job[], state: AppState): Job[] {
  return [...jobs].sort((a, b) => {
    const profitA = getJobMoney(a, state).netProfit
    const profitB = getJobMoney(b, state).netProfit
    if (profitA !== profitB) return profitB - profitA
    return a.name.localeCompare(b.name)
  })
}

export interface SubcontractorTotal {
  worker: Worker
  totalPaid: number
  needs1099: boolean
  jobs: string[]
}

export function getSubcontractorTotals(state: AppState): SubcontractorTotal[] {
  return state.workers
    .filter((worker) => worker.kind === 'subcontractor')
    .map((worker) => {
      const payments = state.cashPayments.filter((payment) => payment.workerId === worker.id)
      const totalPaid = sumMoney(payments.map((payment) => payment.amount))
      const jobIds = [...new Set(payments.map((payment) => payment.jobId))]
      const jobs = jobIds
        .map((id) => state.jobs.find((job) => job.id === id)?.name)
        .filter((name): name is string => Boolean(name))
      return {
        worker,
        totalPaid,
        needs1099: totalPaid >= IRS_1099_THRESHOLD,
        jobs,
      }
    })
    .sort((a, b) => b.totalPaid - a.totalPaid)
}

export type PeriodKind = 'week' | 'month'

export interface PeriodRange {
  start: string
  end: string
  label: string
}

export interface SpendLine {
  id: string
  date: string
  amount: number
  category: PurchaseCategory
  label: string
  detail: string
  space: Space
  jobId: string | null
}

export interface CategoryTotal {
  category: PurchaseCategory
  amount: number
}

export interface SpacePeriod {
  spent: number
  budget: number
  variance: number
}

export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function periodRange(kind: PeriodKind, today = new Date()): PeriodRange {
  const end = toIsoDate(today)
  if (kind === 'month') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1)
    return {
      start: toIsoDate(start),
      end,
      label: today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    }
  }
  const start = new Date(today)
  const weekday = start.getDay()
  const mondayOffset = weekday === 0 ? 6 : weekday - 1
  start.setDate(start.getDate() - mondayOffset)
  return { start: toIsoDate(start), end, label: 'This week' }
}

export function inPeriod(date: string, range: PeriodRange): boolean {
  return date >= range.start && date <= range.end
}

export function spendLines(state: AppState): SpendLine[] {
  const jobs = new Map(state.jobs.map((job) => [job.id, job.name]))
  const workers = new Map(state.workers.map((worker) => [worker.id, worker.name]))
  const purchases = state.purchases.map((item) => ({
    id: item.id,
    date: item.date,
    amount: item.amount,
    category: item.category,
    label: item.store,
    detail: item.space === 'project' ? (jobs.get(item.jobId ?? '') ?? 'Project') : item.space === 'home' ? 'Home' : 'Office',
    space: item.space,
    jobId: item.jobId,
  }))
  const cash = state.cashPayments.map((item) => ({
    id: item.id,
    date: item.date,
    amount: item.amount,
    category: 'Labor / Salaries' as const,
    label: workers.get(item.workerId) ?? 'Crew',
    detail: jobs.get(item.jobId) ?? 'Project',
    space: 'project' as const,
    jobId: item.jobId,
  }))
  return [...purchases, ...cash].sort((a, b) => b.date.localeCompare(a.date) || b.label.localeCompare(a.label))
}

export function linesForSpace(lines: SpendLine[], filter: SpaceFilter): SpendLine[] {
  if (filter === 'all') return lines
  if (filter === 'projects') return lines.filter((line) => line.space === 'project')
  return lines.filter((line) => line.space === filter)
}

export function categoryTotals(lines: SpendLine[]): CategoryTotal[] {
  return PURCHASE_CATEGORIES.map((category) => ({
    category,
    amount: sumMoney(lines.filter((line) => line.category === category).map((line) => line.amount)),
  })).filter((row) => row.amount > 0)
}

export function budgetFor(settings: Settings, space: 'home' | 'office', kind: PeriodKind): number {
  if (space === 'home') return kind === 'week' ? settings.homeWeeklyBudget : settings.homeMonthlyBudget
  return kind === 'week' ? settings.officeWeeklyBudget : settings.officeMonthlyBudget
}

export function spacePeriod(lines: SpendLine[], budget: number): SpacePeriod {
  const spent = sumMoney(lines.map((line) => line.amount))
  return { spent, budget, variance: roundMoney(budget - spent) }
}

export function spendBarLayout(spend: number, contract: number): {
  fillPct: number
  overflowPct: number
  contractPct: number
  overContract: boolean
} {
  const contractPct = 76
  if (contract <= 0) {
    return {
      fillPct: spend > 0 ? 100 : 0,
      overflowPct: spend > 0 ? 24 : 0,
      contractPct,
      overContract: spend > 0,
    }
  }
  if (spend <= contract) {
    return {
      fillPct: Math.max(0, (spend / contract) * contractPct),
      overflowPct: 0,
      contractPct,
      overContract: false,
    }
  }
  const overflowRatio = Math.min((spend - contract) / contract, 0.28) / 0.28
  return {
    fillPct: contractPct,
    overflowPct: Math.max(6, overflowRatio * (100 - contractPct)),
    contractPct,
    overContract: true,
  }
}

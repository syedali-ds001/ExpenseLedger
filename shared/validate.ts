import {
  PURCHASE_CATEGORIES,
  SPACES,
  WORKER_KINDS,
  type CashPaymentInput,
  type JobInput,
  type MileageInput,
  type PurchaseCategory,
  type PurchaseInput,
  type Space,
  type WorkerInput,
  type WorkerKind,
  type Settings,
} from './types.ts'

export function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function asNumber(value: unknown): number {
  if (typeof value === 'number') return value
  if (typeof value === 'string' && value.trim() !== '') return Number(value)
  return Number.NaN
}

export function parseJobInput(body: Record<string, unknown>): JobInput | string {
  const name = asString(body.name)
  const address = asString(body.address)
  const contractPrice = asNumber(body.contractPrice)
  const costBudget = asNumber(body.costBudget)

  if (!name) return 'Job name is required.'
  if (!address) return 'Site address is required.'
  if (!Number.isFinite(contractPrice) || contractPrice < 0) {
    return 'Contract price must be a valid amount.'
  }
  if (!Number.isFinite(costBudget) || costBudget < 0) {
    return 'Cost budget must be a valid amount.'
  }

  return {
    name,
    address,
    contractPrice: round2(contractPrice),
    costBudget: round2(costBudget),
  }
}

export function parseWorkerInput(body: Record<string, unknown>): WorkerInput | string {
  const name = asString(body.name)
  const kind = asString(body.kind) as WorkerKind
  if (!name) return 'Worker name is required.'
  if (!WORKER_KINDS.includes(kind)) return 'Choose crew or subcontractor.'
  return { name, kind }
}

export function parsePurchaseInput(body: Record<string, unknown>): PurchaseInput | string {
  const space = (asString(body.space) || 'project') as Space
  const jobId = asString(body.jobId)
  const store = asString(body.store)
  const date = asString(body.date)
  const amount = asNumber(body.amount)
  const category = asString(body.category) as PurchaseCategory
  const notes = asString(body.notes)

  if (!SPACES.includes(space)) return 'Choose Home, Office, or a project.'
  if (space === 'project' && !jobId) return 'Pick a project for this receipt.'
  if (!store) return 'Store is required.'
  if (!date) return 'Date is required.'
  if (!Number.isFinite(amount) || amount <= 0) return 'Enter an amount greater than zero.'
  if (!PURCHASE_CATEGORIES.includes(category)) return 'Choose a valid category.'

  return {
    space,
    jobId: space === 'project' ? jobId : null,
    store,
    date,
    amount: round2(amount),
    category,
    notes,
  }
}

export function parseCashInput(body: Record<string, unknown>): CashPaymentInput | string {
  const jobId = asString(body.jobId)
  const workerId = asString(body.workerId)
  const amount = asNumber(body.amount)
  const date = asString(body.date)
  const notes = asString(body.notes)

  if (!jobId) return 'Pick a job for this payment.'
  if (!workerId) return 'Pick a worker or subcontractor.'
  if (!Number.isFinite(amount) || amount <= 0) return 'Enter an amount greater than zero.'
  if (!date) return 'Date is required.'

  return { jobId, workerId, amount: round2(amount), date, notes }
}

export function parseMileageInput(body: Record<string, unknown>): MileageInput | string {
  const jobId = asString(body.jobId)
  const date = asString(body.date)
  const miles = asNumber(body.miles)
  const address = asString(body.address)

  if (!jobId) return 'Pick a job for this trip.'
  if (!date) return 'Date is required.'
  if (!Number.isFinite(miles) || miles <= 0) return 'Enter miles greater than zero.'

  return { jobId, date, miles: round2(miles), address }
}

export function parseSettings(body: Record<string, unknown>): Settings | string {
  const businessName = asString(body.businessName)
  const taxRate = asNumber(body.taxRate)
  const mileageRate = asNumber(body.mileageRate)
  const homeWeeklyBudget = asNumber(body.homeWeeklyBudget)
  const homeMonthlyBudget = asNumber(body.homeMonthlyBudget)
  const officeWeeklyBudget = asNumber(body.officeWeeklyBudget)
  const officeMonthlyBudget = asNumber(body.officeMonthlyBudget)
  if (!businessName) return 'Name is required.'
  if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 60) {
    return 'Tax rate must be between 0 and 60.'
  }
  if (!Number.isFinite(mileageRate) || mileageRate < 0 || mileageRate > 5) {
    return 'Mileage rate must be between 0 and 5.'
  }
  const budgets = [homeWeeklyBudget, homeMonthlyBudget, officeWeeklyBudget, officeMonthlyBudget]
  if (budgets.some((value) => !Number.isFinite(value) || value < 0)) {
    return 'Budgets must be zero or more.'
  }
  return {
    businessName,
    taxRate: Math.round(taxRate * 10) / 10,
    mileageRate: Math.round(mileageRate * 1000) / 1000,
    homeWeeklyBudget: Math.round(homeWeeklyBudget * 100) / 100,
    homeMonthlyBudget: Math.round(homeMonthlyBudget * 100) / 100,
    officeWeeklyBudget: Math.round(officeWeeklyBudget * 100) / 100,
    officeMonthlyBudget: Math.round(officeMonthlyBudget * 100) / 100,
  }
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

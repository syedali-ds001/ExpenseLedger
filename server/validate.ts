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
} from '../shared/types.ts'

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

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export const SPACES = ['project', 'home', 'office'] as const
export type Space = (typeof SPACES)[number]

export const SPACE_FILTERS = ['all', 'projects', 'home', 'office'] as const
export type SpaceFilter = (typeof SPACE_FILTERS)[number]

export const PURCHASE_CATEGORIES = [
  'Materials',
  'Labor / Salaries',
  'Gas / Fuel',
  'Groceries',
  'Utilities & Rent',
  'Office Supplies',
  'Equipment',
  'Meals & Other',
] as const
export type PurchaseCategory = (typeof PURCHASE_CATEGORIES)[number]

export const WORKER_KINDS = ['crew', 'subcontractor'] as const
export type WorkerKind = (typeof WORKER_KINDS)[number]

export interface Job {
  id: string
  name: string
  address: string
  contractPrice: number
  costBudget: number
  createdAt: string
  updatedAt: string
}

export interface Worker {
  id: string
  name: string
  kind: WorkerKind
  createdAt: string
  updatedAt: string
}

export interface Purchase {
  id: string
  space: Space
  jobId: string | null
  store: string
  date: string
  amount: number
  category: PurchaseCategory
  notes: string
  receiptFileId: string | null
  createdAt: string
  updatedAt: string
}

export interface CashPayment {
  id: string
  jobId: string
  workerId: string
  amount: number
  date: string
  notes: string
  createdAt: string
  updatedAt: string
}

export interface MileageTrip {
  id: string
  jobId: string
  date: string
  miles: number
  address: string
  createdAt: string
  updatedAt: string
}

export interface Settings {
  businessName: string
  taxRate: number
  mileageRate: number
  homeWeeklyBudget: number
  homeMonthlyBudget: number
  officeWeeklyBudget: number
  officeMonthlyBudget: number
}

export interface ReceiptFileMeta {
  id: string
  mimeType: string
  originalName: string
}

export interface AppState {
  jobs: Job[]
  workers: Worker[]
  purchases: Purchase[]
  cashPayments: CashPayment[]
  mileage: MileageTrip[]
  settings: Settings
}

export interface JobInput {
  name: string
  address: string
  contractPrice: number
  costBudget: number
}

export interface WorkerInput {
  name: string
  kind: WorkerKind
}

export interface PurchaseInput {
  space: Space
  jobId: string | null
  store: string
  date: string
  amount: number
  category: PurchaseCategory
  notes?: string
}

export interface CashPaymentInput {
  jobId: string
  workerId: string
  amount: number
  date: string
  notes?: string
}

export interface MileageInput {
  jobId: string
  date: string
  miles: number
  address?: string
}

export function defaultSettings(): Settings {
  return {
    businessName: 'My Ledger',
    taxRate: 25,
    mileageRate: 0.7,
    homeWeeklyBudget: 200,
    homeMonthlyBudget: 900,
    officeWeeklyBudget: 80,
    officeMonthlyBudget: 2000,
  }
}

export const PURCHASE_CATEGORIES = [
  'Materials',
  'Labor',
  'Subcontractors',
  'Equipment',
  'Fuel & Travel',
  'Permits & Other',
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
  jobId: string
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
  jobId: string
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

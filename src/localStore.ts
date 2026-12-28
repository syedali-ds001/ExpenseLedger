import { createSeedBundle, emptyState, SCHEMA_VERSION } from '../shared/seed.ts'
import type {
  AppState,
  CashPayment,
  CashPaymentInput,
  Job,
  JobInput,
  MileageInput,
  MileageTrip,
  Purchase,
  PurchaseInput,
  ReceiptFileMeta,
  Settings,
  Worker,
  WorkerInput,
} from '../shared/types.ts'
import {
  parseCashInput,
  parseJobInput,
  parseMileageInput,
  parsePurchaseInput,
  parseSettings,
  parseWorkerInput,
} from '../shared/validate.ts'

const STORAGE_KEY = 'ledgersnap.v3'

interface StoredReceipt extends ReceiptFileMeta {
  dataUrl: string
}

interface StoredState extends AppState {
  schemaVersion: number
  receipts: StoredReceipt[]
}

let memory: StoredState | null = null

export function readStateSync(): AppState {
  return publicState(load())
}

export function receiptDataUrl(id: string): string {
  const receipt = load().receipts.find((item) => item.id === id)
  return receipt?.dataUrl ?? ''
}

export async function fetchState(): Promise<AppState> {
  return publicState(load())
}

export async function createJob(input: JobInput): Promise<AppState> {
  const parsed = parseJobInput(input as unknown as Record<string, unknown>)
  if (typeof parsed === 'string') throw new Error(parsed)
  return commit((store) => {
    const stamp = nowIso()
    const job: Job = { id: crypto.randomUUID(), ...parsed, createdAt: stamp, updatedAt: stamp }
    store.jobs.unshift(job)
  })
}

export async function updateJob(id: string, input: JobInput): Promise<AppState> {
  const parsed = parseJobInput(input as unknown as Record<string, unknown>)
  if (typeof parsed === 'string') throw new Error(parsed)
  const store = load()
  if (!store.jobs.some((job) => job.id === id)) throw new Error('Job not found.')
  return commit((current) => {
    current.jobs = current.jobs.map((job) =>
      job.id === id ? { ...job, ...parsed, updatedAt: nowIso() } : job,
    )
    current.mileage = current.mileage.map((trip) =>
      trip.jobId === id ? { ...trip, address: parsed.address, updatedAt: nowIso() } : trip,
    )
  })
}

export async function deleteJob(id: string): Promise<AppState> {
  const store = load()
  if (!store.jobs.some((job) => job.id === id)) throw new Error('Job not found.')
  return commit((current) => {
    const doomed = current.purchases.filter((item) => item.jobId === id)
    for (const purchase of doomed) dropReceipt(current, purchase.receiptFileId)
    current.purchases = current.purchases.filter((item) => item.jobId !== id)
    current.cashPayments = current.cashPayments.filter((item) => item.jobId !== id)
    current.mileage = current.mileage.filter((item) => item.jobId !== id)
    current.jobs = current.jobs.filter((job) => job.id !== id)
  })
}

export async function createWorker(input: WorkerInput): Promise<AppState> {
  const parsed = parseWorkerInput(input as unknown as Record<string, unknown>)
  if (typeof parsed === 'string') throw new Error(parsed)
  return commit((store) => {
    const stamp = nowIso()
    const worker: Worker = { id: crypto.randomUUID(), ...parsed, createdAt: stamp, updatedAt: stamp }
    store.workers.push(worker)
  })
}

export async function updateWorker(id: string, input: WorkerInput): Promise<AppState> {
  const parsed = parseWorkerInput(input as unknown as Record<string, unknown>)
  if (typeof parsed === 'string') throw new Error(parsed)
  const store = load()
  if (!store.workers.some((worker) => worker.id === id)) throw new Error('Worker not found.')
  return commit((current) => {
    current.workers = current.workers.map((worker) =>
      worker.id === id ? { ...worker, ...parsed, updatedAt: nowIso() } : worker,
    )
  })
}

export async function deleteWorker(id: string): Promise<AppState> {
  const store = load()
  if (!store.workers.some((worker) => worker.id === id)) throw new Error('Worker not found.')
  if (store.cashPayments.some((payment) => payment.workerId === id)) {
    throw new Error('This worker still has payments on the ledger.')
  }
  return commit((current) => {
    current.workers = current.workers.filter((worker) => worker.id !== id)
  })
}

export async function createPurchase(input: PurchaseInput, receipt?: File | null): Promise<AppState> {
  const parsed = parsePurchaseInput({ ...input, notes: input.notes ?? '' })
  if (typeof parsed === 'string') throw new Error(parsed)
  const store = load()
  if (parsed.space === 'project' && !store.jobs.some((job) => job.id === parsed.jobId)) {
    throw new Error('That project no longer exists.')
  }
  const receiptFileId = await attachReceipt(store, receipt)
  return commit((current) => {
    const stamp = nowIso()
    const purchase: Purchase = {
      id: crypto.randomUUID(),
      space: parsed.space,
      jobId: parsed.jobId,
      store: parsed.store,
      date: parsed.date,
      amount: parsed.amount,
      category: parsed.category,
      notes: parsed.notes ?? '',
      receiptFileId,
      createdAt: stamp,
      updatedAt: stamp,
    }
    current.purchases.unshift(purchase)
  })
}

export async function updatePurchase(
  id: string,
  input: PurchaseInput,
  receipt?: File | null,
  removeReceipt?: boolean,
): Promise<AppState> {
  const parsed = parsePurchaseInput({ ...input, notes: input.notes ?? '' })
  if (typeof parsed === 'string') throw new Error(parsed)
  const store = load()
  const existing = store.purchases.find((item) => item.id === id)
  if (!existing) throw new Error('Receipt not found.')
  if (parsed.space === 'project' && !store.jobs.some((job) => job.id === parsed.jobId)) {
    throw new Error('That project no longer exists.')
  }
  let nextReceiptId = existing.receiptFileId
  if ((removeReceipt || receipt) && nextReceiptId) {
    dropReceipt(store, nextReceiptId)
    nextReceiptId = null
  }
  if (receipt) nextReceiptId = await attachReceipt(store, receipt)
  return commit((current) => {
    const purchase = current.purchases.find((item) => item.id === id)
    if (!purchase) return
    purchase.space = parsed.space
    purchase.jobId = parsed.jobId
    purchase.store = parsed.store
    purchase.date = parsed.date
    purchase.amount = parsed.amount
    purchase.category = parsed.category
    purchase.notes = parsed.notes ?? ''
    purchase.receiptFileId = nextReceiptId
    purchase.updatedAt = nowIso()
  })
}

export async function deletePurchase(id: string): Promise<AppState> {
  const store = load()
  const purchase = store.purchases.find((item) => item.id === id)
  if (!purchase) throw new Error('Receipt not found.')
  return commit((current) => {
    const target = current.purchases.find((item) => item.id === id)
    if (target) dropReceipt(current, target.receiptFileId)
    current.purchases = current.purchases.filter((item) => item.id !== id)
  })
}

export async function createCash(input: CashPaymentInput): Promise<AppState> {
  const parsed = parseCashInput({ ...input, notes: input.notes ?? '' })
  if (typeof parsed === 'string') throw new Error(parsed)
  const store = load()
  if (!store.jobs.some((job) => job.id === parsed.jobId)) throw new Error('That job no longer exists.')
  if (!store.workers.some((worker) => worker.id === parsed.workerId)) {
    throw new Error('That worker no longer exists.')
  }
  return commit((current) => {
    const stamp = nowIso()
    const payment: CashPayment = {
      id: crypto.randomUUID(),
      ...parsed,
      notes: parsed.notes ?? '',
      createdAt: stamp,
      updatedAt: stamp,
    }
    current.cashPayments.unshift(payment)
  })
}

export async function updateCash(id: string, input: CashPaymentInput): Promise<AppState> {
  const parsed = parseCashInput({ ...input, notes: input.notes ?? '' })
  if (typeof parsed === 'string') throw new Error(parsed)
  const store = load()
  if (!store.cashPayments.some((item) => item.id === id)) throw new Error('Payment not found.')
  return commit((current) => {
    current.cashPayments = current.cashPayments.map((payment) =>
      payment.id === id ? { ...payment, ...parsed, notes: parsed.notes ?? '', updatedAt: nowIso() } : payment,
    )
  })
}

export async function deleteCash(id: string): Promise<AppState> {
  const store = load()
  if (!store.cashPayments.some((item) => item.id === id)) throw new Error('Payment not found.')
  return commit((current) => {
    current.cashPayments = current.cashPayments.filter((item) => item.id !== id)
  })
}

export async function createMileage(input: MileageInput): Promise<AppState> {
  const parsed = parseMileageInput(input as unknown as Record<string, unknown>)
  if (typeof parsed === 'string') throw new Error(parsed)
  const store = load()
  const job = store.jobs.find((item) => item.id === parsed.jobId)
  if (!job) throw new Error('That job no longer exists.')
  return commit((current) => {
    const stamp = nowIso()
    const trip: MileageTrip = {
      id: crypto.randomUUID(),
      jobId: parsed.jobId,
      date: parsed.date,
      miles: parsed.miles,
      address: parsed.address || job.address,
      createdAt: stamp,
      updatedAt: stamp,
    }
    current.mileage.unshift(trip)
  })
}

export async function updateMileage(id: string, input: MileageInput): Promise<AppState> {
  const parsed = parseMileageInput(input as unknown as Record<string, unknown>)
  if (typeof parsed === 'string') throw new Error(parsed)
  const store = load()
  const job = store.jobs.find((item) => item.id === parsed.jobId)
  if (!store.mileage.some((item) => item.id === id)) throw new Error('Trip not found.')
  if (!job) throw new Error('That job no longer exists.')
  return commit((current) => {
    current.mileage = current.mileage.map((trip) =>
      trip.id === id
        ? {
            ...trip,
            jobId: parsed.jobId,
            date: parsed.date,
            miles: parsed.miles,
            address: parsed.address || job.address,
            updatedAt: nowIso(),
          }
        : trip,
    )
  })
}

export async function deleteMileage(id: string): Promise<AppState> {
  const store = load()
  if (!store.mileage.some((item) => item.id === id)) throw new Error('Trip not found.')
  return commit((current) => {
    current.mileage = current.mileage.filter((item) => item.id !== id)
  })
}

export async function updateSettings(settings: Settings): Promise<AppState> {
  const parsed = parseSettings(settings as unknown as Record<string, unknown>)
  if (typeof parsed === 'string') throw new Error(parsed)
  return commit((current) => {
    current.settings = parsed
  })
}

export async function resetDemoData(): Promise<AppState> {
  memory = seedStored()
  persist(memory, false)
  return publicState(memory)
}

export async function clearAllData(): Promise<AppState> {
  const current = load()
  const cleared: StoredState = {
    schemaVersion: SCHEMA_VERSION,
    jobs: [],
    workers: current.workers,
    purchases: [],
    cashPayments: [],
    mileage: [],
    settings: current.settings,
    receipts: [],
  }
  memory = cleared
  persist(memory, false)
  return publicState(memory)
}

function commit(work: (store: StoredState) => void): AppState {
  const store = load()
  work(store)
  persist(store, true)
  return publicState(store)
}

function load(): StoredState {
  if (memory) return memory
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as StoredState
      if (isStoredState(parsed)) {
        memory = {
          schemaVersion: SCHEMA_VERSION,
          jobs: parsed.jobs,
          workers: parsed.workers,
          purchases: parsed.purchases,
          cashPayments: parsed.cashPayments,
          mileage: parsed.mileage,
          settings: { ...emptyState().settings, ...parsed.settings },
          receipts: parsed.receipts,
        }
        return memory
      }
    }
  } catch {
    // Ignore a damaged cache and reseed below.
  }
  memory = seedStored()
  persist(memory, false)
  return memory
}

function isStoredState(value: StoredState): boolean {
  return (
    value?.schemaVersion === SCHEMA_VERSION &&
    Array.isArray(value.jobs) &&
    Array.isArray(value.workers) &&
    Array.isArray(value.purchases) &&
    Array.isArray(value.cashPayments) &&
    Array.isArray(value.mileage) &&
    Array.isArray(value.receipts) &&
    value.receipts.every((receipt) => typeof receipt.dataUrl === 'string' && receipt.dataUrl.startsWith('data:'))
  )
}

function seedStored(): StoredState {
  const bundle = createSeedBundle()
  const files = new Map(bundle.files.map((file) => [file.id, file.contents]))
  return {
    schemaVersion: SCHEMA_VERSION,
    ...bundle.state,
    receipts: bundle.receipts.map((receipt) => ({
      ...receipt,
      dataUrl: svgToDataUrl(files.get(receipt.id) ?? ''),
    })),
  }
}

function persist(store: StoredState, required: boolean): void {
  memory = store
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    if (required) {
      throw new Error('This browser is out of space for saved receipts. Try a smaller photo.')
    }
  }
}

function publicState(store: StoredState): AppState {
  return {
    jobs: store.jobs,
    workers: store.workers,
    purchases: store.purchases,
    cashPayments: store.cashPayments,
    mileage: store.mileage,
    settings: store.settings,
  }
}

function dropReceipt(store: StoredState, receiptFileId: string | null): void {
  if (!receiptFileId) return
  store.receipts = store.receipts.filter((receipt) => receipt.id !== receiptFileId)
}

async function attachReceipt(store: StoredState, file: File | null | undefined): Promise<string | null> {
  if (!file) return null
  const stored = await fileToReceipt(file)
  store.receipts.push(stored)
  return stored.id
}

async function fileToReceipt(file: File): Promise<StoredReceipt> {
  const id = crypto.randomUUID()
  const originalName = file.name || 'receipt'
  if (file.type === 'image/svg+xml' || originalName.toLowerCase().endsWith('.svg')) {
    return {
      id,
      mimeType: 'image/svg+xml',
      originalName,
      dataUrl: svgToDataUrl(await file.text()),
    }
  }
  return {
    id,
    mimeType: 'image/jpeg',
    originalName,
    dataUrl: await resizeImage(file),
  }
}

function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const maxEdge = 1280
      const scale = Math.min(1, maxEdge / Math.max(image.width, image.height, 1))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      const context = canvas.getContext('2d')
      if (!context) {
        URL.revokeObjectURL(url)
        reject(new Error('Could not read that photo.'))
        return
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.72))
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read that photo.'))
    }
    image.src = url
  })
}

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function nowIso(): string {
  return new Date().toISOString()
}

import type {
  AppState,
  CashPaymentInput,
  JobInput,
  MileageInput,
  PurchaseInput,
  Settings,
  WorkerInput,
} from '../shared/types.ts'
import * as local from './localStore.ts'

let localMode = import.meta.env.PROD

export function readInitialState(): AppState | null {
  if (!localMode) return null
  return local.readStateSync()
}

export function receiptFileUrl(id: string): string {
  if (localMode) return local.receiptDataUrl(id)
  return `/api/receipt-files/${id}`
}

export async function fetchState(): Promise<AppState> {
  return run(() => local.fetchState(), () => request('/api/state'))
}

export async function createJob(input: JobInput): Promise<AppState> {
  return run(() => local.createJob(input), () => request('/api/jobs', jsonInit('POST', input)))
}

export async function updateJob(id: string, input: JobInput): Promise<AppState> {
  return run(() => local.updateJob(id, input), () => request(`/api/jobs/${id}`, jsonInit('PUT', input)))
}

export async function deleteJob(id: string): Promise<AppState> {
  return run(() => local.deleteJob(id), () => request(`/api/jobs/${id}`, { method: 'DELETE' }))
}

export async function createWorker(input: WorkerInput): Promise<AppState> {
  return run(() => local.createWorker(input), () => request('/api/workers', jsonInit('POST', input)))
}

export async function updateWorker(id: string, input: WorkerInput): Promise<AppState> {
  return run(
    () => local.updateWorker(id, input),
    () => request(`/api/workers/${id}`, jsonInit('PUT', input)),
  )
}

export async function deleteWorker(id: string): Promise<AppState> {
  return run(() => local.deleteWorker(id), () => request(`/api/workers/${id}`, { method: 'DELETE' }))
}

export async function createPurchase(input: PurchaseInput, receipt?: File | null): Promise<AppState> {
  return run(
    () => local.createPurchase(input, receipt),
    () => request('/api/purchases', { method: 'POST', body: purchaseForm(input, receipt) }),
  )
}

export async function updatePurchase(
  id: string,
  input: PurchaseInput,
  receipt?: File | null,
  removeReceipt?: boolean,
): Promise<AppState> {
  return run(
    () => local.updatePurchase(id, input, receipt, removeReceipt),
    () =>
      request(`/api/purchases/${id}`, {
        method: 'PUT',
        body: purchaseForm(input, receipt, removeReceipt),
      }),
  )
}

export async function deletePurchase(id: string): Promise<AppState> {
  return run(() => local.deletePurchase(id), () => request(`/api/purchases/${id}`, { method: 'DELETE' }))
}

export async function createCash(input: CashPaymentInput): Promise<AppState> {
  return run(() => local.createCash(input), () => request('/api/cash', jsonInit('POST', input)))
}

export async function updateCash(id: string, input: CashPaymentInput): Promise<AppState> {
  return run(() => local.updateCash(id, input), () => request(`/api/cash/${id}`, jsonInit('PUT', input)))
}

export async function deleteCash(id: string): Promise<AppState> {
  return run(() => local.deleteCash(id), () => request(`/api/cash/${id}`, { method: 'DELETE' }))
}

export async function createMileage(input: MileageInput): Promise<AppState> {
  return run(() => local.createMileage(input), () => request('/api/mileage', jsonInit('POST', input)))
}

export async function updateMileage(id: string, input: MileageInput): Promise<AppState> {
  return run(
    () => local.updateMileage(id, input),
    () => request(`/api/mileage/${id}`, jsonInit('PUT', input)),
  )
}

export async function deleteMileage(id: string): Promise<AppState> {
  return run(() => local.deleteMileage(id), () => request(`/api/mileage/${id}`, { method: 'DELETE' }))
}

export async function updateSettings(settings: Settings): Promise<AppState> {
  return run(() => local.updateSettings(settings), () => request('/api/settings', jsonInit('PUT', settings)))
}

export async function resetDemoData(): Promise<AppState> {
  return run(() => local.resetDemoData(), () => request('/api/reset-demo', { method: 'POST' }))
}

export async function clearAllData(): Promise<AppState> {
  return run(() => local.clearAllData(), () => request('/api/clear-all', { method: 'POST' }))
}

async function run(localCall: () => Promise<AppState>, remote: () => Promise<AppState>): Promise<AppState> {
  if (localMode) return localCall()
  try {
    return await remote()
  } catch (error) {
    if (!isApiUnavailable(error)) throw error
    localMode = true
    return localCall()
  }
}

function isApiUnavailable(error: unknown): boolean {
  return error instanceof TypeError || (error instanceof Error && error.message === 'API_UNAVAILABLE')
}

async function request(url: string, init?: RequestInit): Promise<AppState> {
  const response = await fetch(url, init)
  const text = await response.text()
  const trimmed = text.trim()
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    throw new Error('API_UNAVAILABLE')
  }
  let payload: AppState & { error?: string }
  try {
    payload = JSON.parse(trimmed) as AppState & { error?: string }
  } catch {
    throw new Error('API_UNAVAILABLE')
  }
  if (!response.ok) throw new Error(payload.error || 'Request failed.')
  return payload
}

function jsonInit(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
}

function purchaseForm(input: PurchaseInput, receipt?: File | null, removeReceipt?: boolean): FormData {
  const form = new FormData()
  form.set('space', input.space)
  form.set('jobId', input.jobId ?? '')
  form.set('store', input.store)
  form.set('date', input.date)
  form.set('amount', String(input.amount))
  form.set('category', input.category)
  form.set('notes', input.notes ?? '')
  if (receipt) form.set('receipt', receipt)
  if (removeReceipt) form.set('removeReceipt', 'true')
  return form
}

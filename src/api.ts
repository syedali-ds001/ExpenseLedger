import type {
  AppState,
  CashPaymentInput,
  JobInput,
  MileageInput,
  PurchaseInput,
  Settings,
  WorkerInput,
} from '../shared/types.ts'

async function parseResponse(response: Response): Promise<AppState> {
  const payload = (await response.json()) as AppState & { error?: string }
  if (!response.ok) {
    throw new Error(payload.error || 'Request failed.')
  }
  return payload
}

export async function fetchState(): Promise<AppState> {
  return parseResponse(await fetch('/api/state'))
}

export async function createJob(input: JobInput): Promise<AppState> {
  return parseResponse(
    await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  )
}

export async function updateJob(id: string, input: JobInput): Promise<AppState> {
  return parseResponse(
    await fetch(`/api/jobs/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  )
}

export async function deleteJob(id: string): Promise<AppState> {
  return parseResponse(await fetch(`/api/jobs/${id}`, { method: 'DELETE' }))
}

export async function createWorker(input: WorkerInput): Promise<AppState> {
  return parseResponse(
    await fetch('/api/workers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  )
}

export async function updateWorker(id: string, input: WorkerInput): Promise<AppState> {
  return parseResponse(
    await fetch(`/api/workers/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  )
}

export async function deleteWorker(id: string): Promise<AppState> {
  return parseResponse(await fetch(`/api/workers/${id}`, { method: 'DELETE' }))
}

function purchaseForm(
  input: PurchaseInput,
  receipt?: File | null,
  removeReceipt?: boolean,
): FormData {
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

export async function createPurchase(
  input: PurchaseInput,
  receipt?: File | null,
): Promise<AppState> {
  return parseResponse(
    await fetch('/api/purchases', {
      method: 'POST',
      body: purchaseForm(input, receipt),
    }),
  )
}

export async function updatePurchase(
  id: string,
  input: PurchaseInput,
  receipt?: File | null,
  removeReceipt?: boolean,
): Promise<AppState> {
  return parseResponse(
    await fetch(`/api/purchases/${id}`, {
      method: 'PUT',
      body: purchaseForm(input, receipt, removeReceipt),
    }),
  )
}

export async function deletePurchase(id: string): Promise<AppState> {
  return parseResponse(await fetch(`/api/purchases/${id}`, { method: 'DELETE' }))
}

export async function createCash(input: CashPaymentInput): Promise<AppState> {
  return parseResponse(
    await fetch('/api/cash', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  )
}

export async function updateCash(id: string, input: CashPaymentInput): Promise<AppState> {
  return parseResponse(
    await fetch(`/api/cash/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  )
}

export async function deleteCash(id: string): Promise<AppState> {
  return parseResponse(await fetch(`/api/cash/${id}`, { method: 'DELETE' }))
}

export async function createMileage(input: MileageInput): Promise<AppState> {
  return parseResponse(
    await fetch('/api/mileage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  )
}

export async function updateMileage(id: string, input: MileageInput): Promise<AppState> {
  return parseResponse(
    await fetch(`/api/mileage/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  )
}

export async function deleteMileage(id: string): Promise<AppState> {
  return parseResponse(await fetch(`/api/mileage/${id}`, { method: 'DELETE' }))
}

export async function updateSettings(settings: Settings): Promise<AppState> {
  return parseResponse(
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    }),
  )
}

export async function resetDemoData(): Promise<AppState> {
  return parseResponse(await fetch('/api/reset-demo', { method: 'POST' }))
}

export async function clearAllData(): Promise<AppState> {
  return parseResponse(await fetch('/api/clear-all', { method: 'POST' }))
}

export function receiptFileUrl(id: string): string {
  return `/api/receipt-files/${id}`
}

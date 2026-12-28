import cors from 'cors'
import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import multer from 'multer'
import { v4 as uuidv4 } from 'uuid'
import type {
  CashPayment,
  Job,
  MileageTrip,
  Purchase,
  ReceiptFileMeta,
  Worker,
} from '../shared/types.ts'
import { DIST_DIR } from './paths.ts'
import {
  clearAllData,
  deleteReceiptFile,
  publicState,
  readStore,
  receiptFilePath,
  saveReceiptFile,
  seedDemoData,
  writeStore,
  type PersistedStore,
} from './store.ts'
import {
  asNumber,
  asString,
  parseCashInput,
  parseJobInput,
  parseMileageInput,
  parsePurchaseInput,
  parseWorkerInput,
} from './validate.ts'

const PORT = Number(process.env.PORT) || (process.env.NODE_ENV === 'production' ? 3000 : 3001)
const ALLOWED_RECEIPT_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
])

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (ALLOWED_RECEIPT_TYPES.has(file.mimetype)) {
      callback(null, true)
      return
    }
    callback(new Error('Receipt must be a JPG, PNG, WEBP, or SVG image.'))
  },
})

const app = express()
app.use(cors())
app.use(express.json({ limit: '2mb' }))

function nowIso(): string {
  return new Date().toISOString()
}

function sendError(res: express.Response, status: number, message: string): void {
  res.status(status).json({ error: message })
}

async function mutate(
  res: express.Response,
  work: (store: PersistedStore) => Promise<void> | void,
): Promise<PersistedStore | null> {
  try {
    const store = await readStore()
    await work(store)
    await writeStore(store)
    return store
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Something went wrong.'
    sendError(res, 500, message)
    return null
  }
}

async function attachReceipt(
  store: PersistedStore,
  file: Express.Multer.File | undefined,
): Promise<string | null> {
  if (!file) return null
  const id = uuidv4()
  await saveReceiptFile(id, file.mimetype, file.buffer)
  const meta: ReceiptFileMeta = {
    id,
    mimeType: file.mimetype,
    originalName: file.originalname || 'receipt',
  }
  store.receipts.push(meta)
  return id
}

async function dropReceipt(store: PersistedStore, receiptFileId: string | null): Promise<void> {
  if (!receiptFileId) return
  const meta = store.receipts.find((receipt) => receipt.id === receiptFileId)
  if (meta) await deleteReceiptFile(meta)
  store.receipts = store.receipts.filter((receipt) => receipt.id !== receiptFileId)
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

app.get('/api/state', async (_req, res) => {
  try {
    res.json(publicState(await readStore()))
  } catch (error) {
    sendError(res, 500, error instanceof Error ? error.message : 'Could not load data.')
  }
})

app.post('/api/jobs', async (req, res) => {
  const parsed = parseJobInput(req.body as Record<string, unknown>)
  if (typeof parsed === 'string') {
    sendError(res, 400, parsed)
    return
  }
  const store = await mutate(res, (current) => {
    const stamp = nowIso()
    const job: Job = { id: uuidv4(), ...parsed, createdAt: stamp, updatedAt: stamp }
    current.jobs.unshift(job)
  })
  if (store) res.status(201).json(publicState(store))
})

app.put('/api/jobs/:id', async (req, res) => {
  const parsed = parseJobInput(req.body as Record<string, unknown>)
  if (typeof parsed === 'string') {
    sendError(res, 400, parsed)
    return
  }
  const existing = await readStore()
  if (!existing.jobs.some((job) => job.id === req.params.id)) {
    sendError(res, 404, 'Job not found.')
    return
  }
  const store = await mutate(res, (current) => {
    current.jobs = current.jobs.map((job) =>
      job.id === req.params.id ? { ...job, ...parsed, updatedAt: nowIso() } : job,
    )
    current.mileage = current.mileage.map((trip) =>
      trip.jobId === req.params.id ? { ...trip, address: parsed.address, updatedAt: nowIso() } : trip,
    )
  })
  if (store) res.json(publicState(store))
})

app.delete('/api/jobs/:id', async (req, res) => {
  const existing = await readStore()
  if (!existing.jobs.some((job) => job.id === req.params.id)) {
    sendError(res, 404, 'Job not found.')
    return
  }
  const store = await mutate(res, async (current) => {
    const doomed = current.purchases.filter((item) => item.jobId === req.params.id)
    for (const purchase of doomed) {
      await dropReceipt(current, purchase.receiptFileId)
    }
    current.purchases = current.purchases.filter((item) => item.jobId !== req.params.id)
    current.cashPayments = current.cashPayments.filter((item) => item.jobId !== req.params.id)
    current.mileage = current.mileage.filter((item) => item.jobId !== req.params.id)
    current.jobs = current.jobs.filter((job) => job.id !== req.params.id)
  })
  if (store) res.json(publicState(store))
})

app.post('/api/workers', async (req, res) => {
  const parsed = parseWorkerInput(req.body as Record<string, unknown>)
  if (typeof parsed === 'string') {
    sendError(res, 400, parsed)
    return
  }
  const store = await mutate(res, (current) => {
    const stamp = nowIso()
    const worker: Worker = { id: uuidv4(), ...parsed, createdAt: stamp, updatedAt: stamp }
    current.workers.push(worker)
  })
  if (store) res.status(201).json(publicState(store))
})

app.put('/api/workers/:id', async (req, res) => {
  const parsed = parseWorkerInput(req.body as Record<string, unknown>)
  if (typeof parsed === 'string') {
    sendError(res, 400, parsed)
    return
  }
  const existing = await readStore()
  if (!existing.workers.some((worker) => worker.id === req.params.id)) {
    sendError(res, 404, 'Worker not found.')
    return
  }
  const store = await mutate(res, (current) => {
    current.workers = current.workers.map((worker) =>
      worker.id === req.params.id ? { ...worker, ...parsed, updatedAt: nowIso() } : worker,
    )
  })
  if (store) res.json(publicState(store))
})

app.delete('/api/workers/:id', async (req, res) => {
  const existing = await readStore()
  if (!existing.workers.some((worker) => worker.id === req.params.id)) {
    sendError(res, 404, 'Worker not found.')
    return
  }
  if (existing.cashPayments.some((payment) => payment.workerId === req.params.id)) {
    sendError(res, 400, 'This worker still has payments on the ledger.')
    return
  }
  const store = await mutate(res, (current) => {
    current.workers = current.workers.filter((worker) => worker.id !== req.params.id)
  })
  if (store) res.json(publicState(store))
})

app.post('/api/purchases', upload.single('receipt'), async (req, res) => {
  const parsed = parsePurchaseInput(req.body as Record<string, unknown>)
  if (typeof parsed === 'string') {
    sendError(res, 400, parsed)
    return
  }
  const existing = await readStore()
  if (parsed.space === 'project' && !existing.jobs.some((job) => job.id === parsed.jobId)) {
    sendError(res, 400, 'That project no longer exists.')
    return
  }
  const store = await mutate(res, async (current) => {
    const stamp = nowIso()
    const receiptFileId = await attachReceipt(current, req.file)
    const purchase: Purchase = {
      id: uuidv4(),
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
  if (store) res.status(201).json(publicState(store))
})

app.put('/api/purchases/:id', upload.single('receipt'), async (req, res) => {
  const parsed = parsePurchaseInput(req.body as Record<string, unknown>)
  if (typeof parsed === 'string') {
    sendError(res, 400, parsed)
    return
  }
  const existing = await readStore()
  if (!existing.purchases.some((item) => item.id === req.params.id)) {
    sendError(res, 404, 'Receipt not found.')
    return
  }
  if (parsed.space === 'project' && !existing.jobs.some((job) => job.id === parsed.jobId)) {
    sendError(res, 400, 'That project no longer exists.')
    return
  }
  const removeReceipt = asString((req.body as Record<string, unknown>).removeReceipt) === 'true'
  const store = await mutate(res, async (current) => {
    const purchase = current.purchases.find((item) => item.id === req.params.id)
    if (!purchase) return
    if ((removeReceipt || req.file) && purchase.receiptFileId) {
      await dropReceipt(current, purchase.receiptFileId)
      purchase.receiptFileId = null
    }
    if (req.file) {
      purchase.receiptFileId = await attachReceipt(current, req.file)
    }
    purchase.space = parsed.space
    purchase.jobId = parsed.jobId
    purchase.store = parsed.store
    purchase.date = parsed.date
    purchase.amount = parsed.amount
    purchase.category = parsed.category
    purchase.notes = parsed.notes ?? ''
    purchase.updatedAt = nowIso()
  })
  if (store) res.json(publicState(store))
})

app.delete('/api/purchases/:id', async (req, res) => {
  const existing = await readStore()
  const purchase = existing.purchases.find((item) => item.id === req.params.id)
  if (!purchase) {
    sendError(res, 404, 'Receipt not found.')
    return
  }
  const store = await mutate(res, async (current) => {
    const target = current.purchases.find((item) => item.id === req.params.id)
    if (target) await dropReceipt(current, target.receiptFileId)
    current.purchases = current.purchases.filter((item) => item.id !== req.params.id)
  })
  if (store) res.json(publicState(store))
})

app.post('/api/cash', async (req, res) => {
  const parsed = parseCashInput(req.body as Record<string, unknown>)
  if (typeof parsed === 'string') {
    sendError(res, 400, parsed)
    return
  }
  const existing = await readStore()
  if (!existing.jobs.some((job) => job.id === parsed.jobId)) {
    sendError(res, 400, 'That job no longer exists.')
    return
  }
  if (!existing.workers.some((worker) => worker.id === parsed.workerId)) {
    sendError(res, 400, 'That worker no longer exists.')
    return
  }
  const store = await mutate(res, (current) => {
    const stamp = nowIso()
    const payment: CashPayment = {
      id: uuidv4(),
      ...parsed,
      notes: parsed.notes ?? '',
      createdAt: stamp,
      updatedAt: stamp,
    }
    current.cashPayments.unshift(payment)
  })
  if (store) res.status(201).json(publicState(store))
})

app.put('/api/cash/:id', async (req, res) => {
  const parsed = parseCashInput(req.body as Record<string, unknown>)
  if (typeof parsed === 'string') {
    sendError(res, 400, parsed)
    return
  }
  const existing = await readStore()
  if (!existing.cashPayments.some((item) => item.id === req.params.id)) {
    sendError(res, 404, 'Payment not found.')
    return
  }
  const store = await mutate(res, (current) => {
    current.cashPayments = current.cashPayments.map((payment) =>
      payment.id === req.params.id
        ? { ...payment, ...parsed, notes: parsed.notes ?? '', updatedAt: nowIso() }
        : payment,
    )
  })
  if (store) res.json(publicState(store))
})

app.delete('/api/cash/:id', async (req, res) => {
  const existing = await readStore()
  if (!existing.cashPayments.some((item) => item.id === req.params.id)) {
    sendError(res, 404, 'Payment not found.')
    return
  }
  const store = await mutate(res, (current) => {
    current.cashPayments = current.cashPayments.filter((item) => item.id !== req.params.id)
  })
  if (store) res.json(publicState(store))
})

app.post('/api/mileage', async (req, res) => {
  const parsed = parseMileageInput(req.body as Record<string, unknown>)
  if (typeof parsed === 'string') {
    sendError(res, 400, parsed)
    return
  }
  const existing = await readStore()
  const job = existing.jobs.find((item) => item.id === parsed.jobId)
  if (!job) {
    sendError(res, 400, 'That job no longer exists.')
    return
  }
  const store = await mutate(res, (current) => {
    const stamp = nowIso()
    const trip: MileageTrip = {
      id: uuidv4(),
      jobId: parsed.jobId,
      date: parsed.date,
      miles: parsed.miles,
      address: parsed.address || job.address,
      createdAt: stamp,
      updatedAt: stamp,
    }
    current.mileage.unshift(trip)
  })
  if (store) res.status(201).json(publicState(store))
})

app.put('/api/mileage/:id', async (req, res) => {
  const parsed = parseMileageInput(req.body as Record<string, unknown>)
  if (typeof parsed === 'string') {
    sendError(res, 400, parsed)
    return
  }
  const existing = await readStore()
  const job = existing.jobs.find((item) => item.id === parsed.jobId)
  if (!existing.mileage.some((item) => item.id === req.params.id)) {
    sendError(res, 404, 'Trip not found.')
    return
  }
  if (!job) {
    sendError(res, 400, 'That job no longer exists.')
    return
  }
  const store = await mutate(res, (current) => {
    current.mileage = current.mileage.map((trip) =>
      trip.id === req.params.id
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
  if (store) res.json(publicState(store))
})

app.delete('/api/mileage/:id', async (req, res) => {
  const existing = await readStore()
  if (!existing.mileage.some((item) => item.id === req.params.id)) {
    sendError(res, 404, 'Trip not found.')
    return
  }
  const store = await mutate(res, (current) => {
    current.mileage = current.mileage.filter((item) => item.id !== req.params.id)
  })
  if (store) res.json(publicState(store))
})

app.get('/api/receipt-files/:id', async (req, res) => {
  try {
    const store = await readStore()
    const meta = store.receipts.find((receipt) => receipt.id === req.params.id)
    if (!meta) {
      sendError(res, 404, 'Receipt not found.')
      return
    }
    const filePath = receiptFilePath(meta.id, meta.mimeType)
    if (!fs.existsSync(filePath)) {
      sendError(res, 404, 'Receipt file is missing.')
      return
    }
    res.setHeader('Content-Type', meta.mimeType)
    res.setHeader('Cache-Control', 'private, max-age=3600')
    res.sendFile(filePath)
  } catch (error) {
    sendError(res, 500, error instanceof Error ? error.message : 'Could not load receipt.')
  }
})

app.put('/api/settings', async (req, res) => {
  const body = req.body as Record<string, unknown>
  const businessName = asString(body.businessName)
  const taxRate = asNumber(body.taxRate)
  const mileageRate = asNumber(body.mileageRate)
  const homeWeeklyBudget = asNumber(body.homeWeeklyBudget)
  const homeMonthlyBudget = asNumber(body.homeMonthlyBudget)
  const officeWeeklyBudget = asNumber(body.officeWeeklyBudget)
  const officeMonthlyBudget = asNumber(body.officeMonthlyBudget)
  if (!businessName) {
    sendError(res, 400, 'Name is required.')
    return
  }
  if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 60) {
    sendError(res, 400, 'Tax rate must be between 0 and 60.')
    return
  }
  if (!Number.isFinite(mileageRate) || mileageRate < 0 || mileageRate > 5) {
    sendError(res, 400, 'Mileage rate must be between 0 and 5.')
    return
  }
  const budgets = [homeWeeklyBudget, homeMonthlyBudget, officeWeeklyBudget, officeMonthlyBudget]
  if (budgets.some((value) => !Number.isFinite(value) || value < 0)) {
    sendError(res, 400, 'Budgets must be zero or more.')
    return
  }
  const store = await mutate(res, (current) => {
    current.settings = {
      businessName,
      taxRate: Math.round(taxRate * 10) / 10,
      mileageRate: Math.round(mileageRate * 1000) / 1000,
      homeWeeklyBudget: Math.round(homeWeeklyBudget * 100) / 100,
      homeMonthlyBudget: Math.round(homeMonthlyBudget * 100) / 100,
      officeWeeklyBudget: Math.round(officeWeeklyBudget * 100) / 100,
      officeMonthlyBudget: Math.round(officeMonthlyBudget * 100) / 100,
    }
  })
  if (store) res.json(publicState(store))
})

app.post('/api/reset-demo', async (_req, res) => {
  try {
    res.json(publicState(await seedDemoData()))
  } catch (error) {
    sendError(res, 500, error instanceof Error ? error.message : 'Could not reset demo data.')
  }
})

app.post('/api/clear-all', async (_req, res) => {
  try {
    res.json(publicState(await clearAllData(true)))
  } catch (error) {
    sendError(res, 500, error instanceof Error ? error.message : 'Could not clear data.')
  }
})

app.use((error: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (res.headersSent) {
    next(error)
    return
  }
  sendError(res, 400, error instanceof Error ? error.message : 'Upload failed.')
})

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(DIST_DIR))
  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) {
      next()
      return
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'))
  })
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Jobsite Ledger server listening on http://127.0.0.1:${PORT}`)
})

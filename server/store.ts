import fs from 'node:fs/promises'
import path from 'node:path'
import type { AppState, ReceiptFileMeta } from '../shared/types.ts'
import { DATA_DIR, RECEIPTS_DIR, STORE_PATH } from './paths.ts'
import { createSeedBundle, emptyState, SCHEMA_VERSION } from './seed.ts'

export interface PersistedStore extends AppState {
  schemaVersion: number
  receipts: ReceiptFileMeta[]
}

async function ensureDirs(): Promise<void> {
  await fs.mkdir(RECEIPTS_DIR, { recursive: true })
}

async function writeAtomic(filePath: string, contents: string): Promise<void> {
  const tempPath = `${filePath}.${process.pid}.tmp`
  await fs.writeFile(tempPath, contents, 'utf8')
  await fs.rename(tempPath, filePath)
}

export async function readStore(): Promise<PersistedStore> {
  await ensureDirs()
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8')
    const parsed = JSON.parse(raw) as PersistedStore
    if (parsed.schemaVersion !== SCHEMA_VERSION) {
      return seedDemoData()
    }
    return {
      schemaVersion: SCHEMA_VERSION,
      jobs: parsed.jobs ?? [],
      workers: parsed.workers ?? [],
      purchases: parsed.purchases ?? [],
      cashPayments: parsed.cashPayments ?? [],
      mileage: parsed.mileage ?? [],
      settings: {
        ...emptyState().settings,
        ...parsed.settings,
      },
      receipts: parsed.receipts ?? [],
    }
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code !== 'ENOENT') throw error
    return seedDemoData()
  }
}

export async function writeStore(store: PersistedStore): Promise<void> {
  await ensureDirs()
  await writeAtomic(STORE_PATH, `${JSON.stringify(store, null, 2)}\n`)
}

export async function seedDemoData(): Promise<PersistedStore> {
  await ensureDirs()
  await clearReceiptFiles()
  const bundle = createSeedBundle()
  for (const file of bundle.files) {
    await fs.writeFile(receiptFilePath(file.id, file.mimeType), file.contents, 'utf8')
  }
  const store: PersistedStore = {
    schemaVersion: SCHEMA_VERSION,
    ...bundle.state,
    receipts: bundle.receipts,
  }
  await writeStore(store)
  return store
}

export async function clearAllData(keepSettings: boolean): Promise<PersistedStore> {
  const current = await readStore()
  await clearReceiptFiles()
  const store: PersistedStore = {
    schemaVersion: SCHEMA_VERSION,
    jobs: [],
    workers: current.workers,
    purchases: [],
    cashPayments: [],
    mileage: [],
    settings: keepSettings ? current.settings : emptyState().settings,
    receipts: [],
  }
  await writeStore(store)
  return store
}

export function receiptFilePath(id: string, mimeType: string): string {
  return path.join(RECEIPTS_DIR, `${id}${extensionForMime(mimeType)}`)
}

export function extensionForMime(mimeType: string): string {
  switch (mimeType) {
    case 'image/png':
      return '.png'
    case 'image/webp':
      return '.webp'
    case 'image/svg+xml':
      return '.svg'
    case 'image/jpeg':
    default:
      return '.jpg'
  }
}

export async function saveReceiptFile(
  id: string,
  mimeType: string,
  buffer: Buffer,
): Promise<void> {
  await ensureDirs()
  await fs.writeFile(receiptFilePath(id, mimeType), buffer)
}

export async function deleteReceiptFile(meta: ReceiptFileMeta): Promise<void> {
  try {
    await fs.unlink(receiptFilePath(meta.id, meta.mimeType))
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code !== 'ENOENT') throw error
  }
}

async function clearReceiptFiles(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true })
  await fs.rm(RECEIPTS_DIR, { recursive: true, force: true })
  await fs.mkdir(RECEIPTS_DIR, { recursive: true })
}

export function publicState(store: PersistedStore): AppState {
  return {
    jobs: store.jobs,
    workers: store.workers,
    purchases: store.purchases,
    cashPayments: store.cashPayments,
    mileage: store.mileage,
    settings: store.settings,
  }
}

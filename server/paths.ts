import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))

export const ROOT_DIR = path.resolve(here, '..')
export const DATA_DIR = path.join(ROOT_DIR, 'data')
export const STORE_PATH = path.join(DATA_DIR, 'store.json')
export const RECEIPTS_DIR = path.join(DATA_DIR, 'receipts')
export const DIST_DIR = path.join(ROOT_DIR, 'dist')

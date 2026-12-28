import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type {
  AppState,
  CashPaymentInput,
  JobInput,
  MileageInput,
  PurchaseInput,
  Settings,
  WorkerInput,
} from '../../shared/types.ts'
import { defaultSettings } from '../../shared/types.ts'
import * as api from '../api.ts'

interface AppContextValue extends AppState {
  loading: boolean
  error: string | null
  toast: string | null
  refresh: () => Promise<void>
  showToast: (message: string) => void
  saveJob: (input: JobInput, id?: string) => Promise<void>
  removeJob: (id: string) => Promise<void>
  saveWorker: (input: WorkerInput, id?: string) => Promise<void>
  removeWorker: (id: string) => Promise<void>
  savePurchase: (
    input: PurchaseInput,
    receipt?: File | null,
    id?: string,
    removeReceipt?: boolean,
  ) => Promise<AppState>
  removePurchase: (id: string) => Promise<void>
  saveCash: (input: CashPaymentInput, id?: string) => Promise<AppState>
  removeCash: (id: string) => Promise<void>
  saveMileage: (input: MileageInput, id?: string) => Promise<void>
  removeMileage: (id: string) => Promise<void>
  saveSettings: (settings: Settings) => Promise<void>
  resetDemo: () => Promise<void>
  clearAll: () => Promise<void>
}

const empty: AppState = {
  jobs: [],
  workers: [],
  purchases: [],
  cashPayments: [],
  mileage: [],
  settings: defaultSettings(),
}

const initialState = api.readInitialState()

const AppContext = createContext<AppContextValue | null>(null)

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(initialState ?? empty)
  const [loading, setLoading] = useState(initialState === null)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const apply = useCallback((next: AppState) => {
    setState(next)
    setError(null)
    return next
  }, [])

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      apply(await api.fetchState())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the ledger.')
    } finally {
      setLoading(false)
    }
  }, [apply])

  useEffect(() => {
    if (initialState) return
    void refresh()
  }, [refresh])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3800)
    return () => window.clearTimeout(timer)
  }, [toast])

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      loading,
      error,
      toast,
      refresh,
      showToast: setToast,
      saveJob: async (input, id) => {
        apply(id ? await api.updateJob(id, input) : await api.createJob(input))
      },
      removeJob: async (id) => {
        apply(await api.deleteJob(id))
      },
      saveWorker: async (input, id) => {
        apply(id ? await api.updateWorker(id, input) : await api.createWorker(input))
      },
      removeWorker: async (id) => {
        apply(await api.deleteWorker(id))
      },
      savePurchase: async (input, receipt, id, removeReceipt) => {
        return apply(
          id
            ? await api.updatePurchase(id, input, receipt, removeReceipt)
            : await api.createPurchase(input, receipt),
        )
      },
      removePurchase: async (id) => {
        apply(await api.deletePurchase(id))
      },
      saveCash: async (input, id) => {
        return apply(id ? await api.updateCash(id, input) : await api.createCash(input))
      },
      removeCash: async (id) => {
        apply(await api.deleteCash(id))
      },
      saveMileage: async (input, id) => {
        apply(id ? await api.updateMileage(id, input) : await api.createMileage(input))
      },
      removeMileage: async (id) => {
        apply(await api.deleteMileage(id))
      },
      saveSettings: async (settings) => {
        apply(await api.updateSettings(settings))
      },
      resetDemo: async () => {
        apply(await api.resetDemoData())
      },
      clearAll: async () => {
        apply(await api.clearAllData())
      },
    }),
    [state, loading, error, toast, refresh, apply],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useAppState(): AppContextValue {
  const value = useContext(AppContext)
  if (!value) throw new Error('useAppState must be used within AppStateProvider')
  return value
}

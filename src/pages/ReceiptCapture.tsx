import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getJobMoney } from '../../shared/calc.ts'
import { PURCHASE_CATEGORIES, type PurchaseCategory } from '../../shared/types.ts'
import { useAppState } from '../context/AppState.tsx'
import { formatMoney, formatSignedMoney, todayIso } from '../lib/format.ts'

const SAMPLE_AMOUNT = 186.42

export function ReceiptCapturePage() {
  const state = useAppState()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const presetJob = params.get('job') ?? ''

  const [store, setStore] = useState('')
  const [date, setDate] = useState(todayIso())
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState<PurchaseCategory>('Materials')
  const [jobId, setJobId] = useState(presetJob)
  const [notes, setNotes] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (presetJob) setJobId(presetJob)
  }, [presetJob])

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const selectedJob = state.jobs.find((job) => job.id === jobId)
  const parsedAmount = Number(amount)
  const previewProfit = useMemo(() => {
    if (!selectedJob || !Number.isFinite(parsedAmount) || parsedAmount <= 0) return null
    const current = getJobMoney(selectedJob, state)
    const nextSpend = current.actualSpend + parsedAmount
    return {
      spend: nextSpend,
      profit: selectedJob.contractPrice - nextSpend,
    }
  }, [selectedJob, parsedAmount, state])

  async function scanSample() {
    setScanning(true)
    setError(null)
    try {
      const response = await fetch('/sample-home-depot-receipt.svg')
      const blob = await response.blob()
      const sample = new File([blob], 'home-depot-receipt.svg', { type: 'image/svg+xml' })
      setFile(sample)
      setStore('Home Depot')
      setDate(todayIso())
      setAmount(String(SAMPLE_AMOUNT))
      setCategory('Materials')
      setNotes('Sample scan: lumber, screws, adhesive, trim.')
    } catch {
      setError('Could not load the sample receipt.')
    } finally {
      setScanning(false)
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!jobId) {
      setError('Tap a job before saving.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await state.savePurchase(
        {
          jobId,
          store,
          date,
          amount: parsedAmount,
          category,
          notes,
        },
        file,
      )
      const job = state.jobs.find((item) => item.id === jobId)
      state.showToast(`Saved to ${job?.name ?? 'job'}. Profit and spend bar updated.`)
      navigate(job ? `/jobs/${job.id}` : '/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save receipt.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">3-second capture</p>
      <h1 className="mt-1 text-2xl font-bold">Receipt</h1>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <label className="flex min-h-14 cursor-pointer items-center justify-center border border-ink bg-sheet px-3 text-center font-bold">
          Upload / take photo
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(event) => {
              const next = event.target.files?.[0] ?? null
              setFile(next)
              if (next && !date) setDate(todayIso())
            }}
          />
        </label>
        <button
          type="button"
          className="min-h-14 border border-ink bg-sheet px-3 font-bold"
          onClick={() => void scanSample()}
        >
          {scanning ? 'Scanning…' : 'Scan Sample Home Depot Receipt'}
        </button>
      </div>

      {preview ? (
        <img src={preview} alt="Receipt preview" className="mt-4 max-h-56 w-full border border-rule object-contain bg-sheet" />
      ) : null}

      <form className="mt-4 space-y-3" onSubmit={onSubmit}>
        <label className="block">
          <span className="text-xs font-bold uppercase tracking-wide text-muted">Store</span>
          <input
            className="mt-1 min-h-12 w-full border border-rule bg-sheet px-3"
            value={store}
            onChange={(event) => setStore(event.target.value)}
            placeholder="Home Depot"
            required
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wide text-muted">Date</span>
            <input
              type="date"
              className="mt-1 min-h-12 w-full border border-rule bg-sheet px-3"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wide text-muted">Amount</span>
            <input
              inputMode="decimal"
              className="money mt-1 min-h-12 w-full border border-rule bg-sheet px-3 text-3xl"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0.00"
              required
            />
          </label>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-muted">Category</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {PURCHASE_CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={`min-h-11 border px-2 text-sm font-bold ${
                  category === item ? 'border-ink bg-ink text-white' : 'border-rule bg-sheet'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-muted">Job</p>
          <div className="mt-2 grid gap-2">
            {state.jobs.map((job) => (
              <button
                key={job.id}
                type="button"
                onClick={() => setJobId(job.id)}
                className={`min-h-12 border px-3 text-left font-bold ${
                  jobId === job.id ? 'border-ink bg-ink text-white' : 'border-rule bg-sheet'
                }`}
              >
                {job.name}
                <span className={`mt-0.5 block text-sm font-medium ${jobId === job.id ? 'text-white/80' : 'text-muted'}`}>
                  {job.address}
                </span>
              </button>
            ))}
          </div>
        </div>
        <label className="block">
          <span className="text-xs font-bold uppercase tracking-wide text-muted">Notes</span>
          <input
            className="mt-1 min-h-12 w-full border border-rule bg-sheet px-3"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </label>

        {previewProfit && selectedJob ? (
          <div className="border border-rule bg-sheet p-3">
            <p className="text-sm font-semibold">After this receipt on {selectedJob.name}</p>
            <p className="money mt-1 text-3xl">
              Spend {formatMoney(previewProfit.spend)} · Profit {formatSignedMoney(previewProfit.profit)}
            </p>
          </div>
        ) : null}

        {error ? <p className="font-semibold text-bad">{error}</p> : null}

        <button
          type="submit"
          disabled={saving}
          className="min-h-14 w-full bg-safety font-bold uppercase tracking-wide text-white disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save receipt'}
        </button>
      </form>
    </div>
  )
}

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getJobMoney } from '../../shared/calc.ts'
import { detectReceipt, SAMPLE_RECEIPTS, suggestJobId } from '../../shared/detect.ts'
import { PURCHASE_CATEGORIES, type PurchaseCategory, type Space } from '../../shared/types.ts'
import { useAppState } from '../context/AppState.tsx'
import { formatMoney, formatSignedMoney, todayIso } from '../lib/format.ts'
import { publicUrl } from '../lib/publicUrl.ts'

export function ReceiptCapturePage() {
  const state = useAppState()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const presetJob = params.get('job') ?? ''
  const presetSpace = params.get('space')

  const [store, setStore] = useState('')
  const [date, setDate] = useState(todayIso())
  const [amount, setAmount] = useState('')
  const [notes, setNotes] = useState('')
  const [fileName, setFileName] = useState('')
  const [category, setCategory] = useState<PurchaseCategory>('Materials')
  const [space, setSpace] = useState<Space>(presetSpace === 'home' || presetSpace === 'office' ? presetSpace : 'project')
  const [jobId, setJobId] = useState(presetJob)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [autoCategory, setAutoCategory] = useState<PurchaseCategory | null>(null)
  const [autoReason, setAutoReason] = useState('')
  const [overridden, setOverridden] = useState(false)
  const [placeLocked, setPlaceLocked] = useState(Boolean(presetJob))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const detectionText = `${store} ${notes} ${fileName}`

  useEffect(() => {
    const found = detectReceipt(detectionText)
    if (!found) {
      setAutoCategory(null)
      setAutoReason('')
      return
    }
    setAutoCategory(found.category)
    setAutoReason(found.reason)
    if (!overridden) setCategory(found.category)
    if (!placeLocked) {
      setSpace(found.space)
      if (found.space === 'project') {
        const suggested = suggestJobId(detectionText, state.jobs)
        if (suggested) setJobId(suggested)
      }
    }
  }, [detectionText, overridden, placeLocked, state.jobs])

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const selectedJob = state.jobs.find((job) => job.id === jobId)
  const parsedAmount = Number(amount)
  const previewProfit = useMemo(() => {
    if (space !== 'project' || !selectedJob || !Number.isFinite(parsedAmount) || parsedAmount <= 0) return null
    const current = getJobMoney(selectedJob, state)
    const nextSpend = current.actualSpend + parsedAmount
    return { spend: nextSpend, profit: selectedJob.contractPrice - nextSpend }
  }, [space, selectedJob, parsedAmount, state])

  function applyCategory(next: PurchaseCategory) {
    setCategory(next)
    setOverridden(next !== autoCategory)
  }

  async function loadSample(sampleId: string) {
    const sample = SAMPLE_RECEIPTS.find((item) => item.id === sampleId)
    if (!sample) return
    setError(null)
    setOverridden(false)
    setPlaceLocked(false)
    try {
      const response = await fetch(publicUrl(sample.file))
      const blob = await response.blob()
      const nextFile = new File([blob], sample.file.split('/').pop() ?? 'receipt.svg', { type: 'image/svg+xml' })
      setFile(nextFile)
      setFileName(nextFile.name)
      setStore(sample.store)
      setNotes(sample.notes)
      setAmount(String(sample.amount))
      setDate(todayIso())
    } catch {
      setError('Could not load that sample receipt.')
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (space === 'project' && !jobId) {
      setError('Tap a project, or choose Home or Office.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await state.savePurchase(
        {
          space,
          jobId: space === 'project' ? jobId : null,
          store,
          date,
          amount: parsedAmount,
          category,
          notes,
        },
        file,
      )
      const place = space === 'project' ? (selectedJob?.name ?? 'project') : space === 'home' ? 'Home' : 'Office'
      state.showToast(`Saved to ${place}. Totals updated.`)
      if (space === 'project' && jobId) navigate(`/jobs/${jobId}`)
      else navigate(`/?space=${space}&period=week`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save receipt.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Scan a receipt</p>
      <h1 className="mt-1 text-2xl font-bold">What did you buy?</h1>

      <label className="mt-4 flex min-h-14 cursor-pointer items-center justify-center bg-safety px-3 text-center font-bold text-white">
        Upload or take a photo
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(event) => {
            const next = event.target.files?.[0] ?? null
            setFile(next)
            setFileName(next?.name ?? '')
            setOverridden(false)
          }}
        />
      </label>

      <p className="mt-4 text-xs font-bold uppercase tracking-wide text-muted">Or try a sample</p>
      <div className="mt-2 grid gap-2">
        {SAMPLE_RECEIPTS.map((sample) => (
          <button
            key={sample.id}
            type="button"
            className="min-h-11 border border-ink bg-sheet px-3 text-left text-sm font-bold"
            onClick={() => void loadSample(sample.id)}
          >
            {sample.title}
          </button>
        ))}
      </div>

      {preview ? (
        <img src={preview} alt="Receipt preview" className="mt-4 max-h-56 w-full border border-rule bg-sheet object-contain" />
      ) : null}

      <form className="mt-4 space-y-3" onSubmit={onSubmit}>
        <label className="block">
          <span className="text-xs font-bold uppercase tracking-wide text-muted">Store or a short note</span>
          <input
            className="mt-1 min-h-12 w-full border border-rule bg-sheet px-3"
            value={store}
            onChange={(event) => {
              setStore(event.target.value)
              setOverridden(false)
            }}
            placeholder="Costco, Shell, Home Depot…"
            required
          />
        </label>
        <label className="block">
          <span className="text-xs font-bold uppercase tracking-wide text-muted">What was it?</span>
          <input
            className="mt-1 min-h-12 w-full border border-rule bg-sheet px-3"
            value={notes}
            onChange={(event) => {
              setNotes(event.target.value)
              setOverridden(false)
            }}
            placeholder="Groceries, fuel, lumber, office supplies"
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

        {autoCategory ? (
          <p className="border border-ink bg-sheet px-3 py-2 text-sm font-bold">
            {overridden ? `You picked: ${category}` : `Auto-detected: ${autoCategory}`}
            <span className="mt-0.5 block text-xs font-medium text-muted">{autoReason}</span>
          </p>
        ) : (
          <p className="text-sm text-muted">Type a store or note and the category fills in.</p>
        )}

        <div className="grid grid-cols-2 gap-2">
          {PURCHASE_CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => applyCategory(item)}
              className={`min-h-11 border px-2 text-sm font-bold ${
                category === item ? 'border-ink bg-ink text-white' : 'border-rule bg-sheet'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-muted">Put it on</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setPlaceLocked(true)
                setSpace('home')
              }}
              className={`min-h-12 border font-bold ${space === 'home' ? 'border-ink bg-ink text-white' : 'border-rule bg-sheet'}`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaceLocked(true)
                setSpace('office')
              }}
              className={`min-h-12 border font-bold ${space === 'office' ? 'border-ink bg-ink text-white' : 'border-rule bg-sheet'}`}
            >
              Office
            </button>
          </div>
          <div className="mt-2 grid gap-2">
            {state.jobs.map((job) => (
              <button
                key={job.id}
                type="button"
                onClick={() => {
                  setPlaceLocked(true)
                  setSpace('project')
                  setJobId(job.id)
                }}
                className={`min-h-12 border px-3 text-left font-bold ${
                  space === 'project' && jobId === job.id ? 'border-ink bg-ink text-white' : 'border-rule bg-sheet'
                }`}
              >
                {job.name}
              </button>
            ))}
          </div>
        </div>

        {previewProfit && selectedJob ? (
          <p className="border border-rule bg-sheet p-3 text-sm font-semibold">
            {selectedJob.name} after this: spend {formatMoney(previewProfit.spend)} · profit{' '}
            <span className="money text-2xl">{formatSignedMoney(previewProfit.profit)}</span>
          </p>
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

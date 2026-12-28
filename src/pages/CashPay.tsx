import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getJobMoney, getSubcontractorTotals } from '../../shared/calc.ts'
import { useAppState } from '../context/AppState.tsx'
import { formatMoney, todayIso } from '../lib/format.ts'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫']

export function CashPayPage() {
  const state = useAppState()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [digits, setDigits] = useState('')
  const [workerId, setWorkerId] = useState('')
  const [jobId, setJobId] = useState(params.get('job') ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!workerId && state.workers[0]) setWorkerId(state.workers[0].id)
  }, [state.workers, workerId])

  useEffect(() => {
    const preset = params.get('job')
    if (preset) {
      setJobId(preset)
      return
    }
    if (!jobId && state.jobs[0]) setJobId(state.jobs[0].id)
  }, [params, state.jobs, jobId])

  const amount = Number(digits || '0')
  const worker = state.workers.find((item) => item.id === workerId)
  const job = state.jobs.find((item) => item.id === jobId)
  const subTotals = getSubcontractorTotals(state)

  const preview = useMemo(() => {
    if (!job || amount <= 0) return null
    const money = getJobMoney(job, state)
    return job.contractPrice - (money.actualSpend + amount)
  }, [job, amount, state])

  function tap(key: string) {
    if (key === '⌫') {
      setDigits((current) => current.slice(0, -1))
      return
    }
    if (key === '.') {
      setDigits((current) => (current.includes('.') ? current : `${current || '0'}.`))
      return
    }
    setDigits((current) => {
      if (current.includes('.') && current.split('.')[1]?.length === 2) return current
      if (current === '0') return key
      return `${current}${key}`
    })
  }

  async function save() {
    if (!jobId || !workerId || amount <= 0) {
      setError('Enter an amount, worker, and job.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await state.saveCash({
        jobId,
        workerId,
        amount,
        date: todayIso(),
      })
      state.showToast(`Paid ${formatMoney(amount)} to ${worker?.name ?? 'worker'}.`)
      navigate(job ? `/jobs/${job.id}` : '/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save payment.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Cash / sub payout</p>
      <h1 className="mt-1 text-2xl font-bold">Pay a worker</h1>

      <div className="mt-4 border border-rule bg-sheet px-4 py-5 text-right">
        <p className="money text-6xl leading-none">{formatMoney(amount)}</p>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {KEYS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => tap(key)}
            className="money min-h-14 border border-rule bg-sheet text-3xl"
          >
            {key}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="mt-2 min-h-11 w-full border border-ink font-bold"
        onClick={() => setDigits('200')}
      >
        Quick 200
      </button>

      <p className="mt-5 text-xs font-bold uppercase tracking-wide text-muted">Worker / sub</p>
      <div className="mt-2 grid gap-2">
        {state.workers.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setWorkerId(item.id)}
            className={`min-h-12 border px-3 text-left font-bold ${
              workerId === item.id ? 'border-ink bg-ink text-white' : 'border-rule bg-sheet'
            }`}
          >
            {item.name}
            <span className={`ml-2 text-sm font-medium ${workerId === item.id ? 'text-white/80' : 'text-muted'}`}>
              {item.kind === 'subcontractor' ? 'Sub · 1099' : 'Crew'}
            </span>
          </button>
        ))}
      </div>

      <p className="mt-5 text-xs font-bold uppercase tracking-wide text-muted">Job</p>
      <div className="mt-2 grid gap-2">
        {state.jobs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setJobId(item.id)}
            className={`min-h-12 border px-3 text-left font-bold ${
              jobId === item.id ? 'border-ink bg-ink text-white' : 'border-rule bg-sheet'
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>

      {preview !== null && job ? (
        <p className="mt-4 text-sm font-semibold">
          {job.name} profit after this payout:{' '}
          <span className={`money text-2xl ${preview >= 0 ? 'text-good' : 'text-bad'}`}>{formatMoney(preview)}</span>
        </p>
      ) : null}

      {error ? <p className="mt-3 font-semibold text-bad">{error}</p> : null}

      <button
        type="button"
        disabled={saving}
        onClick={() => void save()}
        className="mt-4 min-h-14 w-full border border-ink bg-ink font-bold uppercase tracking-wide text-white disabled:opacity-50"
      >
        {saving ? 'Saving…' : 'Save payment'}
      </button>

      <div className="mt-6 border-t border-rule pt-4">
        <p className="text-xs font-bold uppercase tracking-wide text-muted">1099 sub totals</p>
        {subTotals.map((row) => (
          <div key={row.worker.id} className="flex items-center justify-between border-b border-rule py-2">
            <span className="font-semibold">{row.worker.name}</span>
            <span className="money text-2xl">
              {formatMoney(row.totalPaid)}
              {row.needs1099 ? <span className="ml-2 text-sm font-sans font-bold text-ink">1099</span> : null}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

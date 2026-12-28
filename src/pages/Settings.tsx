import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Job, Worker, WorkerKind } from '../../shared/types.ts'
import { replayDriveNotification } from '../components/DriveBanner.tsx'
import { useAppState } from '../context/AppState.tsx'
import { formatMoney } from '../lib/format.ts'

export function SettingsPage() {
  const state = useAppState()
  const navigate = useNavigate()
  const [businessName, setBusinessName] = useState(state.settings.businessName)
  const [taxRate, setTaxRate] = useState(String(state.settings.taxRate))
  const [mileageRate, setMileageRate] = useState(String(state.settings.mileageRate))
  const [homeWeeklyBudget, setHomeWeeklyBudget] = useState(String(state.settings.homeWeeklyBudget))
  const [homeMonthlyBudget, setHomeMonthlyBudget] = useState(String(state.settings.homeMonthlyBudget))
  const [officeWeeklyBudget, setOfficeWeeklyBudget] = useState(String(state.settings.officeWeeklyBudget))
  const [officeMonthlyBudget, setOfficeMonthlyBudget] = useState(String(state.settings.officeMonthlyBudget))
  const [jobDraft, setJobDraft] = useState<Job | null>(null)
  const [workerDraft, setWorkerDraft] = useState<Worker | null>(null)
  const [jobName, setJobName] = useState('')
  const [address, setAddress] = useState('')
  const [contractPrice, setContractPrice] = useState('')
  const [costBudget, setCostBudget] = useState('')
  const [workerName, setWorkerName] = useState('')
  const [workerKind, setWorkerKind] = useState<WorkerKind>('crew')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setBusinessName(state.settings.businessName)
    setTaxRate(String(state.settings.taxRate))
    setMileageRate(state.settings.mileageRate.toFixed(2))
    setHomeWeeklyBudget(String(state.settings.homeWeeklyBudget))
    setHomeMonthlyBudget(String(state.settings.homeMonthlyBudget))
    setOfficeWeeklyBudget(String(state.settings.officeWeeklyBudget))
    setOfficeMonthlyBudget(String(state.settings.officeMonthlyBudget))
  }, [state.settings])

  async function saveRates(event: FormEvent) {
    event.preventDefault()
    setError(null)
    try {
      await state.saveSettings({
        businessName,
        taxRate: Number(taxRate),
        mileageRate: Number(mileageRate),
        homeWeeklyBudget: Number(homeWeeklyBudget),
        homeMonthlyBudget: Number(homeMonthlyBudget),
        officeWeeklyBudget: Number(officeWeeklyBudget),
        officeMonthlyBudget: Number(officeMonthlyBudget),
      })
      state.showToast('Settings saved.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save settings.')
    }
  }

  async function saveJob(event: FormEvent) {
    event.preventDefault()
    setError(null)
    try {
      await state.saveJob(
        {
          name: jobName,
          address,
          contractPrice: Number(contractPrice),
          costBudget: Number(costBudget),
        },
        jobDraft?.id,
      )
      setJobDraft(null)
      setJobName('')
      setAddress('')
      setContractPrice('')
      setCostBudget('')
      state.showToast(jobDraft ? 'Job updated.' : 'Job added.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save job.')
    }
  }

  async function saveWorker(event: FormEvent) {
    event.preventDefault()
    setError(null)
    try {
      await state.saveWorker({ name: workerName, kind: workerKind }, workerDraft?.id)
      setWorkerDraft(null)
      setWorkerName('')
      setWorkerKind('crew')
      state.showToast(workerDraft ? 'Worker updated.' : 'Worker added.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save worker.')
    }
  }

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Setup</p>
        <h1 className="mt-1 text-2xl font-bold">Name, budgets, and projects</h1>

      <form className="mt-4 space-y-3 border-b border-rule pb-5" onSubmit={(event) => void saveRates(event)}>
        <Field label="Your name" value={businessName} onChange={setBusinessName} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tax rate %" value={taxRate} onChange={setTaxRate} />
          <Field label="Mileage rate $/mi" value={mileageRate} onChange={setMileageRate} />
          <Field label="Home weekly budget" value={homeWeeklyBudget} onChange={setHomeWeeklyBudget} />
          <Field label="Home monthly budget" value={homeMonthlyBudget} onChange={setHomeMonthlyBudget} />
          <Field label="Office weekly budget" value={officeWeeklyBudget} onChange={setOfficeWeeklyBudget} />
          <Field label="Office monthly budget" value={officeMonthlyBudget} onChange={setOfficeMonthlyBudget} />
        </div>
        <button type="submit" className="min-h-11 border border-ink px-4 font-bold">
          Save rates
        </button>
      </form>

      <section className="border-b border-rule py-5">
        <h2 className="text-sm font-bold uppercase tracking-wide">Projects</h2>
        {state.jobs.map((job) => (
          <div key={job.id} className="flex items-start justify-between gap-3 border-b border-rule py-3">
            <div>
              <p className="font-bold">{job.name}</p>
              <p className="text-sm text-muted">{job.address}</p>
              <p className="text-sm">
                Contract {formatMoney(job.contractPrice)} · Budget {formatMoney(job.costBudget)}
              </p>
            </div>
            <button
              type="button"
              className="text-sm font-semibold underline"
              onClick={() => {
                setJobDraft(job)
                setJobName(job.name)
                setAddress(job.address)
                setContractPrice(String(job.contractPrice))
                setCostBudget(String(job.costBudget))
              }}
            >
              Edit
            </button>
          </div>
        ))}
        <form className="mt-3 space-y-2" onSubmit={(event) => void saveJob(event)}>
          <Field label="Job name" value={jobName} onChange={setJobName} />
          <Field label="Site address" value={address} onChange={setAddress} />
          <div className="grid grid-cols-2 gap-2">
            <Field label="Contract price" value={contractPrice} onChange={setContractPrice} />
            <Field label="Cost budget" value={costBudget} onChange={setCostBudget} />
          </div>
          <button type="submit" className="min-h-11 border border-ink px-4 font-bold">
            {jobDraft ? 'Update job' : 'Add job'}
          </button>
        </form>
      </section>

      <section className="border-b border-rule py-5">
        <h2 className="text-sm font-bold uppercase tracking-wide">Workers / subs</h2>
        {state.workers.map((worker) => (
          <div key={worker.id} className="flex items-center justify-between border-b border-rule py-3">
            <div>
              <p className="font-bold">{worker.name}</p>
              <p className="text-sm text-muted">{worker.kind === 'subcontractor' ? 'Subcontractor' : 'Crew'}</p>
            </div>
            <div className="flex gap-3 text-sm font-semibold">
              <button
                type="button"
                className="underline"
                onClick={() => {
                  setWorkerDraft(worker)
                  setWorkerName(worker.name)
                  setWorkerKind(worker.kind)
                }}
              >
                Edit
              </button>
              <button
                type="button"
                className="text-bad underline"
                onClick={() => {
                  if (!window.confirm(`Remove ${worker.name}?`)) return
                  setError(null)
                  void state.removeWorker(worker.id).catch((err: unknown) => {
                    setError(err instanceof Error ? err.message : 'Could not remove worker.')
                  })
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
        <form className="mt-3 space-y-2" onSubmit={(event) => void saveWorker(event)}>
          <Field label="Name" value={workerName} onChange={setWorkerName} />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={`min-h-11 border font-bold ${workerKind === 'crew' ? 'border-ink bg-ink text-white' : 'border-rule'}`}
              onClick={() => setWorkerKind('crew')}
            >
              Crew
            </button>
            <button
              type="button"
              className={`min-h-11 border font-bold ${
                workerKind === 'subcontractor' ? 'border-ink bg-ink text-white' : 'border-rule'
              }`}
              onClick={() => setWorkerKind('subcontractor')}
            >
              Subcontractor
            </button>
          </div>
          <button type="submit" className="min-h-11 border border-ink px-4 font-bold">
            {workerDraft ? 'Update worker' : 'Add worker'}
          </button>
        </form>
      </section>

      <section className="space-y-2 py-5">
        <button
          type="button"
          className="min-h-11 w-full border border-ink font-bold"
          onClick={() => {
            replayDriveNotification()
            navigate('/')
          }}
        >
          Replay drive notification
        </button>
        <button
          type="button"
          className="min-h-11 w-full border border-ink font-bold"
          onClick={() => {
            if (window.confirm('Reset demo jobs, receipts, cash, and mileage?')) {
              void state.resetDemo().then(() => state.showToast('Demo data restored.'))
            }
          }}
        >
          Reset demo data
        </button>
        <button
          type="button"
          className="min-h-11 w-full border border-bad font-bold text-bad"
          onClick={() => {
            if (window.confirm('Clear jobs, receipts, cash, and mileage?')) {
              void state.clearAll().then(() => state.showToast('Ledger cleared.'))
            }
          }}
        >
          Clear all data
        </button>
      </section>

      {error ? <p className="font-semibold text-bad">{error}</p> : null}
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="block">
      <span className="text-xs font-bold uppercase tracking-wide text-muted">{label}</span>
      <input
        className="mt-1 min-h-11 w-full border border-rule bg-sheet px-3"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
      />
    </label>
  )
}

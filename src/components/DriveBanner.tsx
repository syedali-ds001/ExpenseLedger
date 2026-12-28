import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppState } from '../context/AppState.tsx'
import { formatMoney, todayIso } from '../lib/format.ts'

const DISMISS_KEY = 'jobsite-drive-dismissed'
const REPLAY_KEY = 'jobsite-drive-replay'
const DEMO_MILES = 14.2

export function DriveBanner() {
  const { jobs, settings, saveMileage, showToast } = useAppState()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [picking, setPicking] = useState(false)

  const oak = jobs.find((job) => job.name === 'Oak Street') ?? jobs[0]
  const deduction = DEMO_MILES * settings.mileageRate

  useEffect(() => {
    if (jobs.length === 0) return
    const replay = sessionStorage.getItem(REPLAY_KEY) === '1'
    const dismissed = sessionStorage.getItem(DISMISS_KEY) === '1'
    if (dismissed && !replay) return
    const timer = window.setTimeout(() => {
      setVisible(true)
      sessionStorage.removeItem(REPLAY_KEY)
    }, 2200)
    return () => window.clearTimeout(timer)
  }, [jobs.length])

  if (!visible || !oak) return null

  async function logTo(jobId: string, jobName: string, address: string) {
    await saveMileage({
      jobId,
      date: todayIso(),
      miles: DEMO_MILES,
      address,
    })
    sessionStorage.setItem(DISMISS_KEY, '1')
    setVisible(false)
    showToast(`Logged ${DEMO_MILES.toFixed(1)} mi to ${jobName}.`)
  }

  function dismiss() {
    sessionStorage.setItem(DISMISS_KEY, '1')
    setVisible(false)
  }

  return (
    <div className="slide-down fixed inset-x-3 top-3 z-50 mx-auto max-w-lg border border-ink bg-sheet p-4 shadow-[0_8px_24px_rgba(24,24,27,0.12)]">
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Drive detected</p>
      <p className="mt-2 text-base font-semibold text-ink">
        Drove {DEMO_MILES.toFixed(1)} mi to {oak.name}{' '}
        <span className="money text-xl text-good">({formatMoney(deduction)} deduction)</span>
        {' — '}Log to {oak.name}?
      </p>
      {picking ? (
        <div className="mt-3 grid gap-2">
          {jobs.map((job) => (
            <button
              key={job.id}
              type="button"
              className="min-h-11 border border-rule px-3 text-left font-semibold"
              onClick={() => void logTo(job.id, job.name, job.address)}
            >
              {job.name}
              <span className="mt-0.5 block text-sm font-medium text-muted">{job.address}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            className="min-h-11 border border-ink bg-ink font-bold text-white"
            onClick={() => void logTo(oak.id, oak.name, oak.address)}
          >
            Yes
          </button>
          <button
            type="button"
            className="min-h-11 border border-ink font-bold"
            onClick={() => setPicking(true)}
          >
            Pick Job
          </button>
          <button type="button" className="min-h-11 border border-rule font-bold text-muted" onClick={dismiss}>
            Dismiss
          </button>
        </div>
      )}
      <button
        type="button"
        className="mt-2 text-xs font-semibold text-muted underline"
        onClick={() => {
          dismiss()
          navigate('/settings')
        }}
      >
        Mileage settings
      </button>
    </div>
  )
}

export function replayDriveNotification(): void {
  sessionStorage.removeItem(DISMISS_KEY)
  sessionStorage.setItem(REPLAY_KEY, '1')
}

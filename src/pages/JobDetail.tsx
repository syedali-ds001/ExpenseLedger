import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getJobMoney, jobCash, jobMileage, jobPurchases } from '../../shared/calc.ts'
import { ReceiptThumb } from '../components/ReceiptThumb.tsx'
import { SpendBar } from '../components/SpendBar.tsx'
import { useAppState } from '../context/AppState.tsx'
import {
  formatDate,
  formatMiles,
  formatMoney,
  formatSignedMoney,
  moneyClass,
  todayIso,
} from '../lib/format.ts'

export function JobDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const state = useAppState()
  const job = state.jobs.find((item) => item.id === id)
  const [miles, setMiles] = useState('')
  const [tripDate, setTripDate] = useState(todayIso())

  if (!job) {
    return (
      <div>
        <p className="font-semibold">Job not found.</p>
        <Link to="/" className="mt-2 inline-block underline">
          Back to money
        </Link>
      </div>
    )
  }

  const money = getJobMoney(job, state)
  const purchases = jobPurchases(state.purchases, job.id)
  const payments = jobCash(state.cashPayments, job.id)
  const trips = jobMileage(state.mileage, job.id)
  const workersById = new Map(state.workers.map((worker) => [worker.id, worker]))

  async function addMiles(event: FormEvent) {
    event.preventDefault()
    if (!job) return
    const value = Number(miles)
    if (!Number.isFinite(value) || value <= 0) return
    await state.saveMileage({
      jobId: job.id,
      date: tripDate,
      miles: value,
      address: job.address,
    })
    setMiles('')
    state.showToast(`Logged ${value.toFixed(1)} mi to ${job.name}.`)
  }

  async function onDeleteJob() {
    if (!job) return
    if (!window.confirm(`Delete ${job.name} and its ledger?`)) return
    await state.removeJob(job.id)
    navigate('/')
  }

  return (
    <div>
      <Link to="/" className="text-sm font-semibold text-muted">
        ← Money
      </Link>
      <div className="mt-2 flex items-start justify-between gap-3 border-b border-rule pb-4">
        <div>
          <h1 className="text-2xl font-bold">{job.name}</h1>
          <p className="text-sm text-muted">{job.address}</p>
        </div>
        <p className={`money text-5xl leading-none ${moneyClass(money.netProfit)}`}>
          {formatSignedMoney(money.netProfit)}
        </p>
      </div>

      <div className="border-b border-rule py-4">
        <SpendBar spend={money.actualSpend} contract={job.contractPrice} />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Stat label="Contract" value={formatMoney(job.contractPrice)} />
          <Stat label="Cost budget" value={formatMoney(job.costBudget)} />
          <Stat label="Actual spend" value={formatMoney(money.actualSpend)} />
          <Stat
            label={money.budgetVariance >= 0 ? 'Budget saved' : 'Budget overrun'}
            value={formatMoney(Math.abs(money.budgetVariance))}
            tone={money.budgetVariance}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 border-b border-rule py-4">
        <Link
          to={`/receipt?job=${job.id}`}
          className="flex min-h-12 items-center justify-center bg-safety font-bold uppercase tracking-wide text-white"
        >
          Receipt
        </Link>
        <Link
          to={`/cash?job=${job.id}`}
          className="flex min-h-12 items-center justify-center border border-ink font-bold uppercase tracking-wide"
        >
          Cash payout
        </Link>
      </div>

      <section className="border-b border-rule py-4">
        <h2 className="text-sm font-bold uppercase tracking-wide">Receipts</h2>
        {purchases.length === 0 ? <p className="mt-2 text-muted">No receipts yet.</p> : null}
        {purchases.map((purchase) => (
          <div key={purchase.id} className="flex gap-3 border-b border-rule py-3 last:border-b-0">
            {purchase.receiptFileId ? (
              <ReceiptThumb receiptFileId={purchase.receiptFileId} alt={`${purchase.store} receipt`} />
            ) : (
              <div className="flex h-14 w-11 items-center justify-center border border-dashed border-rule text-[10px] font-bold text-muted">
                No pic
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex justify-between gap-3">
                <p className="font-bold">{purchase.store}</p>
                <p className="money text-2xl">{formatMoney(purchase.amount)}</p>
              </div>
              <p className="text-sm text-muted">
                {purchase.category} · {formatDate(purchase.date)}
              </p>
              <div className="mt-1 flex gap-3 text-sm font-semibold">
                <button
                  type="button"
                  className="underline"
                  onClick={() => {
                    const next = window.prompt('Amount', String(purchase.amount))
                    if (!next) return
                    void state.savePurchase(
                      {
                        space: 'project',
                        jobId: purchase.jobId,
                        store: purchase.store,
                        date: purchase.date,
                        amount: Number(next),
                        category: purchase.category,
                        notes: purchase.notes,
                      },
                      null,
                      purchase.id,
                    )
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="text-bad underline"
                  onClick={() => {
                    if (window.confirm(`Delete ${purchase.store} receipt?`)) {
                      void state.removePurchase(purchase.id)
                    }
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </section>

      <section className="border-b border-rule py-4">
        <h2 className="text-sm font-bold uppercase tracking-wide">Cash / labor</h2>
        {payments.length === 0 ? <p className="mt-2 text-muted">No payouts yet.</p> : null}
        {payments.map((payment) => {
          const worker = workersById.get(payment.workerId)
          return (
            <div key={payment.id} className="flex items-start justify-between gap-3 border-b border-rule py-3 last:border-b-0">
              <div>
                <p className="font-bold">{worker?.name ?? 'Worker'}</p>
                <p className="text-sm text-muted">
                  {formatDate(payment.date)}
                  {worker?.kind === 'subcontractor' ? ' · 1099 sub' : ' · Crew'}
                </p>
                <div className="mt-1 flex gap-3 text-sm font-semibold">
                  <button
                    type="button"
                    className="underline"
                    onClick={() => {
                      const next = window.prompt('Amount', String(payment.amount))
                      if (!next) return
                      void state.saveCash(
                        {
                          jobId: payment.jobId,
                          workerId: payment.workerId,
                          amount: Number(next),
                          date: payment.date,
                          notes: payment.notes,
                        },
                        payment.id,
                      )
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-bad underline"
                    onClick={() => {
                      if (window.confirm('Delete this payout?')) void state.removeCash(payment.id)
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
              <p className="money text-2xl">{formatMoney(payment.amount)}</p>
            </div>
          )
        })}
      </section>

      <section className="border-b border-rule py-4">
        <h2 className="text-sm font-bold uppercase tracking-wide">Site mileage</h2>
        <p className="mt-1 text-sm text-muted">
          {formatMiles(money.miles)} · {formatMoney(money.mileageDeduction)} deduction at{' '}
          {formatMoney(state.settings.mileageRate)}/mi
        </p>
        {trips.map((trip) => (
          <div key={trip.id} className="flex items-start justify-between gap-3 border-b border-rule py-3">
            <div>
              <p className="font-bold">{formatMiles(trip.miles)}</p>
              <p className="text-sm text-muted">
                {formatDate(trip.date)} · {trip.address}
              </p>
            </div>
            <button
              type="button"
              className="text-sm font-semibold text-bad underline"
              onClick={() => {
                if (window.confirm('Delete this trip?')) void state.removeMileage(trip.id)
              }}
            >
              Delete
            </button>
          </div>
        ))}
        <form className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]" onSubmit={(event) => void addMiles(event)}>
          <input
            type="date"
            className="min-h-11 min-w-0 border border-rule bg-sheet px-2"
            value={tripDate}
            onChange={(event) => setTripDate(event.target.value)}
          />
          <input
            inputMode="decimal"
            placeholder="Miles"
            className="min-h-11 min-w-0 border border-rule bg-sheet px-2"
            value={miles}
            onChange={(event) => setMiles(event.target.value)}
          />
          <button type="submit" className="col-span-2 min-h-11 border border-ink px-3 font-bold sm:col-span-1">
            Log
          </button>
        </form>
      </section>

      <button type="button" className="mt-4 text-sm font-semibold text-bad underline" onClick={() => void onDeleteJob()}>
        Delete job
      </button>
    </div>
  )
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone?: number
}) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-wide text-muted">{label}</p>
      <p className={`money text-3xl ${tone === undefined ? 'text-ink' : moneyClass(tone)}`}>{value}</p>
    </div>
  )
}

import { NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { SPACE_FILTERS, type SpaceFilter } from '../../shared/types.ts'
import { useAppState } from '../context/AppState.tsx'
import { DriveBanner } from './DriveBanner.tsx'
import { SpaceSwitcher } from './SpaceSwitcher.tsx'

const links = [
  { to: '/', label: 'Money' },
  { to: '/cash', label: 'Cash' },
  { to: '/tax', label: 'Tax' },
  { to: '/settings', label: 'Setup' },
]

export function Layout() {
  const { settings, toast, loading, error, refresh } = useAppState()
  const location = useLocation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const onHome = location.pathname === '/'
  const raw = params.get('space')
  const space: SpaceFilter = SPACE_FILTERS.includes(raw as SpaceFilter) ? (raw as SpaceFilter) : 'all'

  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[220px_1fr]">
      <aside className="hidden border-r border-rule bg-sheet lg:flex lg:flex-col">
        <div className="border-b border-rule px-5 py-5">
          <p className="money text-3xl leading-none">LEDGERSNAP</p>
          <p className="mt-2 text-sm text-muted">{settings.businessName}</p>
        </div>
        <nav className="flex flex-1 flex-col">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `border-b border-rule px-5 py-3 text-sm font-bold uppercase tracking-wide ${
                  isActive ? 'bg-paper text-ink' : 'text-muted'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4">
          <NavLink
            to="/receipt"
            className="flex min-h-12 items-center justify-center bg-safety font-bold uppercase tracking-wide text-white"
          >
            Scan Receipt
          </NavLink>
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="border-b border-rule bg-sheet px-4 py-3 lg:px-8">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="money text-3xl leading-none lg:hidden">LEDGERSNAP</p>
              <p className="text-sm text-muted">{settings.businessName}</p>
            </div>
            <NavLink
              to="/receipt"
              className="inline-flex min-h-11 items-center bg-safety px-3 text-sm font-bold uppercase tracking-wide text-white lg:hidden"
            >
              Scan Receipt
            </NavLink>
          </div>
          <div className="mt-3">
            <SpaceSwitcher
              value={space}
              onChange={(next) => {
                const updated = new URLSearchParams(params)
                updated.set('space', next)
                navigate({ pathname: '/', search: updated.toString() })
              }}
            />
          </div>
        </header>

        <main className="safe-bottom flex-1 px-4 py-4 lg:px-8">
          {loading ? (
            <p className="text-muted">Loading ledger…</p>
          ) : error ? (
            <div className="border border-bad bg-sheet p-4">
              <p className="font-semibold text-bad">{error}</p>
              <button type="button" className="mt-3 font-semibold underline" onClick={() => void refresh()}>
                Try again
              </button>
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-sheet lg:hidden">
        <div className="grid grid-cols-5">
          <Tab to="/" label="Money" />
          <Tab to="/cash" label="Cash" />
          <NavLink
            to="/receipt"
            className="flex min-h-14 items-center justify-center bg-safety text-xs font-bold uppercase tracking-wide text-white"
          >
            Scan
          </NavLink>
          <Tab to="/tax" label="Tax" />
          <Tab to="/settings" label="Setup" />
        </div>
      </nav>

      {onHome ? <DriveBanner /> : null}

      {toast ? (
        <div className="fixed inset-x-4 bottom-20 z-50 border border-ink bg-ink px-4 py-3 text-sm font-semibold text-white lg:bottom-6 lg:left-auto lg:right-6 lg:max-w-md">
          {toast}
        </div>
      ) : null}
    </div>
  )
}

function Tab({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `flex min-h-14 items-center justify-center text-xs font-bold uppercase tracking-wide ${
          isActive ? 'bg-paper text-ink' : 'text-muted'
        }`
      }
    >
      {label}
    </NavLink>
  )
}

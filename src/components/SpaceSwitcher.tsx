import { useSearchParams } from 'react-router-dom'
import type { SpaceFilter } from '../../shared/types.ts'
import { SPACE_FILTERS } from '../../shared/types.ts'

const LABELS: Record<SpaceFilter, string> = {
  all: 'All',
  projects: 'Projects',
  home: 'Home',
  office: 'Office',
}

export function useSpaceFilter(): [SpaceFilter, (next: SpaceFilter) => void] {
  const [params, setParams] = useSearchParams()
  const raw = params.get('space')
  const space: SpaceFilter = SPACE_FILTERS.includes(raw as SpaceFilter) ? (raw as SpaceFilter) : 'all'
  function setSpace(next: SpaceFilter) {
    const updated = new URLSearchParams(params)
    updated.set('space', next)
    setParams(updated, { replace: true })
  }
  return [space, setSpace]
}

export function SpaceSwitcher({
  value,
  onChange,
}: {
  value: SpaceFilter
  onChange: (next: SpaceFilter) => void
}) {
  return (
    <div className="grid grid-cols-4 border border-ink" role="tablist" aria-label="What are you looking at?">
      {SPACE_FILTERS.map((item) => (
        <button
          key={item}
          type="button"
          role="tab"
          aria-selected={value === item}
          onClick={() => onChange(item)}
          className={`min-h-11 px-1 text-sm font-bold ${value === item ? 'bg-ink text-white' : 'bg-sheet text-ink'}`}
        >
          {LABELS[item]}
        </button>
      ))}
    </div>
  )
}

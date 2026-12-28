import type { PurchaseCategory, Space } from './types.ts'

export interface Detection {
  category: PurchaseCategory
  space: Space
  reason: string
}

interface Rule {
  category: PurchaseCategory
  space: Space
  reason: string
  patterns: RegExp[]
}

const RULES: Rule[] = [
  {
    category: 'Groceries',
    space: 'home',
    reason: 'Looks like groceries',
    patterns: [/costco/i, /grocery/i, /groceries/i, /kroger/i, /safeway/i, /aldi/i, /trader joe/i],
  },
  {
    category: 'Office Supplies',
    space: 'office',
    reason: 'Looks like office supplies',
    patterns: [/staples/i, /office depot/i, /office supply/i, /toner/i, /printer paper/i],
  },
  {
    category: 'Labor / Salaries',
    space: 'project',
    reason: 'Looks like labor or salary',
    patterns: [/carlos/i, /\blabor\b/i, /salary/i, /payroll/i, /\bcrew\b/i],
  },
  {
    category: 'Gas / Fuel',
    space: 'home',
    reason: 'Looks like fuel',
    patterns: [/shell/i, /chevron/i, /exxon/i, /fuel/i, /gas station/i, /\bgas\b/i],
  },
  {
    category: 'Materials',
    space: 'project',
    reason: 'Looks like job materials',
    patterns: [/home depot/i, /lowe'?s/i, /lumber/i, /\btile\b/i, /ferguson/i, /84 lumber/i, /abc supply/i],
  },
  {
    category: 'Utilities & Rent',
    space: 'office',
    reason: 'Looks like an office bill',
    patterns: [/internet/i, /comcast/i, /wifi/i, /fiber/i],
  },
  {
    category: 'Utilities & Rent',
    space: 'home',
    reason: 'Looks like a household bill',
    patterns: [/electric/i, /utility/i, /utilities/i, /power bill/i, /\brent\b/i, /water bill/i],
  },
  {
    category: 'Equipment',
    space: 'project',
    reason: 'Looks like equipment',
    patterns: [/sunbelt/i, /rental/i, /equipment/i],
  },
  {
    category: 'Meals & Other',
    space: 'office',
    reason: 'Looks like a meal',
    patterns: [/lunch/i, /dinner/i, /restaurant/i, /coffee/i, /\bmeal\b/i, /cafe/i],
  },
]

export function detectReceipt(text: string): Detection | null {
  const haystack = text.trim()
  if (!haystack) return null
  for (const rule of RULES) {
    if (rule.patterns.some((pattern) => pattern.test(haystack))) {
      return { category: rule.category, space: rule.space, reason: rule.reason }
    }
  }
  return null
}

export function suggestJobId(text: string, jobs: { id: string; name: string }[]): string | null {
  const haystack = text.toLowerCase()
  const named = jobs.find((job) => haystack.includes(job.name.toLowerCase()))
  if (named) return named.id
  const hints: Array<[string, string]> = [
    ['maple', 'Maple Street'],
    ['oak', 'Oak Street'],
    ['bathroom', 'Office Bathroom'],
    ['cedar', 'Cedar Ave Roof'],
    ['pine', 'Pine Court Deck'],
  ]
  for (const [hint, name] of hints) {
    if (haystack.includes(hint)) {
      const job = jobs.find((item) => item.name === name)
      if (job) return job.id
    }
  }
  return null
}

export interface SampleReceipt {
  id: string
  title: string
  store: string
  amount: number
  notes: string
  file: string
}

export const SAMPLE_RECEIPTS: SampleReceipt[] = [
  {
    id: 'depot',
    title: 'Home Depot — Lumber & Tile',
    store: 'Home Depot',
    amount: 186.42,
    notes: 'Lumber, tile, and screws',
    file: '/samples/home-depot-lumber-tile.svg',
  },
  {
    id: 'shell',
    title: 'Shell Gas Station — Fuel',
    store: 'Shell Gas Station',
    amount: 54.18,
    notes: 'Fuel fill-up',
    file: '/samples/shell-fuel.svg',
  },
  {
    id: 'carlos',
    title: 'Carlos Crew — Labor/Salary',
    store: 'Carlos Crew',
    amount: 200,
    notes: 'Labor / salary for a crew day',
    file: '/samples/carlos-labor.svg',
  },
  {
    id: 'costco',
    title: 'Costco — Home Groceries',
    store: 'Costco',
    amount: 128.9,
    notes: 'Groceries for home',
    file: '/samples/costco-groceries.svg',
  },
  {
    id: 'staples',
    title: 'Staples — Office Supplies',
    store: 'Staples',
    amount: 67.4,
    notes: 'Office supplies, paper, and toner',
    file: '/samples/staples-office.svg',
  },
]

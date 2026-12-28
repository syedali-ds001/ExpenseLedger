import type {
  AppState,
  CashPayment,
  Job,
  MileageTrip,
  Purchase,
  ReceiptFileMeta,
  Space,
  Worker,
} from '../shared/types.ts'
import { defaultSettings } from '../shared/types.ts'
import { buildReceiptSvg } from './receipts.ts'

export const SCHEMA_VERSION = 3

export interface SeedReceiptFile {
  id: string
  mimeType: string
  contents: string
}

export interface SeedBundle {
  state: AppState
  receipts: ReceiptFileMeta[]
  files: SeedReceiptFile[]
}

const now = '2026-12-20T15:00:00.000Z'

export function createSeedBundle(): SeedBundle {
  const jobs: Job[] = [
    {
      id: 'job-office-bath',
      name: 'Office Bathroom',
      address: '220 Commerce Blvd, Suite 110',
      contractPrice: 6400,
      costBudget: 5200,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'job-oak',
      name: 'Oak Street',
      address: '1842 Oak Street',
      contractPrice: 8500,
      costBudget: 7800,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'job-maple',
      name: 'Maple Street',
      address: '91 Maple Street',
      contractPrice: 18400,
      costBudget: 16000,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'job-cedar',
      name: 'Cedar Ave Roof',
      address: '705 Cedar Avenue',
      contractPrice: 14200,
      costBudget: 9400,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'job-pine',
      name: 'Pine Court Deck',
      address: '33 Pine Court',
      contractPrice: 9800,
      costBudget: 6400,
      createdAt: now,
      updatedAt: now,
    },
  ]

  const workers: Worker[] = [
    { id: 'worker-carlos', name: 'Carlos', kind: 'crew', createdAt: now, updatedAt: now },
    { id: 'worker-mike', name: 'Mike', kind: 'crew', createdAt: now, updatedAt: now },
    {
      id: 'worker-jr',
      name: 'J&R Plumbing Sub',
      kind: 'subcontractor',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'worker-apex',
      name: 'Apex Electric Sub',
      kind: 'subcontractor',
      createdAt: now,
      updatedAt: now,
    },
  ]

  const purchases: Purchase[] = [
    purchase('buy-01', 'project', 'job-office-bath', 'Home Depot', '2026-12-04', 1280, 'Materials', 'Vanity, drywall, and fasteners.', 'file-01'),
    purchase('buy-02', 'project', 'job-office-bath', 'Ferguson', '2026-12-08', 2140, 'Materials', 'Toilet, valve, and trim kit.', 'file-02'),
    purchase('buy-03', 'project', 'job-office-bath', 'City of Riverton', '2026-12-02', 185, 'Meals & Other', 'Bathroom remodel permit.', null),
    purchase('buy-04', 'project', 'job-oak', 'ABC Supply', '2026-12-06', 3120, 'Materials', 'Siding repair materials.', 'file-03'),
    purchase('buy-05', 'project', 'job-oak', 'Home Depot', '2026-12-09', 640, 'Materials', 'Flashing, caulk, and house wrap.', null),
    purchase('buy-06', 'project', 'job-maple', '84 Lumber', '2026-11-21', 4860, 'Materials', 'Framing lumber and sheathing.', 'file-04'),
    purchase('buy-07', 'project', 'job-maple', 'Home Depot', '2026-12-03', 1540, 'Materials', 'Windows hardware and insulation.', 'file-05'),
    purchase('buy-08', 'project', 'job-maple', 'Sunbelt Rentals', '2026-12-05', 890, 'Equipment', 'Scaffold rental for two weeks.', null),
    purchase('buy-09', 'project', 'job-cedar', 'ABC Supply', '2026-12-12', 4120, 'Materials', 'Architectural shingles and underlayment.', 'file-06'),
    purchase('buy-10', 'project', 'job-cedar', 'Bin There Dumpster', '2026-12-11', 410, 'Equipment', 'Tear-off dumpster.', null),
    purchase('buy-11', 'project', 'job-pine', '84 Lumber', '2026-12-16', 2100, 'Materials', 'Cedar decking and posts.', 'file-07'),
    purchase('buy-12', 'project', 'job-cedar', 'Home Depot', '2026-12-28', 86.4, 'Materials', 'Ridge cap and coil nails.', 'file-08'),
    purchase('buy-13', 'home', null, 'City Power', '2026-12-02', 142.8, 'Utilities & Rent', 'Home electric bill.', 'file-09'),
    purchase('buy-14', 'home', null, 'Costco', '2026-12-07', 164.22, 'Groceries', 'Weekly groceries.', 'file-10'),
    purchase('buy-15', 'home', null, 'Shell Gas Station', '2026-12-13', 48.6, 'Gas / Fuel', 'Household fuel.', null),
    purchase('buy-16', 'home', null, 'Costco', '2026-12-19', 91.15, 'Groceries', 'Groceries and household supplies.', null),
    purchase('buy-17', 'home', null, 'Costco', '2026-12-28', 128.9, 'Groceries', 'Groceries for the week.', 'file-11'),
    purchase('buy-18', 'home', null, 'Shell Gas Station', '2026-12-28', 41.15, 'Gas / Fuel', 'Fuel fill-up.', null),
    purchase('buy-19', 'office', null, 'Staples', '2026-12-03', 72.4, 'Office Supplies', 'Paper, toner, and folders.', 'file-12'),
    purchase('buy-20', 'office', null, 'Fiber Internet', '2026-12-05', 89.99, 'Utilities & Rent', 'Office internet.', null),
    purchase('buy-21', 'office', null, 'Corner Cafe', '2026-12-11', 64.8, 'Meals & Other', 'Team lunch.', null),
    purchase('buy-22', 'office', null, 'Staff Payroll', '2026-12-15', 1800, 'Labor / Salaries', 'Office staff salary.', null),
    purchase('buy-23', 'office', null, 'Staples', '2026-12-28', 54.3, 'Office Supplies', 'Notebooks and printer ink.', 'file-13'),
    purchase('buy-24', 'office', null, 'Corner Cafe', '2026-12-28', 38.75, 'Meals & Other', 'Team lunch.', null),
  ]

  const cashPayments: CashPayment[] = [
    cash('cash-01', 'job-office-bath', 'worker-jr', 2400, '2026-12-10', 'Rough-in and trim plumbing.'),
    cash('cash-02', 'job-office-bath', 'worker-carlos', 840, '2026-12-12', 'Demo and tile prep.'),
    cash('cash-03', 'job-oak', 'worker-mike', 2200, '2026-12-13', 'Siding crew lead.'),
    cash('cash-04', 'job-oak', 'worker-carlos', 1640, '2026-12-14', 'Helper days on Oak Street.'),
    cash('cash-05', 'job-maple', 'worker-carlos', 3200, '2026-12-08', 'Framing crew.'),
    cash('cash-06', 'job-maple', 'worker-mike', 2810, '2026-12-15', 'Finish carpentry.'),
    cash('cash-07', 'job-maple', 'worker-apex', 1900, '2026-12-17', 'Rough electrical.'),
    cash('cash-08', 'job-cedar', 'worker-mike', 2800, '2026-12-18', 'Roof tear-off and install.'),
    cash('cash-09', 'job-pine', 'worker-carlos', 1800, '2026-12-19', 'Deck framing.'),
  ]

  const mileage: MileageTrip[] = [
    trip('mi-01', 'job-maple', '2026-12-18', 12.4, '91 Maple Street'),
    trip('mi-02', 'job-cedar', '2026-12-15', 18, '705 Cedar Avenue'),
    trip('mi-03', 'job-office-bath', '2026-12-11', 6.8, '220 Commerce Blvd, Suite 110'),
    trip('mi-04', 'job-pine', '2026-12-19', 9.6, '33 Pine Court'),
  ]

  const receiptSpecs = [
    { id: 'file-01', vendor: 'Home Depot', amount: 1280, date: '2026-12-04', jobName: 'Office Bathroom', items: ['Vanity 36"', 'Drywall 1/2"', 'Fasteners'] },
    { id: 'file-02', vendor: 'Ferguson', amount: 2140, date: '2026-12-08', jobName: 'Office Bathroom', items: ['Toilet', 'Shower valve', 'Trim kit'] },
    { id: 'file-03', vendor: 'ABC Supply', amount: 3120, date: '2026-12-06', jobName: 'Oak Street', items: ['Lap siding', 'House wrap', 'Coil nails'] },
    { id: 'file-04', vendor: '84 Lumber', amount: 4860, date: '2026-11-21', jobName: 'Maple Street', items: ['2x6 framing', 'OSB sheathing', 'LVL beam'] },
    { id: 'file-05', vendor: 'Home Depot', amount: 1540, date: '2026-12-03', jobName: 'Maple Street', items: ['Insulation', 'Window flashing', 'Hardware'] },
    { id: 'file-06', vendor: 'ABC Supply', amount: 4120, date: '2026-12-12', jobName: 'Cedar Ave Roof', items: ['Shingles', 'Underlayment', 'Ridge vent'] },
    { id: 'file-07', vendor: '84 Lumber', amount: 2100, date: '2026-12-16', jobName: 'Pine Court Deck', items: ['Cedar decking', '6x6 posts', 'Joist hangers'] },
    { id: 'file-08', vendor: 'Home Depot', amount: 86.4, date: '2026-12-28', jobName: 'Cedar Ave Roof', items: ['Ridge cap', 'Coil nails'] },
    { id: 'file-09', vendor: 'City Power', amount: 142.8, date: '2026-12-02', jobName: 'Home', items: ['Electric service'] },
    { id: 'file-10', vendor: 'Costco', amount: 164.22, date: '2026-12-07', jobName: 'Home', items: ['Groceries'] },
    { id: 'file-11', vendor: 'Costco', amount: 128.9, date: '2026-12-28', jobName: 'Home', items: ['Groceries'] },
    { id: 'file-12', vendor: 'Staples', amount: 72.4, date: '2026-12-03', jobName: 'Office', items: ['Paper', 'Toner'] },
    { id: 'file-13', vendor: 'Staples', amount: 54.3, date: '2026-12-28', jobName: 'Office', items: ['Notebooks', 'Ink'] },
  ]

  return {
    state: {
      jobs,
      workers,
      purchases,
      cashPayments,
      mileage,
      settings: {
        ...defaultSettings(),
        businessName: 'My Ledger',
      },
    },
    receipts: receiptSpecs.map((spec) => ({
      id: spec.id,
      mimeType: 'image/svg+xml',
      originalName: `${spec.vendor.replaceAll(' ', '-').toLowerCase()}-receipt.svg`,
    })),
    files: receiptSpecs.map((spec) => ({
      id: spec.id,
      mimeType: 'image/svg+xml',
      contents: buildReceiptSvg(spec),
    })),
  }
}

export function emptyState(): AppState {
  return {
    jobs: [],
    workers: [],
    purchases: [],
    cashPayments: [],
    mileage: [],
    settings: defaultSettings(),
  }
}

function purchase(
  id: string,
  space: Space,
  jobId: string | null,
  store: string,
  date: string,
  amount: number,
  category: Purchase['category'],
  notes: string,
  receiptFileId: string | null,
): Purchase {
  return {
    id,
    space,
    jobId,
    store,
    date,
    amount,
    category,
    notes,
    receiptFileId,
    createdAt: now,
    updatedAt: now,
  }
}

function cash(
  id: string,
  jobId: string,
  workerId: string,
  amount: number,
  date: string,
  notes: string,
): CashPayment {
  return { id, jobId, workerId, amount, date, notes, createdAt: now, updatedAt: now }
}

function trip(
  id: string,
  jobId: string,
  date: string,
  miles: number,
  address: string,
): MileageTrip {
  return { id, jobId, date, miles, address, createdAt: now, updatedAt: now }
}

export function buildReceiptSvg(options: {
  vendor: string
  amount: number
  date: string
  jobName: string
  items: string[]
}): string {
  const amount = options.amount.toFixed(2)
  const lines = options.items
    .slice(0, 5)
    .map((item, index) => {
      const y = 168 + index * 22
      return `<text x="28" y="${y}" font-size="13" fill="#334155">${escapeXml(item)}</text>`
    })
    .join('')

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="320" height="420" viewBox="0 0 320 420">
  <rect width="320" height="420" fill="#f8fafc"/>
  <rect x="12" y="12" width="296" height="396" rx="4" fill="#ffffff" stroke="#cbd5e1"/>
  <text x="160" y="48" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#18181b">${escapeXml(options.vendor)}</text>
  <text x="160" y="70" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" fill="#64748b">SALES RECEIPT</text>
  <line x1="28" y1="86" x2="292" y2="86" stroke="#e2e8f0"/>
  <text x="28" y="110" font-family="Arial, sans-serif" font-size="13" fill="#334155">Date: ${escapeXml(options.date)}</text>
  <text x="28" y="132" font-family="Arial, sans-serif" font-size="13" fill="#334155">Job: ${escapeXml(options.jobName)}</text>
  <line x1="28" y1="146" x2="292" y2="146" stroke="#e2e8f0"/>
  ${lines}
  <line x1="28" y1="300" x2="292" y2="300" stroke="#e2e8f0"/>
  <text x="28" y="332" font-family="Arial, sans-serif" font-size="14" fill="#0f172a">TOTAL</text>
  <text x="292" y="332" text-anchor="end" font-family="Arial, sans-serif" font-size="20" font-weight="700" fill="#18181b">$${amount}</text>
  <text x="160" y="372" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#94a3b8">Keep this receipt for job costing</text>
</svg>`
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

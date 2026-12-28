export function publicUrl(path: string): string {
  const clean = path.replace(/^\//, '')
  const base = import.meta.env.BASE_URL || './'
  if (base === './' || base === '.' || base === '') return clean
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`
}

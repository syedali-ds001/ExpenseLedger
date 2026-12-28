import { useEffect, useState } from 'react'
import { receiptFileUrl } from '../api.ts'

export function ReceiptThumb({
  receiptFileId,
  alt,
}: {
  receiptFileId: string
  alt: string
}) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="h-14 w-11 shrink-0 overflow-hidden border border-rule bg-sheet"
      >
        <img src={receiptFileUrl(receiptFileId)} alt={alt} className="h-full w-full object-cover" />
      </button>
      {open ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/80 p-4">
          <button className="absolute inset-0" aria-label="Close receipt" onClick={() => setOpen(false)} />
          <img
            src={receiptFileUrl(receiptFileId)}
            alt={alt}
            className="relative z-10 max-h-[88dvh] max-w-full border border-rule bg-sheet"
          />
        </div>
      ) : null}
    </>
  )
}

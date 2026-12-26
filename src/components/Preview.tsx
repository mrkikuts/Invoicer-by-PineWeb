import { useEffect, useRef, useState } from 'react'
import type { Invoice, Supplier } from '../lib/invoice'

export function Preview({ invoice, supplier, logo }: { invoice: Invoice; supplier: Supplier; logo: string }) {
  const host = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')

  useEffect(() => {
    let stale = false
    const timer = setTimeout(async () => {
      try {
        const { createPdf, drawPdf } = await import('../pdf/render')
        const pages = await drawPdf(await createPdf(invoice, supplier, logo), 1240)
        if (stale) return
        host.current?.replaceChildren(...pages)
        setState('ready')
      } catch (e) {
        console.error(e)
        if (!stale) setState('failed')
      }
    }, 300)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [invoice, supplier, logo])

  return (
    <div className="preview">
      {state === 'loading' && <p className="sheet-message">Gatavo priekšskatījumu…</p>}
      {state === 'failed' && <p className="sheet-message">Priekšskatījumu neizdevās parādīt. Pārlādē lapu; ievadītais ir saglabāts.</p>}
      <div ref={host} role="img" aria-label={`Rēķina ${invoice.number} priekšskatījums`} hidden={state !== 'ready'} />
    </div>
  )
}

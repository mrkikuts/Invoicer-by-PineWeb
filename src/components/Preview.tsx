import { useEffect, useRef, useState } from 'react'
import type { Invoice, Supplier } from '../lib/invoice'

interface Props {
  invoice: Invoice
  supplier: Supplier
  logo: string
  width?: number
  /** For thumbnails that have a text label next to them. */
  decorative?: boolean
}

export function Preview({ invoice, supplier, logo, width = 1240, decorative = false }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')

  useEffect(() => {
    let stale = false
    const timer = setTimeout(async () => {
      try {
        const { createPdf, drawPdf } = await import('../pdf/render')
        const pages = await drawPdf(await createPdf(invoice, supplier, logo), width)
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
  }, [invoice, supplier, logo, width])

  return (
    <div className="preview" aria-hidden={decorative || undefined}>
      {state === 'loading' && <p className="sheet-message">{!decorative && 'Gatavo priekšskatījumu…'}</p>}
      {state === 'failed' && <p className="sheet-message">{!decorative && 'Priekšskatījumu neizdevās parādīt. Pārlādē lapu; ievadītais ir saglabāts.'}</p>}
      <div ref={host} role="img" aria-label={`Rēķina ${invoice.number} priekšskatījums`} hidden={state !== 'ready'} />
    </div>
  )
}

import { useMemo, useState, type ChangeEvent } from 'react'
import { pickBrand } from '../lib/color'
import { COLORWAYS, TEMPLATES } from '../lib/design'
import { fileToLogo, imagePalette } from '../lib/image'
import { emptyItem, emptyParty, newInvoice, type Invoice, type Supplier } from '../lib/invoice'
import type { Data } from '../lib/storage'
import { Preview } from './Preview'

const sample = (supplier: Supplier): Invoice => ({
  ...newInvoice(supplier, '001'),
  recipient: { ...emptyParty(), name: 'Klients, SIA', regNr: '40000000000', address: 'Rīga, Parauga iela 1, LV-1001' },
  items: [
    { ...emptyItem(), name: 'Pakalpojums', description: 'Īss darba apraksts', price: '150' },
    { ...emptyItem(), name: 'Materiāli', quantity: '2', price: '17.50' },
  ],
})

function ColorPicker({ label, value, palette, onPick }: { label: string; value: string; palette: string[]; onPick: (c: string) => void }) {
  return (
    <div className="color-row">
      <label>
        <input type="color" value={value} onChange={(e) => onPick(e.target.value)} />
        <span>{label}</span>
      </label>
      {palette.length > 0 && (
        <div className="swatches" role="group" aria-label={`${label}: krāsas no attēla`}>
          {palette.map((c) => (
            <button key={c} type="button" style={{ background: c }} aria-label={c} title={c} aria-pressed={c === value} onClick={() => onPick(c)} />
          ))}
        </div>
      )}
    </div>
  )
}

interface Props {
  data: Data
  invoice: Invoice
  onChange: (patch: Partial<Data>) => void
}

export function DesignPage({ data, invoice, onChange }: Props) {
  const { supplier, logo, palette } = data
  const [message, setMessage] = useState('')
  const set = (patch: Partial<Supplier>) => onChange({ supplier: { ...supplier, ...patch } })

  const started = invoice.recipient.name || invoice.items.some((i) => i.name || i.price)
  const example = useMemo(() => sample(supplier), [supplier.vatRate, supplier.paymentDays])
  const shown = started ? invoice : example
  // Each thumbnail needs a stable supplier object, or it would redraw on every render.
  const variants = useMemo(
    () => TEMPLATES.map((t) => ({ ...t, supplier: { ...supplier, name: supplier.name || 'Tavs uzņēmums', template: t.id } })),
    [supplier],
  )

  const takeColors = async (source: File | string, newLogo?: string) => {
    const found = await imagePalette(source)
    const brand = pickBrand(found)
    onChange({
      ...(newLogo && { logo: newLogo }),
      ...(brand && { palette: found, supplier: { ...supplier, ...brand } }),
    })
    setMessage(
      brand
        ? `Atrastas krāsas: ${found.length}. Ja vajag, zemāk izvēlies citas.`
        : 'Attēlā ir tikai balta krāsa. Izmēģini citu attēlu vai izvēlies krāsas pats.',
    )
  }

  const onFile = (asLogo: boolean) => async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      await takeColors(file, asLogo ? await fileToLogo(file) : undefined)
    } catch {
      setMessage('Šo attēlu neizdevās atvērt. Izmēģini PNG vai JPG failu.')
    }
  }

  return (
    <div className="workspace">
      <div className="editor">
        <h1>Dizains</h1>

        <section className="card">
          <h2>Izkārtojums</h2>
          <div className="templates">
            {variants.map((t) => (
              <button key={t.id} type="button" aria-pressed={supplier.template === t.id} onClick={() => set({ template: t.id })}>
                <Preview invoice={example} supplier={t.supplier} logo={logo} width={360} decorative />
                <span>{t.name}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="card">
          <h2>Krāsas no attēla</h2>
          <p className="muted">Pievieno logotipu vai savas krāsu paletes attēlu. Tas netiek nekur sūtīts.</p>
          <div className="actions">
            <label className="button">
              Krāsu paletes attēls
              <input type="file" accept="image/*" className="visually-hidden" onChange={onFile(false)} />
            </label>
            <label className="button">
              {logo ? 'Cits logotips' : 'Logotips'}
              <input type="file" accept="image/*" className="visually-hidden" onChange={onFile(true)} />
            </label>
            {logo && <button type="button" onClick={() => void takeColors(logo)}>Krāsas no mana logotipa</button>}
          </div>
          {message && <p role="status">{message}</p>}
          <ColorPicker label="Galvenā krāsa" value={supplier.color} palette={palette} onPick={(color) => set({ color })} />
          <ColorPicker label="Papildkrāsa" value={supplier.accent} palette={palette} onPick={(accent) => set({ accent })} />
          {(supplier.template === 'klasisks' || supplier.template === 'minimals') && (
            <p className="muted">Šajā izkārtojumā papildkrāsa netiek izmantota.</p>
          )}
        </section>

        <section className="card">
          <h2>Gatavi krāsu salikumi</h2>
          <div className="colorways">
            {COLORWAYS.map((c) => (
              <button
                key={c.name}
                type="button"
                aria-pressed={c.color === supplier.color && c.accent === supplier.accent}
                onClick={() => set({ color: c.color, accent: c.accent })}
              >
                <i style={{ background: `linear-gradient(90deg, ${c.color} 68%, ${c.accent} 68%)` }} />
                {c.name}
              </button>
            ))}
          </div>
        </section>
      </div>
      <aside>
        <Preview invoice={shown} supplier={supplier} logo={logo} />
      </aside>
    </div>
  )
}

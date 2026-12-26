import { useState } from 'react'
import { isValidIban, supplierProblems, VAT_RATES, type Supplier } from '../lib/invoice'
import { parseData, type Data } from '../lib/storage'
import { Area, Field, Problems } from './fields'
import { saveBlob } from './saveBlob'

async function shrinkLogo(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    // An SVG without a size reports 0; draw it at the full size instead.
    const w = img.naturalWidth || 480
    const h = img.naturalHeight || 480
    const scale = Math.min(1, 480 / Math.max(w, h))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(w * scale))
    canvas.height = Math.max(1, Math.round(h * scale))
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(url)
  }
}

interface Props {
  data: Data
  onChange: (patch: Partial<Data>) => void
  onDone: () => void
}

export function SupplierForm({ data, onChange, onDone }: Props) {
  const s = data.supplier
  const [problems, setProblems] = useState<string[]>([])
  const [logoError, setLogoError] = useState('')
  const [backupMessage, setBackupMessage] = useState('')
  const set = (patch: Partial<Supplier>) => onChange({ supplier: { ...s, ...patch } })

  const restore = async (file: File) => {
    let restored: Data
    try {
      restored = parseData(await file.text())
    } catch {
      setBackupMessage('Šis fails nav Rekvizīti rezerves kopija.')
      return
    }
    if (!confirm(`Aizstāt visus pašreizējos datus ar kopiju? Tajā ir ${restored.issued.length} izrakstīti rēķini.`)) return
    onChange(restored)
    setBackupMessage('Dati atjaunoti.')
  }

  return (
    <form
      className="narrow"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        const found = supplierProblems(s)
        setProblems(found)
        if (!found.length) onDone()
      }}
    >
      <h1>Mani dati</h1>
      <p className="lead">Aizpildi vienreiz, un tie būs katrā rēķinā. Dati glabājas tikai šajā pārlūkā.</p>

      <section className="card">
        <h2>Uzņēmums</h2>
        <div className="grid">
          <Field className="wide" label="Nosaukums" placeholder="Paraugs, SIA" value={s.name} onValue={(name) => set({ name })} />
          <Field label="Reģistrācijas numurs" value={s.regNr} onValue={(regNr) => set({ regNr })} />
          <Field label="Tālrunis" type="tel" value={s.phone} onValue={(phone) => set({ phone })} />
          <Field className="wide" label="Juridiskā adrese" value={s.address} onValue={(address) => set({ address })} />
          <Field label="E-pasts" type="email" value={s.email} onValue={(email) => set({ email })} />
          <Field label="Mājaslapa" value={s.website} onValue={(website) => set({ website })} />
          <label className="check wide">
            <input type="checkbox" checked={s.vatPayer} onChange={(e) => set({ vatPayer: e.target.checked })} />
            <span>Uzņēmums ir PVN maksātājs</span>
          </label>
          {s.vatPayer && (
            <>
              <Field label="PVN numurs" placeholder="LV…" value={s.vatNr} onValue={(vatNr) => set({ vatNr })} />
              <label className="field">
                <span>Parastā PVN likme</span>
                <select value={s.vatRate} onChange={(e) => set({ vatRate: Number(e.target.value) })}>
                  {VAT_RATES.map((rate) => <option key={rate} value={rate}>{rate}%</option>)}
                </select>
              </label>
            </>
          )}
        </div>
      </section>

      <section className="card">
        <h2>Banka</h2>
        <div className="grid">
          <Field
            className="wide"
            label="Konta numurs (IBAN)"
            value={s.iban}
            onValue={(iban) => set({ iban: iban.toUpperCase() })}
            hint={s.iban.replace(/\s/g, '').length >= 21 && !isValidIban(s.iban) ? 'Kontrolcipari nesakrīt. Pārbaudi numuru.' : undefined}
          />
          <Field label="Banka" placeholder='AS "Banka"' value={s.bank} onValue={(bank) => set({ bank })} />
          <Field label="Bankas kods (SWIFT)" value={s.swift} onValue={(swift) => set({ swift })} />
        </div>
      </section>

      <section className="card">
        <h2>Rēķina izskats un noklusējumi</h2>
        <div className="grid">
          <div className="field wide">
            <span>Logotips</span>
            <div className="logo-row">
              {data.logo && <img src={data.logo} alt="Pašreizējais logotips" />}
              <input
                type="file"
                accept="image/*"
                aria-label="Izvēlēties logotipu"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  try {
                    onChange({ logo: await shrinkLogo(file) })
                    setLogoError('')
                  } catch {
                    setLogoError('Šo attēlu neizdevās atvērt. Izmēģini PNG vai JPG failu.')
                  }
                }}
              />
              {data.logo && <button type="button" className="link danger" onClick={() => onChange({ logo: '' })}>Noņemt</button>}
            </div>
            {logoError && <small className="error">{logoError}</small>}
          </div>
          <Field label="Krāsa" type="color" value={s.color} onValue={(color) => set({ color })} />
          <Field
            label="Apmaksas termiņš, dienas"
            type="number"
            min={0}
            max={365}
            value={String(s.paymentDays)}
            onValue={(v) => set({ paymentDays: Math.min(365, Math.max(0, Math.round(Number(v)) || 0)) })}
          />
          <Field label="Nākamā rēķina numurs" value={data.nextNumber} onValue={(nextNumber) => onChange({ nextNumber })} />
          <Field label="Apmaksas veids" value={s.paymentMethod} onValue={(paymentMethod) => set({ paymentMethod })} />
          <Field label="Darījuma veids" value={s.dealType} onValue={(dealType) => set({ dealType })} />
          <Area className="wide" label="Teksts rēķina apakšā" value={s.footer} onValue={(footer) => set({ footer })} />
        </div>
      </section>

      <Problems title="Vēl jāaizpilda:" list={problems} />
      <div className="actions"><button className="primary" type="submit">Uz rēķinu</button></div>

      <section className="card">
        <h2>Rezerves kopija</h2>
        <p className="muted">Ja iztīrīsi pārlūka datus, pazudīs arī šeit saglabātais. Kopijā ir tavi dati, klienti un rēķini, bet ne MI atslēga.</p>
        <div className="actions">
          <button
            type="button"
            onClick={() => saveBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `rekviziti-kopija-${new Date().toISOString().slice(0, 10)}.json`)}
          >
            Lejupielādēt kopiju
          </button>
          <label className="button">
            Atjaunot no kopijas
            <input
              type="file"
              accept="application/json,.json"
              className="visually-hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) void restore(file)
              }}
            />
          </label>
        </div>
        {backupMessage && <p role="status">{backupMessage}</p>}
      </section>
    </form>
  )
}

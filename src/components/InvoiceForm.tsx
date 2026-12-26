import { addDays, emptyItem, lineTotal, VAT_RATES, type Invoice, type Item, type Party, type Supplier } from '../lib/invoice'
import { formatCents } from '../lib/money'
import { Area, Field } from './fields'

interface Props {
  invoice: Invoice
  supplier: Supplier
  recipients: Party[]
  onChange: (invoice: Invoice) => void
}

export function InvoiceForm({ invoice, supplier, recipients, onChange }: Props) {
  const set = (patch: Partial<Invoice>) => onChange({ ...invoice, ...patch })
  const setRecipient = (patch: Partial<Party>) => set({ recipient: { ...invoice.recipient, ...patch } })
  const setItem = (id: string, patch: Partial<Item>) =>
    set({ items: invoice.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) })
  const r = invoice.recipient

  return (
    <>
      <section className="card">
        <h2>Saņēmējs</h2>
        {recipients.length > 0 && (
          <label className="field">
            <span>Izvēlies saglabātu klientu</span>
            <select
              value=""
              onChange={(e) => e.target.value && set({ recipient: { ...recipients[Number(e.target.value)] } })}
            >
              <option value="">Izvēlēties…</option>
              {recipients.map((p, i) => <option key={i} value={i}>{p.name}</option>)}
            </select>
          </label>
        )}
        <div className="grid">
          <Field className="wide" label="Nosaukums" placeholder="Paraugs, SIA" value={r.name} onValue={(name) => setRecipient({ name })} />
          <Field label="Reģistrācijas numurs" value={r.regNr} onValue={(regNr) => setRecipient({ regNr })} />
          <Field label="PVN numurs" value={r.vatNr} onValue={(vatNr) => setRecipient({ vatNr })} />
          <Field className="wide" label="Adrese" value={r.address} onValue={(address) => setRecipient({ address })} />
          <Field label="Tālrunis" value={r.phone} onValue={(phone) => setRecipient({ phone })} />
          <Field label="E-pasts" value={r.email} onValue={(email) => setRecipient({ email })} />
        </div>
      </section>

      <section className="card">
        <h2>Par ko</h2>
        {invoice.items.map((item, i) => (
          <fieldset key={item.id} className="item">
            <legend>{i + 1}. pozīcija</legend>
            <Field className="wide" label="Nosaukums" placeholder="Pakalpojums vai prece" value={item.name} onValue={(name) => setItem(item.id, { name })} />
            <div className="numbers">
              <Field label="Cena, €" inputMode="decimal" placeholder="0.00" value={item.price} onValue={(price) => setItem(item.id, { price })} />
              <Field label="Daudzums" inputMode="decimal" value={item.quantity} onValue={(quantity) => setItem(item.id, { quantity })} />
              <Field label="Mērvienība" value={item.unit} onValue={(unit) => setItem(item.id, { unit })} />
              <div className="line-total"><span>Kopā</span><output>€ {formatCents(lineTotal(item))}</output></div>
            </div>
            <Area className="wide" label="Apraksts (nav obligāts)" value={item.description} onValue={(description) => setItem(item.id, { description })} />
            {invoice.items.length > 1 && (
              <button type="button" className="link danger" onClick={() => set({ items: invoice.items.filter((x) => x.id !== item.id) })}>
                Noņemt {i + 1}. pozīciju
              </button>
            )}
          </fieldset>
        ))}
        <button type="button" onClick={() => set({ items: [...invoice.items, emptyItem()] })}>Pievienot pozīciju</button>
      </section>

      <section className="card">
        <h2>Numurs un termiņš</h2>
        <div className="grid">
          <Field label="Rēķina numurs" value={invoice.number} onValue={(number) => set({ number })} />
          {supplier.vatPayer && (
            <label className="field">
              <span>PVN likme</span>
              <select value={invoice.vatRate} onChange={(e) => set({ vatRate: Number(e.target.value) })}>
                {VAT_RATES.map((rate) => <option key={rate} value={rate}>{rate}%</option>)}
              </select>
              {invoice.vatRate === 0 && <small>Piezīmēs norādi, kāpēc piemēro 0%.</small>}
            </label>
          )}
          <Field
            label="Izrakstīts"
            type="date"
            value={invoice.issueDate}
            onValue={(issueDate) => set({ issueDate, dueDate: addDays(issueDate, supplier.paymentDays) || invoice.dueDate })}
          />
          <Field label="Apmaksāt līdz" type="date" value={invoice.dueDate} onValue={(dueDate) => set({ dueDate })} />
          <Area className="wide" label="Piezīmes (nav obligāti)" value={invoice.note} onValue={(note) => set({ note })} />
        </div>
      </section>
    </>
  )
}

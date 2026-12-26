import { useEffect, useMemo, useState } from 'react'
import { AiPanel } from './components/AiPanel'
import { DesignPage } from './components/DesignPage'
import { Problems } from './components/fields'
import { History } from './components/History'
import { InvoiceForm } from './components/InvoiceForm'
import { Preview } from './components/Preview'
import { saveBlob } from './components/saveBlob'
import { SupplierForm } from './components/SupplierForm'
import {
  addDays, fileName, invoiceProblems, localToday, newInvoice, nextNumber, supplierProblems, totals, type Invoice,
} from './lib/invoice'
import { formatCents } from './lib/money'
import { loadData, rememberRecipient, saveData, type Data, type IssuedInvoice } from './lib/storage'

type View = 'invoice' | 'history' | 'design' | 'supplier'

const VIEWS: [View, string][] = [['invoice', 'Rēķins'], ['history', 'Izrakstītie'], ['design', 'Dizains'], ['supplier', 'Mani dati']]

export function App() {
  const [loaded] = useState(loadData)
  const [data, setData] = useState<Data>(loaded.data)
  const [view, setView] = useState<View>(supplierProblems(loaded.data.supplier).length ? 'supplier' : 'invoice')
  const [mode, setMode] = useState<'manual' | 'ai'>('manual')
  const [checks, setChecks] = useState<string[]>([])
  const [problems, setProblems] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(
    loaded.unreadable ? 'Saglabātos datus neizdevās nolasīt. Ja ir rezerves kopija, atjauno to sadaļā „Mani dati”.' : '',
  )
  const [saved, setSaved] = useState(true)

  const { supplier, logo } = data
  const fresh = useMemo(() => newInvoice(supplier, data.nextNumber), [supplier, data.nextNumber])
  const invoice = data.draft ?? fresh
  const isIssued = data.issued.some((r) => r.invoice.id === invoice.id)

  useEffect(() => setSaved(saveData(data)), [data])

  const patch = (p: Partial<Data>) => setData((d) => ({ ...d, ...p }))
  const setDraft = (draft: Invoice | null) => {
    patch({ draft })
    setProblems([])
    setMessage('')
  }
  const open = (next: View) => {
    setView(next)
    window.scrollTo(0, 0)
  }

  const makePdf = async (record: IssuedInvoice): Promise<boolean> => {
    setBusy(true)
    try {
      const { createPdf } = await import('./pdf/render')
      saveBlob(await createPdf(record.invoice, record.supplier, logo), fileName(record.invoice))
      return true
    } catch (e) {
      console.error(e)
      setMessage('PDF neizdevās izveidot. Pārlādē lapu un mēģini vēlreiz; ievadītais ir saglabāts.')
      return false
    } finally {
      setBusy(false)
    }
  }

  const issue = async () => {
    const found = [...supplierProblems(supplier), ...invoiceProblems(invoice)]
    setProblems(found)
    if (found.length) return
    const twin = data.issued.find((r) => r.invoice.number.trim() === invoice.number.trim() && r.invoice.id !== invoice.id)
    if (twin && !confirm(`Rēķins ${invoice.number} jau ir izrakstīts (${twin.invoice.recipient.name}). Izrakstīt vēl vienu ar tādu pašu numuru?`)) return
    const record = { invoice, supplier }
    if (!(await makePdf(record))) return
    setData((d) => ({
      ...d,
      draft: invoice,
      issued: d.issued.some((r) => r.invoice.id === invoice.id)
        ? d.issued.map((r) => (r.invoice.id === invoice.id ? record : r))
        : [record, ...d.issued],
      recipients: rememberRecipient(d.recipients, invoice.recipient),
      nextNumber: d.nextNumber.trim() === invoice.number.trim() ? nextNumber(invoice.number.trim()) : d.nextNumber,
    }))
    setMessage(`PDF lejupielādēts: ${fileName(invoice)}`)
  }

  const startNew = () => {
    setDraft(null)
    setChecks([])
    setMode('manual')
    window.scrollTo(0, 0)
  }

  /** Only a draft with something in it, and not yet issued, is worth a warning. */
  const mayReplaceDraft = () => {
    const hasContent = invoice.recipient.name || invoice.items.some((i) => i.name || i.price)
    return isIssued || !hasContent || confirm('Aizstāt iesākto rēķinu? Tas vēl nav izrakstīts.')
  }

  return (
    <>
      <header>
        <span className="brand"><img src="./icon.svg" alt="" width="26" height="26" />Rekvizīti</span>
        <nav aria-label="Sadaļas">
          {VIEWS.map(([id, label]) => (
            <button key={id} type="button" aria-current={view === id ? 'page' : undefined} onClick={() => open(id)}>{label}</button>
          ))}
        </nav>
      </header>
      {!saved && (
        <p className="banner" role="alert">
          Pārlūks neļauj saglabāt datus, tāpēc pēc lapas aizvēršanas tie pazudīs. Lejupielādē rezerves kopiju sadaļā „Mani dati”.
        </p>
      )}
      {view !== 'invoice' && message && <p className="banner" role="status">{message}</p>}

      <main>
        {view === 'supplier' && <SupplierForm data={data} onChange={patch} onDone={() => open('invoice')} />}

        {view === 'design' && <DesignPage data={data} invoice={invoice} onChange={patch} />}

        {view === 'history' && (
          <History
            issued={data.issued}
            onDownload={(r) => void makePdf(r)}
            onEdit={(r) => {
              if (!mayReplaceDraft()) return
              setDraft(r.invoice)
              setChecks([])
              open('invoice')
            }}
            onCopy={(r) => {
              if (!mayReplaceDraft()) return
              const today = localToday()
              setDraft({
                ...r.invoice,
                id: crypto.randomUUID(),
                number: data.nextNumber,
                issueDate: today,
                dueDate: addDays(today, supplier.paymentDays),
              })
              setChecks([])
              open('invoice')
            }}
            onDelete={(r) => {
              if (confirm(`Dzēst rēķinu ${r.invoice.number} (${r.invoice.recipient.name})? To nevarēs atjaunot.`)) {
                patch({ issued: data.issued.filter((x) => x.invoice.id !== r.invoice.id) })
              }
            }}
          />
        )}

        {view === 'invoice' && (
          <div className="workspace">
            <div className="editor">
              <h1>{isIssued ? `Rēķins ${invoice.number}` : 'Jauns rēķins'}</h1>
              <div className="tabs" role="group" aria-label="Aizpildīšanas veids">
                <button type="button" aria-pressed={mode === 'manual'} onClick={() => setMode('manual')}>Aizpildīt pašam</button>
                <button type="button" aria-pressed={mode === 'ai'} onClick={() => setMode('ai')}>Ielīmēt saraksti (MI)</button>
              </div>
              {mode === 'ai' && (
                <AiPanel
                  invoice={invoice}
                  supplier={supplier}
                  recipients={data.recipients}
                  onFill={(filled, found) => {
                    setDraft(filled)
                    setChecks(['Salīdzini summu, saņēmēju un termiņu ar saraksti.', ...found])
                    setMode('manual')
                    window.scrollTo(0, 0)
                  }}
                />
              )}
              {checks.length > 0 && mode === 'manual' && (
                <div className="checks" role="status">
                  <strong>MI aizpildīja rēķinu. Pārbaudi pirms sūtīšanas:</strong>
                  <ul>{checks.map((c, i) => <li key={i}>{c}</li>)}</ul>
                  <button type="button" className="link" onClick={() => setChecks([])}>Pārbaudīju</button>
                </div>
              )}
              {mode === 'manual' && <InvoiceForm invoice={invoice} supplier={supplier} recipients={data.recipients} onChange={setDraft} />}
            </div>
            <aside>
              <div className="issue">
                <div className="sum"><span>Kopā apmaksai</span><strong>€ {formatCents(totals(invoice, supplier).total)}</strong></div>
                <button type="button" className="primary" disabled={busy} onClick={() => void issue()}>
                  {busy ? 'Gatavo PDF…' : 'Lejupielādēt PDF'}
                </button>
                {isIssued && <button type="button" onClick={startNew}>Jauns rēķins</button>}
                {message && <p role="status">{message}</p>}
                <Problems title="Vēl jāsalabo:" list={problems} />
              </div>
              <Preview invoice={invoice} supplier={supplier} logo={logo} />
            </aside>
          </div>
        )}
      </main>
    </>
  )
}

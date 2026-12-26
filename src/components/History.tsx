import { fileName, formatDate, totals } from '../lib/invoice'
import { formatCents } from '../lib/money'
import type { IssuedInvoice } from '../lib/storage'

interface Props {
  issued: IssuedInvoice[]
  onDownload: (record: IssuedInvoice) => void
  onEdit: (record: IssuedInvoice) => void
  onCopy: (record: IssuedInvoice) => void
  onDelete: (record: IssuedInvoice) => void
}

export function History({ issued, onDownload, onEdit, onCopy, onDelete }: Props) {
  return (
    <div className="narrow">
      <h1>Izrakstītie rēķini</h1>
      {!issued.length && <p className="lead">Te parādīsies rēķini, kurus būsi lejupielādējis kā PDF.</p>}
      <ul className="history">
        {issued.map((record) => {
          const { invoice, supplier } = record
          return (
            <li key={invoice.id} className="card">
              <div className="history-main">
                <strong>{invoice.number}</strong>
                <span>{invoice.recipient.name}</span>
                <span className="muted">{formatDate(invoice.issueDate)}</span>
                <strong className="amount">€ {formatCents(totals(invoice, supplier).total)}</strong>
              </div>
              <div className="actions">
                <button type="button" title={fileName(invoice)} onClick={() => onDownload(record)}>Lejupielādēt PDF</button>
                <button type="button" onClick={() => onCopy(record)}>Jauns pēc parauga</button>
                <button type="button" onClick={() => onEdit(record)}>Labot</button>
                <button type="button" className="link danger" onClick={() => onDelete(record)}>Dzēst</button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

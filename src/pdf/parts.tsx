import { StyleSheet, Text, View } from '@react-pdf/renderer'
import type { Theme } from '../lib/color'
import { lineTotal, totals, type Invoice, type Supplier } from '../lib/invoice'
import { formatCents, formatQuantity, parseCents, parseQuantity } from '../lib/money'
import { amountInWords } from '../lib/words'

export interface DesignProps {
  invoice: Invoice
  supplier: Supplier
  logo: string
  theme: Theme
}

export type Rows = [label: string, value: string][]
type Style = Parameters<typeof StyleSheet.create>[0][string]

export const INK = '#1f2321'
export const MUTED = '#6d7370'
export const RULE = '#c4c8c6'
export const HEIGHT = 841.89

// react-pdf resolves lineHeight against the fontSize in the same style (18 if absent),
// so any style that sets one of them sets both.
export const base = StyleSheet.create({
  page: { fontFamily: 'Inter', fontSize: 9, color: INK, paddingTop: 42, paddingBottom: 48, paddingHorizontal: 51, lineHeight: 1.35 },
  bold: { fontWeight: 700 },
  muted: { color: MUTED },
  row: { flexDirection: 'row' },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { width: 53, color: MUTED },
  value: { flex: 1 },
  nr: { width: 25 },
  name: { flex: 1, paddingRight: 14 },
  unit: { width: 36, textAlign: 'center' },
  qty: { width: 48, textAlign: 'center' },
  price: { width: 56, textAlign: 'right' },
  total: { width: 64, textAlign: 'right' },
  description: { fontSize: 8, color: MUTED, lineHeight: 1.25, marginTop: 1 },
  vatNote: { alignSelf: 'flex-end', width: 240, textAlign: 'right', color: MUTED, marginTop: 12 },
  terms: { fontSize: 10, marginTop: 14, lineHeight: 1.5 },
  // No height here: react-pdf then drops text that is filled in by `render`.
  pageNumber: { position: 'absolute', top: 806, left: 51, right: 51, textAlign: 'right', fontSize: 8, lineHeight: 1.2, color: MUTED },
})

export const supplierRows = (s: Supplier): Rows => [
  ['Reģ. Nr.:', s.regNr],
  ['PVN Nr.:', s.vatNr],
  ['Adrese:', s.address],
  ['Tālr. Nr.:', s.phone],
  ['Epasts:', s.email],
  ['Mājaslapa:', s.website],
]

export const recipientRows = ({ recipient: r }: Invoice): Rows => [
  ['Reģ. Nr.:', r.regNr],
  ['PVN Nr.:', r.vatNr],
  ['Adrese:', r.address],
  ['Tālr. Nr.:', r.phone],
  ['Epasts:', r.email],
]

export const bankLine = (s: Supplier) => [s.bank, s.swift && `Kods: ${s.swift}`].filter(Boolean).join(', ')

export function Details({ rows }: { rows: Rows }) {
  return rows
    .filter(([, value]) => value.trim())
    .map(([label, value]) => (
      <View key={label} style={base.row}>
        <Text style={base.label}>{label}</Text>
        <Text style={base.value}>{value}</Text>
      </View>
    ))
}

export function Bank({ supplier, style = {} }: { supplier: Supplier; style?: Style }) {
  return (
    <View style={style}>
      <View style={base.row}><Text style={[base.bold, { width: 36 }]}>IBAN:</Text><Text style={base.value}>{supplier.iban}</Text></View>
      {bankLine(supplier) && (
        <View style={base.row}>
          <Text style={[base.muted, { width: 36 }]}>Banka:</Text>
          <Text style={[base.value, base.muted]}>{bankLine(supplier)}</Text>
        </View>
      )}
    </View>
  )
}

/** `cell` adds vertical rules between columns; `narrow` is for designs with a side column. */
export function Items({ invoice, head, row, cell, narrow = false }: { invoice: Invoice; head: Style; row: Style; cell?: string; narrow?: boolean }) {
  const col = (style: Style, last = false): Style[] => [
    style,
    ...(cell ? [{ paddingHorizontal: 5, paddingVertical: 5, ...(last ? {} : { borderRightWidth: 0.8, borderRightColor: cell }) }] : []),
  ]
  const unit = narrow ? { ...base.unit, width: 32 } : base.unit
  const qty = narrow ? { ...base.qty, width: 40 } : base.qty
  const price = narrow ? { ...base.price, width: 50 } : base.price
  return (
    <View>
      <View style={[base.row, base.bold, head]}>
        <Text style={col(base.nr)}>#</Text>
        <Text style={col(base.name)}>Nosaukums</Text>
        <Text style={col(unit)}>Mērv.</Text>
        <Text style={col(qty)}>Daudz.</Text>
        <Text style={col(price)}>Cena</Text>
        <Text style={col(base.total, true)}>Kopā EUR</Text>
      </View>
      {invoice.items.map((item, i) => (
        <View key={item.id} style={[base.row, row]} wrap={false}>
          <Text style={col(base.nr)}>{i + 1}.</Text>
          <View style={col(base.name)}>
            <Text>{item.name}</Text>
            {item.description.trim() && <Text style={base.description}>{item.description}</Text>}
          </View>
          <Text style={col(unit)}>{item.unit}</Text>
          <Text style={col(qty)}>{formatQuantity(parseQuantity(item.quantity) ?? 0)}</Text>
          <Text style={col(price)}>{formatCents(parseCents(item.price) ?? 0)}</Text>
          <Text style={col(base.total, true)}>{formatCents(lineTotal(item))}</Text>
        </View>
      ))}
    </View>
  )
}

export function VatRows({ invoice, supplier }: Pick<DesignProps, 'invoice' | 'supplier'>) {
  if (!supplier.vatPayer) return null
  const { net, vat } = totals(invoice, supplier)
  return (
    <View style={{ marginBottom: 4 }}>
      <View style={base.between}><Text style={base.muted}>Summa bez PVN:</Text><Text>€ {formatCents(net)}</Text></View>
      <View style={base.between}><Text style={base.muted}>PVN {invoice.vatRate}%:</Text><Text>€ {formatCents(vat)}</Text></View>
    </View>
  )
}

export const totalText = (invoice: Invoice, supplier: Supplier) => `€ ${formatCents(totals(invoice, supplier).total)}`
export const totalWords = (invoice: Invoice, supplier: Supplier) => amountInWords(totals(invoice, supplier).total)

/** What must follow the total in every design: VAT status, terms, note and the footer text. */
export function Closing({ invoice, supplier, line }: { invoice: Invoice; supplier: Supplier; line: Style }) {
  return (
    <>
      {!supplier.vatPayer && (
        <Text style={base.vatNote}>
          {supplier.name} nav PVN maksātājs, tāpēc summa netiek aplikta ar pievienotās vērtības nodokli.
        </Text>
      )}
      <View style={base.terms}>
        {supplier.paymentMethod.trim() && <Text><Text style={base.muted}>Apmaksas veids: </Text>{supplier.paymentMethod}</Text>}
        {supplier.dealType.trim() && <Text><Text style={base.muted}>Darījuma veids: </Text>{supplier.dealType}</Text>}
        {invoice.note.trim() && <Text><Text style={base.muted}>Piezīmes: </Text>{invoice.note}</Text>}
      </View>
      {supplier.footer.trim() && (
        <Text
          style={[
            { marginTop: 14, paddingTop: 11, paddingHorizontal: 20, textAlign: 'center', color: '#4d5350', fontSize: 9.5, lineHeight: 1.5 },
            line,
          ]}
        >
          {supplier.footer}
        </Text>
      )}
    </>
  )
}

export function PageNumber() {
  return <Text fixed style={base.pageNumber} render={({ pageNumber, totalPages }) => (totalPages > 1 ? `${pageNumber}/${totalPages}` : '')} />
}

import { Document, Font, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import regular from '@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf?url'
import bold from '@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf?url'
import { formatDate, lineTotal, totals, type Invoice, type Supplier } from '../lib/invoice'
import { formatCents, formatQuantity, parseCents, parseQuantity } from '../lib/money'
import { amountInWords } from '../lib/words'

Font.register({ family: 'Inter', fonts: [{ src: regular }, { src: bold, fontWeight: 700 }] })
Font.registerHyphenationCallback((word) => [word]) // the default hyphenates by English rules

const INK = '#1f2321'
const MUTED = '#6d7370'
const RULE = '#c4c8c6'

// react-pdf resolves lineHeight against the fontSize in the same style (18 if absent),
// so any style that sets one of them sets both.
const s = StyleSheet.create({
  page: { fontFamily: 'Inter', fontSize: 9, color: INK, paddingTop: 42, paddingBottom: 48, paddingHorizontal: 51, lineHeight: 1.35 },
  bold: { fontWeight: 700 },
  muted: { color: MUTED },
  row: { flexDirection: 'row' },
  top: { flexDirection: 'row', justifyContent: 'space-between', minHeight: 86, marginBottom: 32 },
  logo: { width: 86, height: 86, objectFit: 'contain', objectPosition: 'left top' },
  meta: { width: 284 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', fontSize: 10, lineHeight: 1.35 },
  parties: { flexDirection: 'row', gap: 16, marginBottom: 26 },
  party: { flex: 1 },
  partyTitle: { fontSize: 13, lineHeight: 1.3, borderBottomWidth: 1.2, paddingBottom: 1, marginBottom: 3 },
  partyName: { fontSize: 11, lineHeight: 1.35, fontWeight: 700, marginBottom: 12 },
  label: { width: 53, color: MUTED },
  value: { flex: 1 },
  bank: { borderTopWidth: 0.8, borderTopColor: RULE, marginTop: 8, paddingTop: 8 },
  head: { flexDirection: 'row', alignItems: 'center', color: '#fff', fontWeight: 700, height: 36, borderTopLeftRadius: 5, borderTopRightRadius: 5, paddingHorizontal: 9 },
  item: { flexDirection: 'row', borderBottomWidth: 0.8, borderBottomColor: RULE, paddingVertical: 8, paddingHorizontal: 9 },
  cNr: { width: 25 },
  cName: { flex: 1, paddingRight: 14 },
  cUnit: { width: 36, textAlign: 'center' },
  cQty: { width: 48, textAlign: 'center' },
  cPrice: { width: 56, textAlign: 'right' },
  cTotal: { width: 64, textAlign: 'right' },
  description: { fontSize: 8, color: MUTED, lineHeight: 1.25, marginTop: 1 },
  totals: { alignSelf: 'flex-end', width: 279, marginTop: 14, paddingHorizontal: 3, borderBottomWidth: 1.2, paddingBottom: 2 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  grand: { flexDirection: 'row', justifyContent: 'space-between', fontSize: 11, lineHeight: 1.35, fontWeight: 700 },
  words: { fontSize: 8.5, lineHeight: 1.3, textAlign: 'right' },
  vatNote: { alignSelf: 'flex-end', width: 240, textAlign: 'right', color: MUTED, marginTop: 12 },
  terms: { fontSize: 10, marginTop: 14, lineHeight: 1.5 },
  footer: { borderTopWidth: 1.2, marginTop: 14, paddingTop: 11, paddingHorizontal: 20, textAlign: 'center', color: '#4d5350', fontSize: 9.5, lineHeight: 1.5 },
  pageNumber: { position: 'absolute', top: 806, left: 51, right: 51, textAlign: 'right', fontSize: 8, lineHeight: 1.2, color: MUTED },
})

function Details({ rows }: { rows: [string, string][] }) {
  return rows
    .filter(([, value]) => value.trim())
    .map(([label, value]) => (
      <View key={label} style={s.row}>
        <Text style={s.label}>{label}</Text>
        <Text style={s.value}>{value}</Text>
      </View>
    ))
}

export function InvoicePdf({ invoice, supplier, logo }: { invoice: Invoice; supplier: Supplier; logo: string }) {
  const { net, vat, total } = totals(invoice, supplier)
  const { recipient } = invoice
  const line = { borderColor: supplier.color }
  return (
    <Document title={`Rēķins NR. ${invoice.number}`} author={supplier.name} language="lv">
      <Page size="A4" style={s.page}>
        <View style={s.top}>
          {logo ? <Image src={logo} style={s.logo} /> : <View />}
          <View style={s.meta}>
            <View style={[s.metaRow, s.bold]}><Text>Rēķina numurs</Text><Text>NR. {invoice.number}</Text></View>
            <View style={s.metaRow}><Text style={s.muted}>Izrakstīšanas datums</Text><Text>{formatDate(invoice.issueDate)}</Text></View>
            <View style={[s.metaRow, s.bold]}><Text>Apmaksāt līdz</Text><Text>{formatDate(invoice.dueDate)}</Text></View>
          </View>
        </View>

        <View style={s.parties}>
          <View style={s.party}>
            <Text style={[s.partyTitle, line]}>Piegādātājs</Text>
            <Text style={s.partyName}>{supplier.name}</Text>
            <Details
              rows={[
                ['Reģ. Nr.:', supplier.regNr],
                ['PVN Nr.:', supplier.vatNr],
                ['Adrese:', supplier.address],
                ['Tālr. Nr.:', supplier.phone],
                ['Epasts:', supplier.email],
                ['Mājaslapa:', supplier.website],
              ]}
            />
            <View style={s.bank}>
              <View style={s.row}><Text style={[s.bold, { width: 36 }]}>IBAN:</Text><Text style={s.value}>{supplier.iban}</Text></View>
              {(supplier.bank || supplier.swift) && (
                <View style={s.row}>
                  <Text style={[s.muted, { width: 36 }]}>Banka:</Text>
                  <Text style={[s.value, s.muted]}>
                    {[supplier.bank, supplier.swift && `Kods: ${supplier.swift}`].filter(Boolean).join(', ')}
                  </Text>
                </View>
              )}
            </View>
          </View>
          <View style={s.party}>
            <Text style={[s.partyTitle, line]}>Saņēmējs</Text>
            <Text style={s.partyName}>{recipient.name}</Text>
            <Details
              rows={[
                ['Reģ. Nr.:', recipient.regNr],
                ['PVN Nr.:', recipient.vatNr],
                ['Adrese:', recipient.address],
                ['Tālr. Nr.:', recipient.phone],
                ['Epasts:', recipient.email],
              ]}
            />
          </View>
        </View>

        <View style={[s.head, { backgroundColor: supplier.color }]}>
          <Text style={s.cNr}>#</Text>
          <Text style={s.cName}>Nosaukums</Text>
          <Text style={s.cUnit}>Mērv.</Text>
          <Text style={s.cQty}>Daudz.</Text>
          <Text style={s.cPrice}>Cena</Text>
          <Text style={s.cTotal}>Kopā EUR</Text>
        </View>
        {invoice.items.map((item, i) => (
          <View key={item.id} style={s.item} wrap={false}>
            <Text style={s.cNr}>{i + 1}.</Text>
            <View style={s.cName}>
              <Text>{item.name}</Text>
              {item.description.trim() && <Text style={s.description}>{item.description}</Text>}
            </View>
            <Text style={s.cUnit}>{item.unit}</Text>
            <Text style={s.cQty}>{formatQuantity(parseQuantity(item.quantity) ?? 0)}</Text>
            <Text style={s.cPrice}>{formatCents(parseCents(item.price) ?? 0)}</Text>
            <Text style={s.cTotal}>{formatCents(lineTotal(item))}</Text>
          </View>
        ))}

        <View wrap={false}>
          <View style={[s.totals, line]}>
            {supplier.vatPayer && (
              <>
                <View style={s.totalRow}><Text style={s.muted}>Summa bez PVN:</Text><Text>€ {formatCents(net)}</Text></View>
                <View style={[s.totalRow, { marginBottom: 4 }]}><Text style={s.muted}>PVN {invoice.vatRate}%:</Text><Text>€ {formatCents(vat)}</Text></View>
              </>
            )}
            <View style={s.grand}><Text>Kopā apmaksai:</Text><Text>€ {formatCents(total)}</Text></View>
            <Text style={s.words}>{amountInWords(total)}</Text>
          </View>
          {!supplier.vatPayer && (
            <Text style={s.vatNote}>
              {supplier.name} nav PVN maksātājs, tāpēc summa netiek aplikta ar pievienotās vērtības nodokli.
            </Text>
          )}
          <View style={s.terms}>
            {supplier.paymentMethod.trim() && <Text><Text style={s.muted}>Apmaksas veids: </Text>{supplier.paymentMethod}</Text>}
            {supplier.dealType.trim() && <Text><Text style={s.muted}>Darījuma veids: </Text>{supplier.dealType}</Text>}
            {invoice.note.trim() && <Text><Text style={s.muted}>Piezīmes: </Text>{invoice.note}</Text>}
          </View>
          {supplier.footer.trim() && <Text style={[s.footer, line]}>{supplier.footer}</Text>}
        </View>
        <Text fixed style={s.pageNumber} render={({ pageNumber, totalPages }) => (totalPages > 1 ? `${pageNumber}/${totalPages}` : '')} />
      </Page>
    </Document>
  )
}

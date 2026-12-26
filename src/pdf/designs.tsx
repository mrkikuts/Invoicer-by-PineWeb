import { Image, Page, Text, View } from '@react-pdf/renderer'
import type { ReactElement } from 'react'
import { mix } from '../lib/color'
import type { TemplateId } from '../lib/design'
import { formatDate } from '../lib/invoice'
import {
  Bank, bankLine, base, Closing, Details, HEIGHT, Items, MUTED, PageNumber, recipientRows, RULE, supplierRows,
  totalText, totalWords, VatRows, type DesignProps,
} from './parts'

const LOGO = { objectFit: 'contain', objectPosition: 'left top' } as const

/** A logo can be any colour, so on a coloured area it sits on white. */
function LogoChip({ src, size }: { src: string; size: number }) {
  return (
    <View style={{ backgroundColor: '#fff', borderRadius: 5, padding: 6, width: size, height: size }}>
      <Image src={src} style={{ width: size - 12, height: size - 12, objectFit: 'contain' }} />
    </View>
  )
}

function Klasisks({ invoice, supplier, logo, theme }: DesignProps) {
  const title = { fontSize: 13, lineHeight: 1.3, borderBottomWidth: 1.2, borderColor: theme.mainLine, paddingBottom: 1, marginBottom: 3 }
  const name = { fontSize: 11, lineHeight: 1.35, fontWeight: 700, marginBottom: 12 } as const
  const meta = [base.between, { fontSize: 10, lineHeight: 1.35 }]
  return (
    <Page size="A4" style={base.page}>
      <View style={[base.between, { minHeight: 86, marginBottom: 32 }]}>
        {logo ? <Image src={logo} style={{ ...LOGO, width: 86, height: 86 }} /> : <View />}
        <View style={{ width: 284 }}>
          <View style={[...meta, base.bold]}><Text>Rēķina numurs</Text><Text>NR. {invoice.number}</Text></View>
          <View style={meta}><Text style={base.muted}>Izrakstīšanas datums</Text><Text>{formatDate(invoice.issueDate)}</Text></View>
          <View style={[...meta, base.bold]}><Text>Apmaksāt līdz</Text><Text>{formatDate(invoice.dueDate)}</Text></View>
        </View>
      </View>
      <View style={[base.row, { gap: 16, marginBottom: 26 }]}>
        <View style={base.value}>
          <Text style={title}>Piegādātājs</Text>
          <Text style={name}>{supplier.name}</Text>
          <Details rows={supplierRows(supplier)} />
          <Bank supplier={supplier} style={{ borderTopWidth: 0.8, borderTopColor: RULE, marginTop: 8, paddingTop: 8 }} />
        </View>
        <View style={base.value}>
          <Text style={title}>Saņēmējs</Text>
          <Text style={name}>{invoice.recipient.name}</Text>
          <Details rows={recipientRows(invoice)} />
        </View>
      </View>
      <Items
        invoice={invoice}
        head={{ alignItems: 'center', color: theme.onMain, backgroundColor: theme.main, height: 36, borderTopLeftRadius: 5, borderTopRightRadius: 5, paddingHorizontal: 9 }}
        row={{ borderBottomWidth: 0.8, borderBottomColor: RULE, paddingVertical: 8, paddingHorizontal: 9 }}
      />
      <View wrap={false}>
        <View style={{ alignSelf: 'flex-end', width: 279, marginTop: 14, paddingHorizontal: 3, paddingBottom: 2, borderBottomWidth: 1.2, borderColor: theme.mainLine }}>
          <VatRows invoice={invoice} supplier={supplier} />
          <View style={[base.between, base.bold, { fontSize: 11, lineHeight: 1.35 }]}><Text>Kopā apmaksai:</Text><Text>{totalText(invoice, supplier)}</Text></View>
          <Text style={{ fontSize: 8.5, lineHeight: 1.3, textAlign: 'right' }}>{totalWords(invoice, supplier)}</Text>
        </View>
        <Closing invoice={invoice} supplier={supplier} line={{ borderTopWidth: 1.2, borderColor: theme.mainLine }} />
      </View>
      <PageNumber />
    </Page>
  )
}

function Josla({ invoice, supplier, logo, theme }: DesignProps) {
  const heading = { color: theme.mainText, fontSize: 9, lineHeight: 1.35, fontWeight: 700, marginBottom: 4 } as const
  const name = { fontSize: 12, lineHeight: 1.35, fontWeight: 700, marginBottom: 7 } as const
  const facts = [
    ['Izrakstīts', formatDate(invoice.issueDate)],
    ['Apmaksāt līdz', formatDate(invoice.dueDate)],
    ['Kopā apmaksai', totalText(invoice, supplier)],
  ]
  return (
    <Page size="A4" style={base.page}>
      <View
        style={[base.between, { alignItems: 'center', marginTop: -42, marginHorizontal: -51, paddingHorizontal: 51, paddingVertical: 26, minHeight: 122, color: theme.onMain, backgroundColor: theme.main, borderBottomWidth: 5, borderBottomColor: theme.accent }]}
      >
        <View style={[base.row, { alignItems: 'center', gap: 14, flex: 1, paddingRight: 20 }]}>
          {logo && <LogoChip src={logo} size={68} />}
          <Text style={[base.bold, base.value, { fontSize: 14, lineHeight: 1.3 }]}>{supplier.name}</Text>
        </View>
        <View style={{ maxWidth: 210 }}>
          <Text style={{ fontSize: 24, lineHeight: 1.2, fontWeight: 700, textAlign: 'right' }}>Rēķins</Text>
          <Text style={{ fontSize: 11, lineHeight: 1.35, textAlign: 'right' }}>NR. {invoice.number}</Text>
        </View>
      </View>
      <View style={[base.row, { marginTop: 20, marginBottom: 22 }]}>
        {facts.map(([label, value]) => (
          <View key={label} style={base.value}>
            <Text style={base.muted}>{label}</Text>
            <Text style={{ fontSize: 13, lineHeight: 1.35, fontWeight: 700 }}>{value}</Text>
          </View>
        ))}
      </View>
      <View style={[base.row, { gap: 24, marginBottom: 24 }]}>
        <View style={base.value}>
          <Text style={heading}>Piegādātājs</Text>
          <Text style={name}>{supplier.name}</Text>
          <Details rows={supplierRows(supplier)} />
          <Bank supplier={supplier} style={{ marginTop: 8 }} />
        </View>
        <View style={base.value}>
          <Text style={heading}>Saņēmējs</Text>
          <Text style={name}>{invoice.recipient.name}</Text>
          <Details rows={recipientRows(invoice)} />
        </View>
      </View>
      <Items
        invoice={invoice}
        head={{ color: theme.mainText, backgroundColor: theme.tint, paddingVertical: 9, paddingHorizontal: 10 }}
        row={{ borderBottomWidth: 0.8, borderBottomColor: RULE, paddingVertical: 9, paddingHorizontal: 10 }}
      />
      <View wrap={false}>
        <View style={{ alignSelf: 'flex-end', width: 279, marginTop: 14 }}>
          <View style={{ paddingHorizontal: 12 }}><VatRows invoice={invoice} supplier={supplier} /></View>
          <View style={[base.between, base.bold, { fontSize: 13, lineHeight: 1.35, color: theme.onMain, backgroundColor: theme.main, paddingVertical: 9, paddingHorizontal: 12 }]}>
            <Text>Kopā apmaksai</Text><Text>{totalText(invoice, supplier)}</Text>
          </View>
          <Text style={{ fontSize: 8.5, lineHeight: 1.3, textAlign: 'right', marginTop: 5 }}>{totalWords(invoice, supplier)}</Text>
        </View>
        <Closing invoice={invoice} supplier={supplier} line={{ borderTopWidth: 2, borderColor: theme.accent }} />
      </View>
      <PageNumber />
    </Page>
  )
}

function Minimals({ invoice, supplier, logo, theme }: DesignProps) {
  const name = { fontSize: 10, lineHeight: 1.35, fontWeight: 700, marginBottom: 5 } as const
  return (
    <Page size="A4" style={base.page}>
      <View style={[base.between, { minHeight: 60, marginBottom: 34 }]}>
        <View style={{ flex: 1, paddingRight: 24 }}>
          <Text style={{ fontSize: 30, lineHeight: 1.15, color: theme.mainText }}>Rēķins {invoice.number}</Text>
          <Text style={{ color: MUTED, marginTop: 6 }}>
            Izrakstīts {formatDate(invoice.issueDate)}, apmaksāt līdz <Text style={{ fontWeight: 700, color: '#1f2321' }}>{formatDate(invoice.dueDate)}</Text>
          </Text>
        </View>
        {logo && <Image src={logo} style={{ ...LOGO, objectPosition: 'right top', width: 60, height: 60 }} />}
      </View>
      <View style={[base.row, { gap: 24, marginBottom: 34 }]}>
        <View style={base.value}>
          <Text style={base.muted}>Piegādātājs</Text>
          <Text style={name}>{supplier.name}</Text>
          <Details rows={supplierRows(supplier)} />
          <Bank supplier={supplier} style={{ marginTop: 7 }} />
        </View>
        <View style={base.value}>
          <Text style={base.muted}>Saņēmējs</Text>
          <Text style={name}>{invoice.recipient.name}</Text>
          <Details rows={recipientRows(invoice)} />
        </View>
      </View>
      <Items
        invoice={invoice}
        head={{ borderBottomWidth: 1.6, borderBottomColor: theme.mainLine, paddingBottom: 6 }}
        row={{ borderBottomWidth: 0.5, borderBottomColor: RULE, paddingVertical: 9 }}
      />
      <View wrap={false}>
        <View style={{ alignSelf: 'flex-end', width: 260, marginTop: 18 }}>
          <VatRows invoice={invoice} supplier={supplier} />
          <Text style={[base.muted, { textAlign: 'right' }]}>Kopā apmaksai</Text>
          <Text style={{ fontSize: 24, lineHeight: 1.25, textAlign: 'right', color: theme.mainText }}>{totalText(invoice, supplier)}</Text>
          <Text style={{ fontSize: 8.5, lineHeight: 1.3, textAlign: 'right' }}>{totalWords(invoice, supplier)}</Text>
        </View>
        <Closing invoice={invoice} supplier={supplier} line={{ borderTopWidth: 0.5, borderColor: RULE }} />
      </View>
      <PageNumber />
    </Page>
  )
}

const SIDE = 172

function Sanmala({ invoice, supplier, logo, theme }: DesignProps) {
  const quiet = { color: mix(theme.main, theme.onMain, 0.82), fontSize: 8, lineHeight: 1.35 }
  const side: [string, string][] = [...supplierRows(supplier), ['IBAN:', supplier.iban], ['Banka:', bankLine(supplier)]]
  return (
    <Page size="A4" style={[base.page, { paddingLeft: SIDE + 26, paddingRight: 34 }]}>
      <View fixed style={{ position: 'absolute', top: 0, left: 0, width: SIDE, height: HEIGHT, backgroundColor: theme.main }} />
      <View fixed style={{ position: 'absolute', top: 0, left: SIDE, width: 4, height: HEIGHT, backgroundColor: theme.accent }} />
      <View style={{ position: 'absolute', top: 42, left: 24, width: SIDE - 42, color: theme.onMain }}>
        {logo && <View style={{ marginBottom: 20 }}><LogoChip src={logo} size={84} /></View>}
        <Text style={quiet}>Piegādātājs</Text>
        <Text style={{ fontSize: 13, lineHeight: 1.3, fontWeight: 700, marginBottom: 14 }}>{supplier.name}</Text>
        {side.filter(([, value]) => value.trim()).map(([label, value]) => (
          <View key={label} style={{ marginBottom: 7 }}>
            <Text style={quiet}>{label.replace(':', '')}</Text>
            <Text>{value}</Text>
          </View>
        ))}
      </View>
      <View style={[base.between, { alignItems: 'flex-end', marginBottom: 28 }]}>
        <View style={{ flex: 1, paddingRight: 16 }}>
          <Text style={{ fontSize: 26, lineHeight: 1.15, fontWeight: 700, color: theme.mainText }}>Rēķins</Text>
          <Text style={{ fontSize: 12, lineHeight: 1.35 }}>NR. {invoice.number}</Text>
        </View>
        <View style={{ width: 150 }}>
          <View style={base.between}><Text style={base.muted}>Izrakstīts</Text><Text>{formatDate(invoice.issueDate)}</Text></View>
          <View style={[base.between, base.bold]}><Text>Apmaksāt līdz</Text><Text>{formatDate(invoice.dueDate)}</Text></View>
        </View>
      </View>
      <View style={{ marginBottom: 26, padding: 12, backgroundColor: theme.tint }}>
        <Text style={{ color: theme.mainText }}>Saņēmējs</Text>
        <Text style={{ fontSize: 11, lineHeight: 1.35, fontWeight: 700, marginBottom: 6 }}>{invoice.recipient.name}</Text>
        <Details rows={recipientRows(invoice)} />
      </View>
      <Items
        narrow
        invoice={invoice}
        head={{ color: theme.mainText, borderBottomWidth: 1.4, borderBottomColor: theme.mainLine, paddingBottom: 6 }}
        row={{ borderBottomWidth: 0.8, borderBottomColor: RULE, paddingVertical: 8 }}
      />
      <View wrap={false}>
        <View style={{ alignSelf: 'flex-end', width: 290, marginTop: 14 }}>
          <VatRows invoice={invoice} supplier={supplier} />
          <View style={[base.between, base.bold, { fontSize: 14, lineHeight: 1.35 }]}>
            <Text>Kopā apmaksai</Text><Text style={{ color: theme.mainText }}>{totalText(invoice, supplier)}</Text>
          </View>
          <Text style={{ fontSize: 8.5, lineHeight: 1.3, textAlign: 'right' }}>{totalWords(invoice, supplier)}</Text>
        </View>
        <Closing invoice={invoice} supplier={supplier} line={{ borderTopWidth: 0.8, borderColor: RULE, paddingHorizontal: 0 }} />
      </View>
      <PageNumber />
    </Page>
  )
}

function Formals({ invoice, supplier, logo, theme }: DesignProps) {
  const line = theme.mainLine
  const box = { borderWidth: 0.8, borderColor: line }
  const caption = { color: theme.mainText, backgroundColor: theme.tint, fontWeight: 700, paddingVertical: 4, paddingHorizontal: 8, borderBottomWidth: 0.8, borderColor: line } as const
  const name = { fontSize: 11, lineHeight: 1.35, fontWeight: 700, marginBottom: 6 } as const
  return (
    <Page size="A4" style={[base.page, { paddingHorizontal: 42 }]}>
      <View style={[base.row, { alignItems: 'center', marginBottom: 14, minHeight: 58 }]}>
        <View style={{ width: 90 }}>{logo && <Image src={logo} style={{ ...LOGO, width: 58, height: 58 }} />}</View>
        <View style={base.value}>
          <Text style={{ fontSize: 17, lineHeight: 1.3, fontWeight: 700, textAlign: 'center' }}>Rēķins NR. {invoice.number}</Text>
          <Text style={{ textAlign: 'center' }}>{formatDate(invoice.issueDate)}</Text>
        </View>
        <View style={{ width: 90 }} />
      </View>
      <View style={[base.row, box, { marginBottom: 12 }]}>
        <View style={[base.value, { borderRightWidth: 0.8, borderColor: line }]}>
          <Text style={caption}>Piegādātājs</Text>
          <View style={{ padding: 8 }}>
            <Text style={name}>{supplier.name}</Text>
            <Details rows={supplierRows(supplier)} />
            <Bank supplier={supplier} style={{ marginTop: 5 }} />
          </View>
        </View>
        <View style={base.value}>
          <Text style={caption}>Saņēmējs</Text>
          <View style={{ padding: 8 }}>
            <Text style={name}>{invoice.recipient.name}</Text>
            <Details rows={recipientRows(invoice)} />
          </View>
        </View>
      </View>
      <View style={[base.row, box, base.bold, { marginBottom: 12, paddingVertical: 6, paddingHorizontal: 8, borderLeftWidth: 4, borderLeftColor: theme.accent }]}>
        <Text>Apmaksāt līdz {formatDate(invoice.dueDate)}</Text>
      </View>
      <Items
        invoice={invoice}
        cell={line}
        head={{ ...box, color: theme.mainText, backgroundColor: theme.tint }}
        row={{ ...box, borderTopWidth: 0 }}
      />
      <View wrap={false}>
        <View style={[box, { alignSelf: 'flex-end', width: 296, borderTopWidth: 0, padding: 8 }]}>
          <VatRows invoice={invoice} supplier={supplier} />
          <View style={[base.between, base.bold, { fontSize: 11, lineHeight: 1.35 }]}><Text>Kopā apmaksai</Text><Text>{totalText(invoice, supplier)}</Text></View>
          <Text style={{ fontSize: 8.5, lineHeight: 1.3, textAlign: 'right' }}>{totalWords(invoice, supplier)}</Text>
        </View>
        <Closing invoice={invoice} supplier={supplier} line={{ borderTopWidth: 0.8, borderColor: line }} />
      </View>
      <PageNumber />
    </Page>
  )
}

export const DESIGNS: Record<TemplateId, (props: DesignProps) => ReactElement> = {
  klasisks: Klasisks,
  josla: Josla,
  minimals: Minimals,
  sanmala: Sanmala,
  formals: Formals,
}

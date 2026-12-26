import { Document, Font } from '@react-pdf/renderer'
import regular from '@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf?url'
import bold from '@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf?url'
import { theme } from '../lib/color'
import type { Invoice, Supplier } from '../lib/invoice'
import { DESIGNS } from './designs'

Font.register({ family: 'Inter', fonts: [{ src: regular }, { src: bold, fontWeight: 700 }] })
Font.registerHyphenationCallback((word) => [word]) // the default hyphenates by English rules

export function InvoicePdf({ invoice, supplier, logo }: { invoice: Invoice; supplier: Supplier; logo: string }) {
  const Design = DESIGNS[supplier.template]
  return (
    <Document title={`Rēķins NR. ${invoice.number}`} author={supplier.name} language="lv">
      <Design invoice={invoice} supplier={supplier} logo={logo} theme={theme(supplier.color, supplier.accent)} />
    </Document>
  )
}

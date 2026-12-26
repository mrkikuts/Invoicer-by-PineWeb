import type { TemplateId } from './design'
import { divideRounded, parseCents, parseQuantity } from './money'

export interface Party {
  name: string
  regNr: string
  vatNr: string
  address: string
  phone: string
  email: string
}

/** Everything that stays the same from invoice to invoice. */
export interface Supplier extends Party {
  website: string
  iban: string
  bank: string
  swift: string
  vatPayer: boolean
  vatRate: number
  template: TemplateId
  color: string
  accent: string
  paymentDays: number
  paymentMethod: string
  dealType: string
  footer: string
}

/** Quantity and price stay as typed text, so a half-finished number is never "corrected". */
export interface Item {
  id: string
  name: string
  description: string
  unit: string
  quantity: string
  price: string
}

export interface Invoice {
  id: string
  number: string
  issueDate: string // yyyy-mm-dd
  dueDate: string
  recipient: Party
  items: Item[]
  vatRate: number
  note: string
}

export const VAT_RATES = [21, 12, 5, 0]

export const emptyParty = (): Party => ({ name: '', regNr: '', vatNr: '', address: '', phone: '', email: '' })

export const emptySupplier = (): Supplier => ({
  ...emptyParty(),
  website: '',
  iban: '',
  bank: '',
  swift: '',
  vatPayer: false,
  vatRate: 21,
  template: 'klasisks',
  color: '#10564a',
  accent: '#c79a3b',
  paymentDays: 7,
  paymentMethod: 'Pārskaitījums',
  dealType: 'Pakalpojums',
  footer:
    'Dokuments ir elektroniski sastādīts un derīgs bez paraksta atbilstoši Grāmatvedības likuma 11.panta 7.daļas 1.punktam',
})

export const emptyItem = (): Item => ({
  id: crypto.randomUUID(),
  name: '',
  description: '',
  unit: 'gab',
  quantity: '1',
  price: '',
})

export function newInvoice(supplier: Supplier, number: string, today = localToday()): Invoice {
  return {
    id: crypto.randomUUID(),
    number,
    issueDate: today,
    dueDate: addDays(today, supplier.paymentDays),
    recipient: emptyParty(),
    items: [emptyItem()],
    vatRate: supplier.vatRate,
    note: '',
  }
}

export function localToday(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function isDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const d = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(iso)
}

export function addDays(iso: string, days: number): string {
  if (!isDate(iso)) return ''
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export const formatDate = (iso: string) => (isDate(iso) ? iso.split('-').reverse().join('.') : '')

/** Missing or unreadable numbers count as 0 here; `problems` is what stops a bad invoice. */
export function lineTotal(item: Item): number {
  return divideRounded((parseQuantity(item.quantity) ?? 0) * (parseCents(item.price) ?? 0), 1000)
}

export function totals(invoice: Invoice, supplier: Pick<Supplier, 'vatPayer'>) {
  const net = invoice.items.reduce((sum, item) => sum + lineTotal(item), 0)
  const vat = supplier.vatPayer ? divideRounded(net * invoice.vatRate, 100) : 0
  return { net, vat, total: net + vat }
}

/** "009" -> "010", "2026-09" -> "2026-10", "A" -> "A-2" */
export function nextNumber(number: string): string {
  const m = /^(.*?)(\d+)(\D*)$/.exec(number)
  if (!m) return number ? `${number}-2` : '001'
  return m[1] + String(Number(m[2]) + 1).padStart(m[2].length, '0') + m[3]
}

/** "Tīrs Pluss, SIA" + "009" -> "TIRS_PLUSS_SIA_REKINS_NR_009.pdf" */
export function fileName(invoice: Invoice): string {
  const clean = (s: string) =>
    s
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/[^a-zA-Z0-9-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .toUpperCase()
  return [clean(invoice.recipient.name), 'REKINS_NR', clean(invoice.number)].filter(Boolean).join('_') + '.pdf'
}

export function isValidIban(iban: string): boolean {
  const s = iban.replace(/\s/g, '').toUpperCase()
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false
  if (s.startsWith('LV') && s.length !== 21) return false
  let remainder = 0
  for (const ch of s.slice(4) + s.slice(0, 4)) {
    for (const digit of String(parseInt(ch, 36))) remainder = (remainder * 10 + Number(digit)) % 97
  }
  return remainder === 1
}

export function supplierProblems(s: Supplier): string[] {
  const out: string[] = []
  if (!s.name.trim()) out.push('Ieraksti sava uzņēmuma nosaukumu.')
  if (!s.regNr.trim()) out.push('Ieraksti sava uzņēmuma reģistrācijas numuru.')
  if (!s.iban.trim()) out.push('Ieraksti bankas konta numuru (IBAN).')
  else if (!isValidIban(s.iban)) out.push('IBAN neizskatās pareizs. Pārbaudi, vai nav pārrakstīšanās kļūdas.')
  if (s.vatPayer && !s.vatNr.trim()) out.push('PVN maksātājam jānorāda PVN numurs.')
  return out
}

/** Things that must be fixed before a PDF can be issued. */
export function invoiceProblems(invoice: Invoice): string[] {
  const out: string[] = []
  if (!invoice.number.trim()) out.push('Ieraksti rēķina numuru.')
  if (!isDate(invoice.issueDate)) out.push('Norādi izrakstīšanas datumu.')
  if (!isDate(invoice.dueDate)) out.push('Norādi apmaksas termiņu.')
  else if (invoice.dueDate < invoice.issueDate) out.push('Apmaksas termiņš ir pirms izrakstīšanas datuma.')
  if (!invoice.recipient.name.trim()) out.push('Ieraksti saņēmēja nosaukumu.')
  if (!invoice.items.length) out.push('Pievieno vismaz vienu pozīciju.')
  invoice.items.forEach((item, i) => {
    if (!item.name.trim()) out.push(`${i + 1}. pozīcijai nav nosaukuma.`)
    if (parseQuantity(item.quantity) === null) out.push(`${i + 1}. pozīcijai pārbaudi daudzumu.`)
    if (parseCents(item.price) === null) out.push(`${i + 1}. pozīcijai pārbaudi cenu.`)
  })
  return out
}

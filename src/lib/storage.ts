import { isHex } from './color'
import { isTemplate } from './design'
import { emptySupplier, type Invoice, type Party, type Supplier } from './invoice'

/** An issued invoice keeps the supplier details it was issued with. The logo is left out to save space. */
export interface IssuedInvoice {
  invoice: Invoice
  supplier: Supplier
}

export interface Data {
  supplier: Supplier
  logo: string // data URL
  palette: string[] // colours found in the last imported picture
  nextNumber: string
  draft: Invoice | null
  recipients: Party[]
  issued: IssuedInvoice[] // newest first
}

const KEY = 'rekviziti:v1'

export const emptyData = (): Data => ({
  supplier: emptySupplier(),
  logo: '',
  palette: [],
  nextNumber: '001',
  draft: null,
  recipients: [],
  issued: [],
})

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const isStoredInvoice = (v: unknown) =>
  isObject(v) &&
  ['id', 'number', 'issueDate', 'dueDate', 'note'].every((k) => typeof v[k] === 'string') &&
  isObject(v.recipient) &&
  typeof v.recipient.name === 'string' &&
  Array.isArray(v.items) &&
  v.items.every((i) => isObject(i) && typeof i.quantity === 'string' && typeof i.price === 'string')

/** Fills in what older versions didn't store. A bad colour would stop the PDF from rendering. */
function completeSupplier(raw: object): Supplier {
  const base = emptySupplier()
  const s = { ...base, ...raw }
  return {
    ...s,
    template: isTemplate(s.template) ? s.template : base.template,
    color: isHex(s.color) ? s.color : base.color,
    accent: isHex(s.accent) ? s.accent : base.accent,
  }
}

/** Accepts saved data or a backup file. Throws rather than half-loading something else. */
export function parseData(json: string): Data {
  const raw: unknown = JSON.parse(json)
  if (
    !isObject(raw) ||
    !isObject(raw.supplier) ||
    typeof raw.supplier.name !== 'string' ||
    !Array.isArray(raw.recipients) ||
    !raw.recipients.every((r) => isObject(r) && typeof r.name === 'string') ||
    !Array.isArray(raw.issued) ||
    !raw.issued.every((r) => isObject(r) && isObject(r.supplier) && isStoredInvoice(r.invoice)) ||
    (raw.draft != null && !isStoredInvoice(raw.draft))
  ) {
    throw new Error('not a Rekvizīti file')
  }
  const base = emptyData()
  const logo = typeof raw.logo === 'string' && /^data:image\/(png|jpeg);base64,/.test(raw.logo) ? raw.logo : ''
  const data = { ...base, ...(raw as unknown as Data) }
  return {
    ...data,
    logo,
    palette: Array.isArray(raw.palette) ? raw.palette.filter(isHex) : [],
    supplier: completeSupplier(raw.supplier),
    issued: data.issued.map((r) => ({ ...r, supplier: completeSupplier(r.supplier) })),
  }
}

/** Unreadable data is set aside under another key, never silently overwritten. */
export function loadData(): { data: Data; unreadable: boolean } {
  const json = localStorage.getItem(KEY)
  if (!json) return { data: emptyData(), unreadable: false }
  try {
    return { data: parseData(json), unreadable: false }
  } catch {
    localStorage.setItem(`${KEY}:bojats`, json)
    return { data: emptyData(), unreadable: true }
  }
}

/** False when the browser refuses (storage full or blocked). */
export function saveData(data: Data): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

export const sameParty = (a: Party, b: Party) =>
  a.regNr.trim() && b.regNr.trim() ? a.regNr.trim() === b.regNr.trim() : companyKey(a.name) === companyKey(b.name)

/** "SIA „Tīrs Pluss”" and "Tīrs Pluss, SIA" are the same company. */
export const companyKey = (name: string) =>
  name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .split(' ')
    .filter((w) => w && !['sia', 'as', 'ik', 'smu', 'zs'].includes(w))
    .join(' ')

export function rememberRecipient(list: Party[], party: Party): Party[] {
  return [party, ...list.filter((p) => !sameParty(p, party))]
}

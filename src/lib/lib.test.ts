import { describe, expect, it } from 'vitest'
import { applyExtraction, parseExtraction } from './ai'
import {
  addDays,
  emptyItem,
  emptySupplier,
  fileName,
  invoiceProblems,
  isValidIban,
  newInvoice,
  nextNumber,
  totals,
} from './invoice'
import { divideRounded, formatCents, parseCents, parseQuantity } from './money'
import { emptyData, parseData, rememberRecipient } from './storage'
import { amountInWords, numberToWords } from './words'

const supplier = { ...emptySupplier(), name: 'Paraugs SIA' }
const invoice = (items: [string, string][], vatRate = 21) => ({
  ...newInvoice(supplier, '009', '2026-12-21'),
  vatRate,
  items: items.map(([quantity, price]) => ({ ...emptyItem(), name: 'x', quantity, price })),
})

describe('money', () => {
  it.each([
    ['185', 18500], ['185,00', 18500], ['1 234.5', 123450], ['1.234,50', 123450], ['1,234.50', 123450],
    ['€ 99', 9900], ['0', 0], ['-10', -1000], ['12.345', null], ['', null], ['abc', null], ['1,2,3', null],
  ])('reads %s', (text, cents) => expect(parseCents(text)).toBe(cents))
  it('reads quantities', () => expect(parseQuantity('1,5')).toBe(1500))
  it('formats', () => {
    expect(formatCents(123456789)).toBe('1\u00a0234\u00a0567.89')
    expect(formatCents(-5)).toBe('-0.05')
  })
  it('rounds half away from zero', () => expect([divideRounded(5, 10), divideRounded(-5, 10), divideRounded(4, 10)]).toEqual([1, -1, 0]))
})

describe('words', () => {
  it('matches the reference invoice', () =>
    expect(amountInWords(18500)).toBe('viens simts astoņdesmit pieci Eiro un 0 centi'))
  it.each([
    [0, 'nulle'], [10, 'desmit'], [11, 'vienpadsmit'], [13, 'trīspadsmit'], [16, 'sešpadsmit'], [21, 'divdesmit viens'],
    [30, 'trīsdesmit'], [200, 'divi simti'], [1000, 'viens tūkstotis'], [11000, 'vienpadsmit tūkstoši'],
    [21012, 'divdesmit viens tūkstotis divpadsmit'], [2000001, 'divi miljoni viens'],
  ])('%i', (n, text) => expect(numberToWords(n)).toBe(text))
  it('inflects cents', () => {
    expect(amountInWords(121)).toContain('21 cents')
    expect(amountInWords(111)).toContain('11 centi')
  })
})

describe('invoice', () => {
  it('adds up without VAT', () =>
    expect(totals(invoice([['1', '185'], ['1', '0']]), { vatPayer: false })).toEqual({ net: 18500, vat: 0, total: 18500 }))
  it('adds VAT on the subtotal', () =>
    expect(totals(invoice([['1,5', '33,33'], ['3', '0.10']]), { vatPayer: true })).toEqual({ net: 5030, vat: 1056, total: 6086 }))
  it.each([['009', '010'], ['999', '1000'], ['2026-09', '2026-10'], ['12/A', '13/A'], ['', '001']])('%s -> %s', (a, b) =>
    expect(nextNumber(a)).toBe(b))
  it('names files like the reference', () => {
    const i = invoice([['1', '1']])
    i.recipient.name = 'Tīrs Paraugs, SIA'
    expect(fileName(i)).toBe('TIRS_PARAUGS_SIA_REKINS_NR_009.pdf')
  })
  it('crosses month and leap boundaries', () => {
    expect(addDays('2026-12-28', 7)).toBe('2027-01-04')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  })
  it('checks IBAN', () => {
    expect(isValidIban('LV80 BANK 0000 4351 9500 1')).toBe(true)
    expect(isValidIban('LV81BANK0000435195001')).toBe(false)
  })
  it('refuses unreadable prices', () => {
    const i = invoice([['1', '18o']])
    i.recipient.name = 'X'
    expect(invoiceProblems(i)).toEqual(['1. pozīcijai pārbaudi cenu.'])
  })
})

describe('storage', () => {
  it('round-trips', () => {
    const data = { ...emptyData(), supplier, draft: invoice([['1', '1']]) }
    expect(parseData(JSON.stringify(data))).toEqual(data)
  })
  it('rejects other JSON', () => {
    expect(() => parseData('{"a":1}')).toThrow()
    expect(() => parseData('{"supplier":{"name":"x"},"recipients":[],"issued":[{}]}')).toThrow()
  })
  it('does not store the same company twice', () => {
    const p = (name: string) => ({ ...newInvoice(supplier, '1').recipient, name })
    expect(rememberRecipient([p('SIA „Tīrs Paraugs”')], p('Tīrs Paraugs, SIA'))).toHaveLength(1)
  })
})

describe('AI answers', () => {
  const answer = {
    recipient: { name: 'Ziedu Māja', regNr: '', vatNr: '', address: '', phone: '', email: '' },
    items: [{ name: 'Mājaslapa', description: '', unit: 'gab', quantity: 1, unitPrice: 121 }],
    pricesIncludeVat: true, issueDate: '', dueDate: '2026-12-31', paymentDays: null, note: '', questions: ['Vai cena ir ar PVN?'],
  }
  const known = [{ ...invoice([]).recipient, name: 'SIA "Ziedu māja"', regNr: '40000000000', address: 'Rīga' }]

  it('finds JSON inside a chat reply', () =>
    expect(parseExtraction('Lūdzu:\n```json\n' + JSON.stringify(answer) + '\n```\nVeiksmi!')).toEqual(answer))
  it('rejects a reply without the right shape', () => {
    expect(() => parseExtraction('Nezinu')).toThrow()
    expect(() => parseExtraction('{"items":"x"}')).toThrow()
  })
  it('drops impossible values and says so', () => {
    const e = parseExtraction(JSON.stringify({ ...answer, dueDate: '2026-02-31', items: [{ name: 'A', unitPrice: 'daudz' }] }))
    expect(e.dueDate).toBe('')
    expect(e.items[0]).toMatchObject({ quantity: null, unitPrice: null })
  })
  it('fills the invoice, removing VAT and completing a known client', () => {
    const { invoice: i, checks } = applyExtraction(answer, newInvoice(supplier, '009', '2026-12-21'), { ...supplier, vatPayer: true }, known)
    expect(i.items[0].price).toBe('100.00')
    expect(i.recipient).toMatchObject({ name: 'SIA "Ziedu māja"', regNr: '40000000000', address: 'Rīga' })
    expect(i).toMatchObject({ number: '009', issueDate: '2026-12-21', dueDate: '2026-12-31' })
    expect(checks).toContain('Vai cena ir ar PVN?')
  })
  it('leaves a missing price empty instead of 0', () => {
    const e = { ...answer, items: [{ ...answer.items[0], unitPrice: null }] }
    const { invoice: i, checks } = applyExtraction(e, newInvoice(supplier, '009'), supplier, [])
    expect(i.items[0].price).toBe('')
    expect(checks.join()).toContain('cena')
  })
  it('counts payment days from the issue date', () => {
    const e = { ...answer, issueDate: '2026-12-01', dueDate: '', paymentDays: 14 }
    expect(applyExtraction(e, newInvoice(supplier, '009'), supplier, []).invoice.dueDate).toBe('2026-12-15')
  })
})

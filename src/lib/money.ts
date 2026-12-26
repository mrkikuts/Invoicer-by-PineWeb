/** All money is integer cents. Quantities are integer thousandths. No floats in totals. */

/** Reads "185", "185,00", "1 234.50", "€ 99". Returns null when it isn't a clear number. */
export function parseDecimal(input: string, decimals: number): number | null {
  let s = input.replace(/[\s\u00a0\u202f€]/g, '').replace(/eur$/i, '')
  // With both separators present, the last one is the decimal mark: 1.234,50 or 1,234.50
  const lastComma = s.lastIndexOf(',')
  const lastDot = s.lastIndexOf('.')
  if (lastComma >= 0 && lastDot >= 0) {
    s = lastComma > lastDot ? s.replaceAll('.', '') : s.replaceAll(',', '')
  }
  s = s.replace(',', '.')
  const m = /^(-?)(\d{1,9})(?:\.(\d*))?$/.exec(s)
  if (!m) return null
  const fraction = m[3] ?? ''
  if (fraction.length > decimals) return null
  const value = Number(m[2]) * 10 ** decimals + Number(fraction.padEnd(decimals, '0') || 0)
  return m[1] && value !== 0 ? -value : value
}

export const parseCents = (s: string) => parseDecimal(s, 2)
export const parseQuantity = (s: string) => parseDecimal(s, 3)

export function formatCents(cents: number): string {
  const abs = Math.abs(cents)
  const whole = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+$)/g, '\u00a0')
  return `${cents < 0 ? '-' : ''}${whole}.${String(abs % 100).padStart(2, '0')}`
}

export function formatQuantity(thousandths: number): string {
  return String(thousandths / 1000)
}

/** Rounds half away from zero, so discounts round the same way as charges. */
export function divideRounded(numerator: number, denominator: number): number {
  return Math.sign(numerator) * Math.floor((Math.abs(numerator) * 2 + denominator) / (denominator * 2)) || 0
}

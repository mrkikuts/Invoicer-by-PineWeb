const UNITS = ['', 'viens', 'divi', 'trīs', 'četri', 'pieci', 'seši', 'septiņi', 'astoņi', 'deviņi']
const STEMS = ['', 'vien', 'div', 'trīs', 'četr', 'piec', 'seš', 'septiņ', 'astoņ', 'deviņ']

/** Latvian uses the singular after numbers ending in 1, except 11. */
const isSingular = (n: number) => n % 10 === 1 && n % 100 !== 11

function belowThousand(n: number): string[] {
  const words: string[] = []
  const hundreds = Math.floor(n / 100)
  const rest = n % 100
  if (hundreds) words.push(UNITS[hundreds], hundreds === 1 ? 'simts' : 'simti')
  if (rest === 10) words.push('desmit')
  else if (rest > 10 && rest < 20) words.push(`${STEMS[rest - 10]}padsmit`)
  else {
    if (rest >= 20) words.push(`${STEMS[Math.floor(rest / 10)]}desmit`)
    if (rest % 10) words.push(UNITS[rest % 10])
  }
  return words
}

export function numberToWords(n: number): string {
  if (n === 0) return 'nulle'
  const millions = Math.floor(n / 1_000_000)
  const thousands = Math.floor(n / 1000) % 1000
  const words: string[] = []
  if (millions) words.push(...belowThousand(millions), isSingular(millions) ? 'miljons' : 'miljoni')
  if (thousands) words.push(...belowThousand(thousands), isSingular(thousands) ? 'tūkstotis' : 'tūkstoši')
  words.push(...belowThousand(n % 1000))
  return words.join(' ')
}

/** 18500 -> "viens simts astoņdesmit pieci Eiro un 0 centi" */
export function amountInWords(cents: number): string {
  const abs = Math.abs(cents)
  const c = abs % 100
  return `${cents < 0 ? 'mīnus ' : ''}${numberToWords(Math.floor(abs / 100))} Eiro un ${c} ${isSingular(c) ? 'cents' : 'centi'}`
}

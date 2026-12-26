type Rgb = [number, number, number]

export const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)

const toRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb
const toHex = (rgb: number[]) => '#' + rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')
const linear = (c: number) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4)

/** amount 0 gives a, 1 gives b */
export const mix = (a: string, b: string, amount: number) => {
  const y = toRgb(b)
  return toHex(toRgb(a).map((c, i) => c + (y[i] - c) * amount))
}

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map(linear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio, 1 to 21 */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const INK = '#1f2321'
const WHITE = '#ffffff'

/** Darkens a colour only as much as it needs to be seen on `background`. */
export function readable(color: string, ratio: number, background = WHITE): string {
  for (let step = 0; step < 20; step++) {
    const c = mix(color, '#000000', step / 20)
    if (contrast(c, background) >= ratio) return c
  }
  return '#000000'
}

const textOn = (background: string) =>
  contrast(WHITE, background) >= 4.5 || contrast(WHITE, background) > contrast(INK, background) ? WHITE : INK

/** Every colour a design may use, derived so that any brand colour stays legible in print. */
export function theme(main: string, accent: string) {
  const tint = mix(main, WHITE, 0.91)
  return {
    main,
    onMain: textOn(main),
    mainText: readable(main, 4.5, tint),
    mainLine: readable(main, 2),
    accent,
    accentLine: readable(accent, 1.6),
    tint,
  }
}
export type Theme = ReturnType<typeof theme>

/** OKLab: distances match how different two colours look. */
function toLab(rgb: Rgb): Rgb {
  const [r, g, b] = rgb.map(linear)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}
const distance = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const chroma = (lab: Rgb) => Math.hypot(lab[1], lab[2])

/**
 * Finds the brand colours in RGBA pixels, best candidate for the main colour first.
 * White and transparent areas are treated as background.
 */
export function paletteFrom(pixels: ArrayLike<number>, max = 8): string[] {
  const bins = new Map<number, { n: number; sum: Rgb }>()
  let total = 0
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 200) continue
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]]
    if (Math.min(r, g, b) > 238) continue
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
    const bin = bins.get(key) ?? { n: 0, sum: [0, 0, 0] as Rgb }
    bin.n++
    bin.sum[0] += r
    bin.sum[1] += g
    bin.sum[2] += b
    bins.set(key, bin)
    total++
  }

  // Rare shades (soft edges, JPEG noise) join a nearby common one, which keeps its exact value.
  // Two common neighbours are separate swatches unless they are almost the same.
  const groups: { rgb: Rgb; lab: Rgb; n: number; peak: number }[] = []
  for (const { n, sum } of [...bins.values()].sort((a, b) => b.n - a.n)) {
    const rgb = sum.map((c) => c / n) as Rgb
    const lab = toLab(rgb)
    if (lab[0] > 0.92 && chroma(lab) < 0.025) continue // photographed white paper
    const near = groups.find((g) => distance(g.lab, lab) < (n < g.peak * 0.4 ? 0.1 : 0.07))
    if (near) near.n += n
    else groups.push({ rgb, lab, n, peak: n })
  }

  return groups
    .filter((g) => g.n / total >= 0.015)
    .map((g) => ({ hex: toHex(g.rgb), score: Math.sqrt(g.n / total) * (0.03 + chroma(g.lab)) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((g) => g.hex)
}

/** Main: the first colour that carries white text. Accent: the next one that looks clearly different. */
export function pickBrand(palette: string[]): { color: string; accent: string } | null {
  const color = palette.find((c) => contrast(c, WHITE) >= 3) ?? palette[0]
  if (!color) return null
  const lab = toLab(toRgb(color))
  const accent = palette.find((c) => c !== color && distance(toLab(toRgb(c)), lab) > 0.15) ?? color
  return { color, accent }
}

import { describe, expect, it } from 'vitest'
import { contrast, mix, paletteFrom, pickBrand, theme } from './color'
import { COLORWAYS } from './design'
import { emptyData, parseData } from './storage'

const px = (...blocks: [string, number, number?][]) =>
  blocks.flatMap(([hex, n, alpha = 255]) =>
    Array.from({ length: n }, () => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(alpha)).flat(),
  )

describe('palette from a picture', () => {
  it('ignores white and transparent background and keeps exact colours', () =>
    expect(paletteFrom(px(['#ffffff', 900], ['#ff0000', 500, 0], ['#17406d', 80], ['#e07a5f', 40]))).toEqual(['#17406d', '#e07a5f']))
  it('finds every swatch of a palette picture', () => {
    const swatches = ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51']
    expect(paletteFrom(px(...swatches.map((s): [string, number] => [s, 100]))).sort()).toEqual(swatches.sort())
  })
  it('reads an unevenly lit photo as five colours, without the paper', () => {
    const swatches = ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51']
    const lit = swatches.flatMap((s) =>
      Array.from({ length: 40 }, (_, i): [string, number] => [mix(s, i < 20 ? '#ffffff' : '#000000', Math.abs(i - 20) / 210), 10]),
    )
    const found = paletteFrom(px(['#f3f1ec', 1500], ...lit))
    expect(found).toHaveLength(5)
    for (const s of swatches) expect(found.some((f) => [1, 3, 5].every((i) => Math.abs(parseInt(f.slice(i, i + 2), 16) - parseInt(s.slice(i, i + 2), 16)) < 26))).toBe(true)
  })
  it('merges anti-aliased shades', () =>
    expect(paletteFrom(px(['#17406d', 100], ['#1c4572', 20], ['#143c68', 20]))).toEqual(['#17406d']))
  it('works for black logos and finds nothing in white ones', () => {
    expect(pickBrand(paletteFrom(px(['#000000', 50])))).toEqual({ color: '#000000', accent: '#000000' })
    expect(pickBrand(paletteFrom(px(['#ffffff', 50])))).toBeNull()
  })
  it('prefers a main colour that shows on white paper', () =>
    expect(pickBrand(['#ffe100', '#1b2a49'])).toEqual({ color: '#1b2a49', accent: '#ffe100' }))
})

describe('theme', () => {
  const colors = [...COLORWAYS.map((c) => c.color), '#ffff00', '#ffffff', '#000000', '#777777', '#00ff88', '#ff4d00']
  it.each(colors)('%s stays legible', (c) => {
    const t = theme(c, c)
    expect(contrast(t.onMain, t.main)).toBeGreaterThanOrEqual(3.9)
    expect(contrast(t.mainText, '#ffffff')).toBeGreaterThanOrEqual(4.5)
    expect(contrast(t.mainText, t.tint)).toBeGreaterThanOrEqual(4.5)
  })
  it('leaves the default green untouched', () =>
    expect(theme('#10564a', '#c79a3b')).toMatchObject({ mainText: '#10564a', mainLine: '#10564a', onMain: '#ffffff' }))
})

describe('older saved data', () => {
  it('gets the original design, also for issued invoices', () => {
    const { template: _t, accent: _a, ...old } = { ...emptyData().supplier, color: 'red' }
    const invoice = { id: '1', number: '1', issueDate: '', dueDate: '', note: '', recipient: { name: 'x' }, items: [] }
    const d = parseData(JSON.stringify({ supplier: old, recipients: [], issued: [{ supplier: old, invoice }] }))
    expect(d.supplier).toMatchObject({ template: 'klasisks', color: '#10564a' })
    expect(d.issued[0].supplier).toMatchObject({ template: 'klasisks', color: '#10564a' })
    expect(d.palette).toEqual([])
  })
})

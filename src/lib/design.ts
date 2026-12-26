export const TEMPLATES = [
  { id: 'klasisks', name: 'Klasisks' },
  { id: 'josla', name: 'Krāsu josla' },
  { id: 'minimals', name: 'Minimāls' },
  { id: 'sanmala', name: 'Sānmala' },
  { id: 'formals', name: 'Formāls' },
] as const

export type TemplateId = (typeof TEMPLATES)[number]['id']

export const isTemplate = (v: unknown): v is TemplateId => TEMPLATES.some((t) => t.id === v)

export const COLORWAYS = [
  { name: 'Priede', color: '#10564a', accent: '#c79a3b' },
  { name: 'Jūra', color: '#17406d', accent: '#4fa3c7' },
  { name: 'Mellene', color: '#3b3a7a', accent: '#e07a5f' },
  { name: 'Ķieģelis', color: '#9c3d26', accent: '#2f4858' },
  { name: 'Dzintars', color: '#f2a81d', accent: '#3a2d1a' },
  { name: 'Brūklene', color: '#a01f43', accent: '#e8a5a0' },
  { name: 'Ceriņš', color: '#6c4a8c', accent: '#8fb339' },
  { name: 'Grafīts', color: '#2b2f33', accent: '#d9482b' },
]

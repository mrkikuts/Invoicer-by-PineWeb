import { paletteFrom } from './color'

async function draw(src: string, maxSize: number): Promise<HTMLCanvasElement> {
  const img = new Image()
  img.src = src
  await img.decode()
  // An SVG without a size reports 0; draw it at the full size instead.
  const w = img.naturalWidth || maxSize
  const h = img.naturalHeight || maxSize
  const scale = Math.min(1, maxSize / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w * scale))
  canvas.height = Math.max(1, Math.round(h * scale))
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas
}

export async function fileToLogo(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    return (await draw(url, 480)).toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Runs entirely in the browser; the picture is not uploaded anywhere. */
export async function imagePalette(source: File | string): Promise<string[]> {
  const url = typeof source === 'string' ? source : URL.createObjectURL(source)
  try {
    const canvas = await draw(url, 200)
    return paletteFrom(canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data)
  } finally {
    if (typeof source !== 'string') URL.revokeObjectURL(url)
  }
}

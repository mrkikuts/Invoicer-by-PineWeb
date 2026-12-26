import { pdf } from '@react-pdf/renderer'
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { Invoice, Supplier } from '../lib/invoice'
import { InvoicePdf } from './InvoicePdf'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export const createPdf = (invoice: Invoice, supplier: Supplier, logo: string): Promise<Blob> =>
  pdf(<InvoicePdf invoice={invoice} supplier={supplier} logo={logo} />).toBlob()

/** Draws the real PDF, so the preview can't differ from the download. */
export async function drawPdf(blob: Blob, width: number): Promise<HTMLCanvasElement[]> {
  const task = pdfjs.getDocument({ data: await blob.arrayBuffer() })
  try {
    const doc = await task.promise
    const pages: HTMLCanvasElement[] = []
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n)
      const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width })
      const canvas = document.createElement('canvas')
      canvas.width = viewport.width
      canvas.height = viewport.height
      await page.render({ canvas, viewport }).promise
      pages.push(canvas)
    }
    return pages
  } finally {
    await task.destroy()
  }
}

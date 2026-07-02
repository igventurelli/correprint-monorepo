import type { Orientation } from '../types'
import { getExportSize } from '../model/document'

export async function exportPoster(svg: SVGSVGElement, orientation: Orientation) {
  const { width, height } = getExportSize(orientation)
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('width', String(width)); clone.setAttribute('height', String(height))
  const source = new XMLSerializer().serializeToString(clone)
  const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height
    const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Canvas indisponível')
    ctx.drawImage(image, 0, 0, width, height)
    const png = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Falha ao gerar PNG')), 'image/png', 1))
    const link = document.createElement('a'); link.href = URL.createObjectURL(png); link.download = `correprint-a3-${orientation}-300dpi.png`; link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  } finally { URL.revokeObjectURL(url) }
}

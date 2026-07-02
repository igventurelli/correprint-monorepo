import type { Orientation } from '../types'

export const A3_MM = { short: 297, long: 420 }
export const EXPORT_300_DPI = { short: 3508, long: 4961 }

export function getDocumentSize(orientation: Orientation) {
  const short = 1000
  const long = short * A3_MM.long / A3_MM.short
  return orientation === 'portrait' ? { width: short, height: long } : { width: long, height: short }
}

export function getExportSize(orientation: Orientation) {
  return orientation === 'portrait'
    ? { width: EXPORT_300_DPI.short, height: EXPORT_300_DPI.long }
    : { width: EXPORT_300_DPI.long, height: EXPORT_300_DPI.short }
}

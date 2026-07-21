import type { Orientation, PosterConfig } from '../types'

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

export function getPosterLayout(config: PosterConfig) {
  const { width, height } = getDocumentSize(config.orientation)
  const portrait = config.orientation === 'portrait'
  const frame = config.frame === 'none' ? 0 : 42
  const edge = frame + (portrait ? 34 : 38)
  const mapHeight = portrait ? height*.68 : height*.62
  const profileGap = portrait ? 40 : 30
  const profileHeight = portrait ? 92 : 68
  const map = { x: edge, y: edge, width: width-edge*2, height: mapHeight+(config.showElevation?0:profileGap+profileHeight) }
  const profile = { x: edge, y: edge+mapHeight+profileGap, width: map.width, height: profileHeight }
  const titleY = profile.y+profile.height+(portrait?64:48)
  const spacingScale = { compact:.82, balanced:1, airy:1.2 }[config.spacing]
  const statsY = titleY+(portrait?84:72)*spacingScale
  const statsRowGap = (portrait?55:48)*spacingScale
  return { width, height, portrait, frame, edge, map, profile, titleY, statsY, statsRowGap }
}

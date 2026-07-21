import { useState } from 'react'
import type { PosterConfig } from '../types'

export const initialConfig: PosterConfig = {
  theme: 'inklines', orientation: 'portrait', frame: 'none', mapStyle: 'minimal', paperColor: '#ffffff', primaryTextColor: '#090909', secondaryTextColor: '#929292', mapColor: '#929292',
  mapCenter: [-46.6333, -23.5505], mapZoom: 11,
  routeColor: '#090909', routeWidth: 6, showElevation: true, showLabels: true,
  labels: ['distance', 'time', 'pace', 'elevation'], title: 'Sua corrida', subtitle: 'São Paulo · Brasil',
  font: 'helvetica', spacing: 'airy'
}

export function usePoster() {
  const [config, setConfig] = useState(initialConfig)
  const update = <K extends keyof PosterConfig>(key: K, value: PosterConfig[K]) => setConfig(prev => ({ ...prev, [key]: value }))
  return { config, update }
}

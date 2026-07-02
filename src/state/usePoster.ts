import { useState } from 'react'
import type { PosterConfig } from '../types'

export const initialConfig: PosterConfig = {
  orientation: 'portrait', frame: 'none', mapStyle: 'minimal', paperColor: '#ffffff', mapColor: '#c7c2b6',
  mapCenter: [-46.6333, -23.5505], mapZoom: 11,
  routeColor: '#ee5538', routeWidth: 7, showLabels: true,
  labels: ['distance', 'time', 'pace', 'elevation'], title: 'CORRA A SUA HISTÓRIA', subtitle: 'SÃO PAULO · BRASIL',
  font: 'sans', align: 'center', spacing: 'balanced'
}

export function usePoster() {
  const [config, setConfig] = useState(initialConfig)
  const update = <K extends keyof PosterConfig>(key: K, value: PosterConfig[K]) => setConfig(prev => ({ ...prev, [key]: value }))
  return { config, update }
}

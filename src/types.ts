export type Orientation = 'portrait' | 'landscape'
export type FrameStyle = 'none' | 'wood' | 'white' | 'black'
export type MapStyle = 'minimal' | 'streets' | 'topographic' | 'dark' | 'satellite'
export type LabelKey = 'distance' | 'time' | 'pace' | 'date' | 'location' | 'elevation' | 'heartRate' | 'activityName'
export type ThemeId = 'ranch' | 'classic' | 'inklines' | 'copper' | 'moonraker' | 'nightlife' | 'daybreak' | 'electric' | 'streets' | 'mountains' | 'satellite'

export interface Activity {
  id: string
  name: string
  location: string
  date: string
  distance: string
  time: string
  pace: string
  elevation: string
  heartRate?: string
  route: string
  mapPolyline?: string
  elevationProfile?: number[]
}

export interface PosterConfig {
  theme: ThemeId
  orientation: Orientation
  frame: FrameStyle
  mapStyle: MapStyle
  mapCenter?: [number, number]
  mapZoom?: number
  paperColor: string
  primaryTextColor: string
  secondaryTextColor: string
  mapColor: string
  routeColor: string
  routeWidth: number
  showElevation: boolean
  showLabels: boolean
  labels: LabelKey[]
  title: string
  subtitle: string
  font: 'sans' | 'serif' | 'mono' | 'helvetica'
  spacing: 'compact' | 'balanced' | 'airy'
}

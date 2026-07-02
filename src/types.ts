export type Orientation = 'portrait' | 'landscape'
export type FrameStyle = 'none' | 'wood' | 'white' | 'black'
export type MapStyle = 'minimal' | 'streets' | 'topographic' | 'dark'
export type LabelKey = 'distance' | 'time' | 'pace' | 'date' | 'location' | 'elevation' | 'heartRate' | 'activityName'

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
}

export interface PosterConfig {
  orientation: Orientation
  frame: FrameStyle
  mapStyle: MapStyle
  mapCenter?: [number, number]
  mapZoom?: number
  paperColor: string
  mapColor: string
  routeColor: string
  routeWidth: number
  showLabels: boolean
  labels: LabelKey[]
  title: string
  subtitle: string
  font: 'sans' | 'serif' | 'mono'
  align: 'left' | 'center'
  spacing: 'compact' | 'balanced' | 'airy'
}

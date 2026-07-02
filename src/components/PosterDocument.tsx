import React, { forwardRef } from 'react'
import type { Activity, LabelKey, MapStyle, PosterConfig } from '../types'
import { getDocumentSize } from '../model/document'

const labelNames: Record<LabelKey, string> = { distance: 'DISTÂNCIA', time: 'TEMPO', pace: 'PACE', date: 'DATA', location: 'LOCAL', elevation: 'ELEVAÇÃO', heartRate: 'FC MÉDIA', activityName: 'ATIVIDADE' }
const activityValue = (activity: Activity, key: LabelKey) => key === 'activityName' ? activity.name.toUpperCase() : (activity[key] || '—').toUpperCase()

function MapTexture({ style, color, width, height }: { style: MapStyle; color: string; width: number; height: number }) {
  if (style === 'minimal') return <g opacity=".18"><circle cx={width*.22} cy={height*.32} r={width*.04} fill={color}/><circle cx={width*.79} cy={height*.68} r={width*.07} fill={color}/></g>
  const lines = Array.from({ length: style === 'streets' ? 14 : 22 }, (_, i) => i)
  return <g opacity={style === 'dark' ? .28 : .22} stroke={color} fill="none">
    {lines.map(i => <path key={i} d={`M ${-80 + i*75} ${height} Q ${width*.35} ${height*(i%5)/5} ${width+80} ${height*(i%7)/7}`} strokeWidth={style === 'topographic' ? 2 : 3}/>) }
  </g>
}

export const PosterDocument = forwardRef<SVGSVGElement, { config: PosterConfig; activity: Activity; mapImage?: string }>(({ config, activity, mapImage }, ref) => {
  const { width: w, height: h } = getDocumentSize(config.orientation)
  const portrait = config.orientation === 'portrait'
  const frame = config.frame === 'none' ? 0 : 42
  const margin = frame + (portrait ? 76 : 82)
  const mapY = margin + (portrait ? 160 : 112)
  const mapH = portrait ? h*.49 : h*.55
  const mapW = w - margin*2
  const titleY = margin + (portrait ? 30 : 16)
  const labelY = mapY + mapH + (portrait ? 96 : 60)
  const selected = config.showLabels ? config.labels.filter(k => k !== 'heartRate' || activity.heartRate) : []
  const fontFamily = config.font === 'serif' ? 'Georgia, serif' : config.font === 'mono' ? 'Courier New, monospace' : 'Arial, Helvetica, sans-serif'
  const textAnchor = config.align === 'center' ? 'middle' : 'start'
  const textX = config.align === 'center' ? w/2 : margin
  const dark = config.mapStyle === 'dark'
  const background = '#ffffff'
  const ink = '#161816'
  const gapScale = config.spacing === 'compact' ? .82 : config.spacing === 'airy' ? 1.15 : 1
  const frameFill = { wood: '#caa77b', white: '#f8f8f5', black: '#181818', none: 'none' }[config.frame]
  return <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label="Prévia do pôster CorrePrint">
    <rect width={w} height={h} fill={frameFill}/>
    {frame > 0 && config.frame === 'wood' && <g opacity=".18" stroke="#5c3b22">{Array.from({length: 12},(_,i)=><path key={i} d={`M0 ${i*h/12} Q${w*.45} ${i*h/12+18} ${w} ${i*h/12-5}`} fill="none" strokeWidth="2"/>)}</g>}
    <rect x={frame} y={frame} width={w-frame*2} height={h-frame*2} fill={background}/>
    <g fontFamily={fontFamily} fill={ink}>
      <text x={textX} y={titleY+34} textAnchor={textAnchor} fontSize={portrait ? 49 : 44} fontWeight="800" letterSpacing="2">{config.title || activity.name.toUpperCase()}</text>
      <text x={textX} y={titleY+74} textAnchor={textAnchor} fontSize="18" letterSpacing="5" opacity=".65">{config.subtitle}</text>
      <g transform={`translate(${margin} ${mapY})`}>
        <rect width={mapW} height={mapH} rx="2" fill={dark ? '#222522' : '#e4e1d8'}/>
        {mapImage ? <image href={mapImage} width={mapW} height={mapH} preserveAspectRatio="xMidYMid slice"/> : <MapTexture style={config.mapStyle} color={config.mapColor} width={mapW} height={mapH}/>} 
        {!mapImage && <g transform={`translate(${mapW*.05} ${mapH*.06}) scale(${mapW/980} ${mapH/610})`}>
          <path d={activity.route} fill="none" stroke={dark ? '#3b403b' : '#c3bfb4'} strokeWidth={config.routeWidth+8} strokeLinecap="round" strokeLinejoin="round"/>
          <path d={activity.route} fill="none" stroke={config.routeColor} strokeWidth={config.routeWidth} strokeLinecap="round" strokeLinejoin="round"/>
          <circle cx="120" cy="510" r={config.routeWidth*1.4} fill={config.routeColor}/>
        </g>}
      </g>
      {selected.length > 0 && <g transform={`translate(${margin} ${labelY})`}>
        {selected.map((key, index) => {
          const cols = portrait ? Math.min(selected.length, 4) : Math.min(selected.length, 6)
          const row = Math.floor(index/cols), col = index%cols, cellW = mapW/cols
          return <g key={key} transform={`translate(${col*cellW} ${row*88*gapScale})`}>
            <text x={config.align === 'center' ? cellW/2 : 0} textAnchor={config.align === 'center' ? 'middle' : 'start'} fontSize="15" letterSpacing="2" opacity=".55">{labelNames[key]}</text>
            <text x={config.align === 'center' ? cellW/2 : 0} y="32" textAnchor={config.align === 'center' ? 'middle' : 'start'} fontSize={portrait ? 24 : 23} fontWeight="700">{activityValue(activity, key)}</text>
          </g>
        })}
      </g>}
      <text x={w/2} y={h-frame-34} textAnchor="middle" fontSize="12" letterSpacing="5" opacity=".38">CORREPRINT · A3</text>
    </g>
  </svg>
})

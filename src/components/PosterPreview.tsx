import React, { useEffect, useRef, useState } from 'react'
import type { Activity, PosterConfig } from '../types'
import { getDocumentSize, getPosterLayout } from '../model/document'
import { PosterDocument } from './PosterDocument'
import { apiFetch } from '../lib/api'
import { InteractiveMap } from './InteractiveMap'

export function PosterPreview({ config, activity, svgRef, update }: { config: PosterConfig; activity: Activity; svgRef: React.RefObject<SVGSVGElement | null>; update: <K extends keyof PosterConfig>(key:K,value:PosterConfig[K])=>void }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [mapImage, setMapImage] = useState<string>()
  const size = getDocumentSize(config.orientation)
  const layout = getPosterLayout(config)
  const previewFrame = config.frame === 'none' ? 0 : 42
  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const update = () => {
      const box = host.getBoundingClientRect()
      setScale(Math.max(.01, Math.min((box.width-32)/(size.width+previewFrame*2), (box.height-32)/(size.height+previewFrame*2))))
    }
    const observer = new ResizeObserver(update); observer.observe(host); update()
    return () => observer.disconnect()
  }, [size.width, size.height, previewFrame])
  useEffect(() => {
    if (!activity.mapPolyline && !config.mapCenter) { setMapImage(undefined); return }
    const controller = new AbortController()
    const load = async () => {
      try {
        const response = await apiFetch('/api/maps/static', { method:'POST', signal:controller.signal, headers:{'content-type':'application/json'}, body:JSON.stringify({ polyline:activity.mapPolyline, style:config.mapStyle, theme:config.theme, routeColor:config.routeColor, routeWidth:config.routeWidth, mapAspect:layout.map.width/layout.map.height, mapCenter:config.mapCenter, mapZoom:config.mapZoom }) })
        if (!response.ok) throw new Error('Mapa indisponível')
        const blob = await response.blob()
        const reader = new FileReader()
        reader.onload = () => setMapImage(String(reader.result))
        reader.readAsDataURL(blob)
      } catch (error) { if (!controller.signal.aborted) setMapImage(undefined) }
    }
    load()
    return () => controller.abort()
  }, [activity.mapPolyline, config.mapStyle, config.theme, config.routeColor, config.routeWidth, config.orientation, config.mapCenter, config.mapZoom, layout.map.width, layout.map.height])
  return <div className="preview-host" ref={hostRef}>
    <div className="poster-stage" style={{ width: size.width, height: size.height, transform: `translate(-50%, -50%) scale(${scale})` }}>
      <PosterDocument ref={svgRef} config={config} activity={activity} mapImage={mapImage}/>
      <div className="interactive-map-slot" style={{left:layout.map.x,top:layout.map.y,width:layout.map.width,height:layout.map.height}}><InteractiveMap polyline={activity.mapPolyline} style={config.mapStyle} theme={config.theme} routeColor={config.routeColor} routeWidth={config.routeWidth} initialCenter={config.mapCenter} initialZoom={config.mapZoom} onViewportChange={(center,zoom)=>{update('mapCenter',center);update('mapZoom',zoom)}}/></div>
      {config.frame!=='none'&&<div className={`preview-frame ${config.frame}`} aria-hidden="true"/>}
    </div>
    <div className="scale-badge">{Math.round(scale*100)}% · A3</div>
  </div>
}

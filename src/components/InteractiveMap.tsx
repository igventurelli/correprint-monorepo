import { useEffect, useRef, useState } from 'react'
import 'mapbox-gl/dist/mapbox-gl.css'
import { apiFetch } from '../lib/api'
import type { MapStyle } from '../types'

const styles: Record<MapStyle, string> = {
  minimal: 'mapbox://styles/mapbox/light-v11', streets: 'mapbox://styles/mapbox/streets-v12',
  topographic: 'mapbox://styles/mapbox/outdoors-v12', dark: 'mapbox://styles/mapbox/dark-v11'
}

function decodePolyline(encoded: string) {
  const points: [number, number][] = []; let index=0, lat=0, lng=0
  while(index<encoded.length){let shift=0,result=0,byte
    do{byte=encoded.charCodeAt(index++)-63;result|=(byte&31)<<shift;shift+=5}while(byte>=32)
    lat+=result&1?~(result>>1):result>>1;shift=0;result=0
    do{byte=encoded.charCodeAt(index++)-63;result|=(byte&31)<<shift;shift+=5}while(byte>=32)
    lng+=result&1?~(result>>1):result>>1;points.push([lng/1e5,lat/1e5])
  }
  return points
}

interface Props {
  polyline?: string; style: MapStyle; routeColor: string; routeWidth: number
  initialCenter?: [number,number]; initialZoom?: number
  onViewportChange: (center:[number,number], zoom:number) => void
}

export function InteractiveMap({ polyline, style, routeColor, routeWidth, initialCenter, initialZoom, onViewportChange }: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const callbackRef = useRef(onViewportChange); callbackRef.current = onViewportChange
  const [token, setToken] = useState<string>()
  useEffect(() => { apiFetch('/api/maps/config').then(r=>r.json()).then(data=>setToken(data.accessToken || undefined)).catch(()=>setToken(undefined)) }, [])
  useEffect(() => {
    if(!hostRef.current || !token) return
    let disposed=false, map: import('mapbox-gl').Map | undefined, observer: ResizeObserver | undefined
    const setup=async()=>{
      const mapboxgl=(await import('mapbox-gl')).default
      if(disposed||!hostRef.current)return
      mapboxgl.accessToken=token
      const coordinates=polyline?decodePolyline(polyline):[]
      map=new mapboxgl.Map({container:hostRef.current,style:styles[style],center:initialCenter||coordinates[0]||[0,0],zoom:initialZoom??12,dragPan:true,scrollZoom:true,touchZoomRotate:true,dragRotate:false,pitchWithRotate:false,attributionControl:true})
      map.touchZoomRotate.disableRotation()
      map.on('load',()=>{
        if(!map)return
        if(coordinates.length>1){map.addSource('activity-route',{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates}}});map.addLayer({id:'activity-route-shadow',type:'line',source:'activity-route',paint:{'line-color':'#ffffff','line-opacity':.75,'line-width':routeWidth+5},layout:{'line-cap':'round','line-join':'round'}});map.addLayer({id:'activity-route',type:'line',source:'activity-route',paint:{'line-color':routeColor,'line-width':routeWidth},layout:{'line-cap':'round','line-join':'round'}})}
        if((!initialCenter||initialZoom==null)&&coordinates.length){const bounds=coordinates.reduce((box,coord)=>box.extend(coord),new mapboxgl.LngLatBounds(coordinates[0],coordinates[0]));map.fitBounds(bounds,{padding:70,duration:0})}
      })
      map.on('moveend',()=>{if(!map)return;const center=map.getCenter();callbackRef.current([center.lng,center.lat],map.getZoom())})
      observer=new ResizeObserver(()=>map?.resize());observer.observe(hostRef.current)
    }
    setup()
    return ()=>{disposed=true;observer?.disconnect();map?.remove()}
  },[token,polyline,style,routeColor,routeWidth])
  return <div className="interactive-map" ref={hostRef}>{!token && <span>Configure um token público Mapbox</span>}</div>
}

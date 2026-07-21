import { useEffect, useRef, useState } from 'react'
import 'mapbox-gl/dist/mapbox-gl.css'
import { apiFetch } from '../lib/api'
import type { MapStyle, ThemeId } from '../types'

const styles: Record<MapStyle, string> = {
  minimal: 'mapbox://styles/mapbox/light-v11', streets: 'mapbox://styles/mapbox/streets-v12',
  topographic: 'mapbox://styles/mapbox/outdoors-v12', dark: 'mapbox://styles/mapbox/dark-v11',
  satellite: 'mapbox://styles/mapbox/satellite-streets-v12'
}

const palettes: Record<ThemeId, { background:string; land:string; water:string; road:string; label:string }> = {
  ranch:{background:'#e1c98f',land:'#eadba9',water:'#d7bd7f',road:'#7b3928',label:'#431b12'},
  classic:{background:'#f5dfb6',land:'#fff4dc',water:'#67acd1',road:'#e95c24',label:'#1f075d'},
  inklines:{background:'#ffffff',land:'#eeeeee',water:'#d5d5d5',road:'#929292',label:'#090909'},
  copper:{background:'#292929',land:'#4b4b4b',water:'#111111',road:'#777777',label:'#f1f1ed'},
  moonraker:{background:'#f7f7f7',land:'#dce3e8',water:'#8297a8',road:'#3b5572',label:'#101e30'},
  nightlife:{background:'#003044',land:'#07434b',water:'#086987',road:'#0a7778',label:'#e8f4ed'},
  daybreak:{background:'#ffffff',land:'#e9f7ed',water:'#79d6f3',road:'#98dda9',label:'#283139'},
  electric:{background:'#11175e',land:'#202a91',water:'#4554d2',road:'#7781ee',label:'#ffffff'},
  streets:{background:'#f4f1ea',land:'#eeeae1',water:'#8eb8d8',road:'#ffffff',label:'#0b0b0b'},
  mountains:{background:'#d9d2b6',land:'#d8ddc5',water:'#8fb1b3',road:'#9b8c72',label:'#24352a'},
  satellite:{background:'#111713',land:'#31513d',water:'#172b35',road:'#d7d2bd',label:'#ffffff'}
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
  polyline?: string; style: MapStyle; theme: ThemeId; routeColor: string; routeWidth: number
  initialCenter?: [number,number]; initialZoom?: number
  onViewportChange: (center:[number,number], zoom:number) => void
}

export function InteractiveMap({ polyline, style, theme, routeColor, routeWidth, initialCenter, initialZoom, onViewportChange }: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const callbackRef = useRef(onViewportChange); callbackRef.current = onViewportChange
  const [mapConfig, setMapConfig] = useState<{token?:string;themeStyles?:Partial<Record<ThemeId,string>>}>({})
  useEffect(() => { apiFetch('/api/maps/config').then(r=>r.json()).then(data=>setMapConfig({token:data.accessToken||undefined,themeStyles:data.themeStyles||{}})).catch(()=>setMapConfig({})) }, [])
  useEffect(() => {
    if(!hostRef.current || !mapConfig.token) return
    let disposed=false, map: import('mapbox-gl').Map | undefined, observer: ResizeObserver | undefined
    const setup=async()=>{
      const mapboxgl=(await import('mapbox-gl')).default
      if(disposed||!hostRef.current)return
      mapboxgl.accessToken=mapConfig.token
      const coordinates=polyline?decodePolyline(polyline):[]
      const customStyle=mapConfig.themeStyles?.[theme]
      map=new mapboxgl.Map({container:hostRef.current,style:customStyle||styles[style],center:initialCenter||coordinates[0]||[0,0],zoom:initialZoom??12,dragPan:true,scrollZoom:true,touchZoomRotate:true,dragRotate:false,pitchWithRotate:false,attributionControl:true})
      map.touchZoomRotate.disableRotation()
      map.on('load',()=>{
        if(!map)return
        if(!customStyle){const palette=palettes[theme];for(const layer of map.getStyle().layers||[]){const sourceLayer=String(layer['source-layer']||'').toLowerCase();try{if(layer.type==='background')map.setPaintProperty(layer.id,'background-color',palette.background);else if(layer.type==='fill')map.setPaintProperty(layer.id,'fill-color',sourceLayer.includes('water')?palette.water:palette.land);else if(layer.type==='line')map.setPaintProperty(layer.id,'line-color',sourceLayer.includes('water')?palette.water:sourceLayer.includes('road')||sourceLayer.includes('transport')?palette.road:palette.label);else if(layer.type==='symbol'){map.setPaintProperty(layer.id,'text-color',palette.label);map.setPaintProperty(layer.id,'text-halo-color',palette.background)}}catch{}}}
        if(coordinates.length>1){map.addSource('activity-route',{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates}}});map.addLayer({id:'activity-route-shadow',type:'line',source:'activity-route',paint:{'line-color':'#ffffff','line-opacity':.75,'line-width':routeWidth+5},layout:{'line-cap':'round','line-join':'round'}});map.addLayer({id:'activity-route',type:'line',source:'activity-route',paint:{'line-color':routeColor,'line-width':routeWidth},layout:{'line-cap':'round','line-join':'round'}})}
        if((!initialCenter||initialZoom==null)&&coordinates.length){const bounds=coordinates.reduce((box,coord)=>box.extend(coord),new mapboxgl.LngLatBounds(coordinates[0],coordinates[0]));map.fitBounds(bounds,{padding:70,duration:0})}
      })
      map.on('moveend',()=>{if(!map)return;const center=map.getCenter();callbackRef.current([center.lng,center.lat],map.getZoom())})
      observer=new ResizeObserver(()=>map?.resize());observer.observe(hostRef.current)
    }
    setup()
    return ()=>{disposed=true;observer?.disconnect();map?.remove()}
  },[mapConfig.token,mapConfig.themeStyles,polyline,style,theme,routeColor,routeWidth])
  return <div className="interactive-map" ref={hostRef}>{!mapConfig.token && <span>Configure um token público Mapbox</span>}</div>
}

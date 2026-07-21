import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Menu, X } from 'lucide-react'
import type { Activity } from './types'
import { usePoster } from './state/usePoster'
import { PosterPreview } from './components/PosterPreview'
import { EditorPanel } from './components/EditorPanel'
import { exportPoster } from './export/exportPoster'
import { apiFetch, apiUrl } from './lib/api'

const blankActivity: Activity = { id:'', name:'', location:'', date:'', distance:'—', time:'—', pace:'—', elevation:'—', route:'' }
const activityContent = (item: Activity) => ({
  title: (item.name || 'Sua corrida').slice(0, 32),
  subtitle: ([item.location, item.date].filter(Boolean).join(' · ') || 'São Paulo · Brasil').slice(0, 42)
})

export default function App() {
  const { config, update } = usePoster()
  const [activity, setActivity] = useState(blankActivity)
  const [activityOptions, setActivityOptions] = useState<Activity[]>([])
  const [strava, setStrava] = useState<{ configured: boolean; connected: boolean; loading: boolean; athlete?: string; error?: string }>({ configured: false, connected: false, loading: true })
  const [editorOpen, setEditorOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const svgRef = useRef<SVGSVGElement>(null)
  const initializedRef = useRef(false)
  const withElevation = useCallback(async (item: Activity) => {
    if (!item.id) return item
    try { const response=await apiFetch(`/api/strava/activities/${item.id}/elevation`); if(!response.ok)return item; const body=await response.json(); return {...item,elevationProfile:body.elevationProfile} }
    catch { return item }
  }, [])
  const loadActivities = useCallback(async () => {
    setStrava(current => ({ ...current, loading: true, error: undefined }))
    try {
      const response = await apiFetch('/api/strava/activities')
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'Não foi possível importar as atividades')
      if (body.length) { const first=await withElevation(body[0]); const content=activityContent(first); setActivityOptions(body.map((item:Activity)=>item.id===first.id?first:item)); setActivity(first); update('title',content.title); update('subtitle',content.subtitle); update('mapCenter',undefined); update('mapZoom',undefined) }
      setStrava(current => ({ ...current, connected:true, loading: false }))
      return true
    } catch (error) {
      const unauthorized = error instanceof Error && error.message === 'Não conectado ao Strava'
      setStrava(current => ({ ...current, loading:false, error:unauthorized?undefined:(error instanceof Error?error.message:'Erro ao importar atividades') }))
      return false
    }
  }, [withElevation])
  useEffect(() => {
    if (initializedRef.current) return
    initializedRef.current = true
    const initialize = async () => {
      try {
        const response = await apiFetch('/api/strava/status')
        const status = await response.json()
        const athlete = status.athlete ? [status.athlete.firstname, status.athlete.lastname].filter(Boolean).join(' ') : undefined
        if (status.connected) {
          setStrava({ configured: status.configured, connected: true, athlete, loading: true })
          await loadActivities()
        } else {
          setStrava({ configured: status.configured, connected: false, athlete, loading: false })
        }
      } catch (error) {
        setStrava({ configured: true, connected: false, loading: false, error: error instanceof Error ? error.message : 'O servidor da integração não está disponível' })
      }
    }
    initialize()
  }, [loadActivities])
  const disconnect = async () => {
    await apiFetch('/api/strava/logout', { method: 'POST' })
    setActivityOptions([]); setActivity(blankActivity); update('mapCenter',[-46.6333,-23.5505]); update('mapZoom',11); setStrava(current => ({ ...current, connected: false, athlete: undefined }))
  }
  const selectActivity = async (item:Activity) => { const content=activityContent(item); setActivity(item); update('title',content.title); update('subtitle',content.subtitle); update('mapCenter',undefined); update('mapZoom',undefined); const enriched=await withElevation(item); setActivity(enriched); setActivityOptions(current=>current.map(candidate=>candidate.id===enriched.id?enriched:candidate)) }
  const handleExport = async () => { if (!svgRef.current || exporting) return; setExporting(true); try { await exportPoster(svgRef.current, config.orientation) } finally { setExporting(false) } }
  return <div className="app-shell">
    <header><a className="brand" href="#"><span>CORRE</span>PRINT</a><div className="header-actions"><span className="export-detail">A3 · 300 DPI</span><button className="export-button" onClick={handleExport}><Download size={17}/>{exporting?'Gerando…':'Exportar PNG'}</button><button className="menu-button" aria-label="Abrir editor" onClick={()=>setEditorOpen(!editorOpen)}>{editorOpen?<X/>:<Menu/>}</button></div></header>
    <main><div className={`editor-drawer ${editorOpen?'open':''}`}><EditorPanel config={config} update={update} activity={activity} setActivity={selectActivity} activityOptions={activityOptions} strava={strava} connect={()=>window.location.assign(apiUrl('/api/strava/login'))} disconnect={disconnect} reload={loadActivities}/></div><div className="canvas-area"><PosterPreview config={config} activity={activity} svgRef={svgRef} update={update}/><button className="mobile-edit" onClick={()=>setEditorOpen(true)}><Menu size={17}/> Editar pôster</button></div></main>
  </div>
}

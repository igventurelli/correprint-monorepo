import React from 'react'
import { ChevronDown, Link2, LogOut, RefreshCw } from 'lucide-react'
import type { Activity, LabelKey, PosterConfig, ThemeId } from '../types'

const themes: { id: ThemeId; name: string; primary: string; secondary: string; background: string; map: string; route: string; mapStyle: PosterConfig['mapStyle']; tiles: string[] }[] = [
  { id:'ranch', name:'The Ranch', primary:'#431b12', secondary:'#7b3928', background:'#e1c98f', map:'#d7bd7f', route:'#cf2d13', mapStyle:'minimal', tiles:['#f2e8b8','#d7bd7f','#431b12','#cf2d13'] },
  { id:'classic', name:'The Classic', primary:'#1f075d', secondary:'#e95c24', background:'#f5dfb6', map:'#67acd1', route:'#e95c24', mapStyle:'streets', tiles:['#f5dfb6','#e95c24','#67acd1','#ffffff'] },
  { id:'inklines', name:'Inklines', primary:'#090909', secondary:'#929292', background:'#ffffff', map:'#929292', route:'#090909', mapStyle:'minimal', tiles:['#eeeeee','#ffffff','#929292','#090909'] },
  { id:'copper', name:'Copper Mine', primary:'#111111', secondary:'#ff3508', background:'#4b4b4b', map:'#777777', route:'#ff3508', mapStyle:'dark', tiles:['#4b4b4b','#ff3508','#4b4b4b','#090909'] },
  { id:'moonraker', name:'Moonraker', primary:'#101e30', secondary:'#3b5572', background:'#f7f7f7', map:'#8297a8', route:'#3b5572', mapStyle:'minimal', tiles:['#101e30','#8297a8','#3b5572','#f7f7f7'] },
  { id:'nightlife', name:'Nightlife', primary:'#003044', secondary:'#ef3d0b', background:'#086987', map:'#0a514d', route:'#ef3d0b', mapStyle:'dark', tiles:['#003044','#0a514d','#086987','#ef3d0b'] },
  { id:'daybreak', name:'Daybreak', primary:'#283139', secondary:'#ff3210', background:'#ffffff', map:'#79d6f3', route:'#ff3210', mapStyle:'minimal', tiles:['#79d6f3','#d5d5d5','#98dda9','#ff3210'] },
  { id:'electric', name:'Electric', primary:'#121c78', secondary:'#ff3210', background:'#ffffff', map:'#4554d2', route:'#ff3210', mapStyle:'dark', tiles:['#121c78','#ff3210','#4554d2','#ffffff'] },
  { id:'streets', name:'Streets', primary:'#0b0b0b', secondary:'#484848', background:'#ffffff', map:'#8eb8d8', route:'#e4572e', mapStyle:'streets', tiles:['#ffffff','#8eb8d8','#484848','#0b0b0b'] },
  { id:'mountains', name:'Mountains', primary:'#24352a', secondary:'#bd5d38', background:'#f3efe2', map:'#789174', route:'#bd5d38', mapStyle:'topographic', tiles:['#d9d2b6','#789174','#49634d','#bd5d38'] },
  { id:'satellite', name:'Satellite', primary:'#101914', secondary:'#ff5a36', background:'#ffffff', map:'#31513d', route:'#ff5a36', mapStyle:'satellite', tiles:['#101914','#31513d','#ffffff','#ff5a36'] }
]

const labelOptions: { key: LabelKey; name: string }[] = [
  ['distance','Distância'],['time','Tempo'],['pace','Pace médio'],['date','Data'],['location','Cidade / local'],['elevation','Elevação'],['heartRate','FC média'],['activityName','Nome da atividade']
].map(([key,name]) => ({ key: key as LabelKey, name }))

interface StravaState { configured: boolean; connected: boolean; loading: boolean; athlete?: string; error?: string }

export function EditorPanel({ config, update, activity, setActivity, activityOptions, strava, connect, disconnect, reload }: { config: PosterConfig; update: <K extends keyof PosterConfig>(key: K, value: PosterConfig[K]) => void; activity: Activity; setActivity: (a: Activity) => void; activityOptions: Activity[]; strava: StravaState; connect: () => void; disconnect: () => void; reload: () => void }) {
  const toggleLabel = (key: LabelKey) => update('labels', config.labels.includes(key) ? config.labels.filter(x => x !== key) : [...config.labels, key])
  const selectTheme = (id: ThemeId) => {
    const theme = themes.find(item => item.id === id)!
    update('theme', id); update('primaryTextColor', theme.primary); update('secondaryTextColor', theme.secondary); update('paperColor', theme.background); update('mapColor', theme.map); update('routeColor', theme.route); update('mapStyle', theme.mapStyle)
  }
  return <aside className="editor">
    <div className="editor-heading"><span className="eyebrow">ESTÚDIO</span><h1>Seu percurso.<br/>Sua história.</h1><p>Transforme cada quilômetro em uma peça para guardar.</p></div>
    <section><div className="section-row"><h2>Strava</h2>{strava.connected && <span className="connected-dot">CONECTADO</span>}</div>
      {strava.loading && !strava.connected ? <div className="strava-loading"><RefreshCw size={15}/>Carregando atividades…</div>
      : strava.connected ? <div className="strava-account"><div><strong>{strava.athlete || 'Atleta Strava'}</strong><small>{strava.loading ? 'Atualizando corridas…' : `${activityOptions.length} corridas importadas`}</small></div><button aria-label="Atualizar atividades" onClick={reload}><RefreshCw size={15}/></button><button aria-label="Desconectar Strava" onClick={disconnect}><LogOut size={15}/></button></div>
      : <><p className="strava-copy">Importe suas corridas e rotas diretamente da sua conta.</p><button className="strava-button" onClick={connect} disabled={!strava.configured || strava.loading}><Link2 size={16}/>{strava.configured ? 'Conectar com Strava' : 'Configure o arquivo .env'}</button></>}
      {strava.error && <p className="form-error">{strava.error}</p>}
    </section>
    <section><h2>Atividade</h2><label>Corrida selecionada<div className="select-wrap"><select value={activity.id} disabled={!activityOptions.length} onChange={e => setActivity(activityOptions.find(a => a.id === e.target.value) || activityOptions[0])}>{!activityOptions.length && <option value="">Nenhuma atividade carregada</option>}{activityOptions.map(a => <option value={a.id} key={a.id}>{a.name} · {a.distance}</option>)}</select><ChevronDown size={16}/></div></label></section>
    <section><h2>Formato</h2><div className="segmented"><button className={config.orientation==='portrait'?'active':''} onClick={()=>update('orientation','portrait')}>Portrait</button><button className={config.orientation==='landscape'?'active':''} onClick={()=>update('orientation','landscape')}>Landscape</button></div></section>
    <section><h2>Tema</h2><p className="theme-note">Escolha uma paleta para o pôster.</p><div className="theme-options">{themes.map(theme=><button key={theme.id} className={`theme-card ${config.theme===theme.id?'selected':''}`} onClick={()=>selectTheme(theme.id)}><span className="theme-swatch">{theme.tiles.map((color,index)=><i key={index} style={{background:color}}/>)}</span><strong>{theme.name}</strong>{config.theme===theme.id&&<span className="theme-details"><i style={{background:theme.primary}}/>Texto principal<i style={{background:theme.secondary}}/>Texto secundário<i style={{background:theme.background}}/>Fundo</span>}</button>)}</div></section>
    <section><h2>Conteúdo</h2><label>Título<input value={config.title} maxLength={32} onChange={e=>update('title',e.target.value)}/></label><label>Subtítulo<input value={config.subtitle} maxLength={42} onChange={e=>update('subtitle',e.target.value)}/></label><label>Fonte<select value={config.font} onChange={e=>update('font',e.target.value as PosterConfig['font'])}><option value="helvetica">Helvetica Neue</option><option value="sans">Moderna</option><option value="serif">Editorial</option><option value="mono">Técnica</option></select></label></section>
    <section><div className="section-row"><h2>Gráfico de elevação</h2><label className="switch"><input type="checkbox" checked={config.showElevation} onChange={e=>update('showElevation',e.target.checked)}/><span/></label></div></section>
    <section><div className="section-row"><h2>Dados</h2><label className="switch"><input type="checkbox" checked={config.showLabels} onChange={e=>update('showLabels',e.target.checked)}/><span/></label></div><div className="chips">{labelOptions.map(item=><button key={item.key} disabled={!config.showLabels} className={config.labels.includes(item.key)?'selected':''} onClick={()=>toggleLabel(item.key)}>{item.name}</button>)}</div></section>
    <section><h2>Moldura</h2><div className="frame-options">{([['none','Sem'],['wood','Madeira'],['white','Branca'],['black','Preta']] as const).map(([value,name])=><button key={value} className={config.frame===value?'selected':''} onClick={()=>update('frame',value)}><i className={`frame-swatch ${value}`}/>{name}{value!=='none'&&<span className="frame-price">+ R$ 29</span>}</button>)}</div></section>
  </aside>
}

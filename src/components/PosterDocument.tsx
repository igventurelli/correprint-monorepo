import React, { forwardRef } from 'react'
import type { Activity, LabelKey, MapStyle, PosterConfig } from '../types'
import { getPosterLayout } from '../model/document'

const labelNames: Record<LabelKey,string> = {distance:'DISTÂNCIA',time:'TEMPO',pace:'PACE',date:'DATA',location:'LOCAL',elevation:'ELEVAÇÃO',heartRate:'FC MÉDIA',activityName:'ATIVIDADE'}
const activityValue=(activity:Activity,key:LabelKey)=>key==='activityName'?activity.name.toUpperCase():(activity[key]||'—').toUpperCase()

function MapTexture({style,color,width,height}:{style:MapStyle;color:string;width:number;height:number}){
  const lines=Array.from({length:style==='minimal'?12:22},(_,i)=>i)
  return <g opacity=".22" stroke={color} fill="none">{lines.map(i=><path key={i} d={`M ${-80+i*65} ${height} Q ${width*.38} ${height*(i%7)/7} ${width+80} ${height*(i%5)/5}`} strokeWidth={style==='topographic'?1.5:2.5}/>)}</g>
}

function elevationPath(values:number[]|undefined,width:number,height:number){
  if(!values?.length)return ''
  const min=Math.min(...values),max=Math.max(...values),range=max-min||1
  const points=values.map((value,index)=>[index/(values.length-1)*width,height-((value-min)/range)*(height*.82)] as const)
  return `M0 ${height} `+points.map(([x,y])=>`L${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')+` L${width} ${height} Z`
}

export const PosterDocument=forwardRef<SVGSVGElement,{config:PosterConfig;activity:Activity;mapImage?:string}>(({config,activity,mapImage},ref)=>{
  const layout=getPosterLayout(config),{width:w,height:h,portrait,frame,edge,map,profile,titleY,statsY,statsRowGap}=layout
  const selected=config.showLabels?config.labels.filter(key=>key!=='heartRate'||activity.heartRate):[]
  const font=config.font==='serif'?'Georgia, serif':config.font==='mono'?'Courier New, monospace':'Arial, Helvetica, sans-serif'
  const red=config.secondaryTextColor,ink=config.primaryTextColor,frameFill={wood:'#caa77b',white:'#f8f8f5',black:'#181818',none:'none'}[config.frame]
  const title=config.title||activity.name.toUpperCase()||'SUA CORRIDA'
  const subtitle=config.subtitle||[activity.location,activity.date].filter(Boolean).join(' · ').toUpperCase()||'SÃO PAULO · BRASIL'
  const textX=config.align==='center'?w/2:edge,textAnchor=config.align==='center'?'middle':'start'
  const profileShape=elevationPath(activity.elevationProfile,profile.width,profile.height)
  return <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label="Prévia do pôster CorrePrint">
    <rect width={w} height={h} fill={frameFill}/>
    {frame>0&&config.frame==='wood'&&<g opacity=".16" stroke="#5c3b22">{Array.from({length:12},(_,i)=><path key={i} d={`M0 ${i*h/12} Q${w*.45} ${i*h/12+18} ${w} ${i*h/12-5}`} fill="none" strokeWidth="2"/>)}</g>}
    <rect x={frame} y={frame} width={w-frame*2} height={h-frame*2} fill={config.paperColor}/>
    <g transform={`translate(${map.x} ${map.y})`}>
      <rect width={map.width} height={map.height} fill="#f7f7f5"/>
      {mapImage?<image href={mapImage} width={map.width} height={map.height} preserveAspectRatio="xMidYMid slice"/>:<MapTexture style={config.mapStyle} color={config.mapColor} width={map.width} height={map.height}/>}
      {!mapImage&&activity.route&&<g transform={`translate(${map.width*.04} ${map.height*.06}) scale(${map.width/980} ${map.height/610})`}><path d={activity.route} fill="none" stroke="#fff" strokeWidth={config.routeWidth+5} strokeLinecap="round" strokeLinejoin="round"/><path d={activity.route} fill="none" stroke={config.routeColor} strokeWidth={config.routeWidth} strokeLinecap="round" strokeLinejoin="round"/></g>}
    </g>
    {config.showElevation&&<g transform={`translate(${profile.x} ${profile.y})`} fill={ink}>
      {profileShape?<path d={profileShape}/>:<path d={`M0 ${profile.height-1} H${profile.width}`} stroke={ink} strokeWidth="3"/>}
    </g>}
    <g fontFamily={font}>
      <text x={textX} y={titleY} textAnchor={textAnchor} fill={red} fontSize={portrait?38:34} fontWeight="900" letterSpacing={portrait?3.5:3}>{title}</text>
      <text x={textX} y={titleY+31} textAnchor={textAnchor} fill={ink} fontSize="13" letterSpacing="2.2">{subtitle}</text>
      <line x1={edge+w*.18} x2={w-edge-w*.18} y1={titleY+49} y2={titleY+49} stroke={red} strokeWidth="1.5"/>
      {selected.length>0&&<g transform={`translate(${edge} ${statsY})`}>{selected.map((key,index)=>{const cols=Math.min(selected.length,4),row=Math.floor(index/cols),col=index%cols,cellW=(w-edge*2)/cols;return <g key={key} transform={`translate(${col*cellW} ${row*statsRowGap})`}><text x={cellW/2} textAnchor="middle" fill={red} fontSize={portrait?20:18} fontWeight="800" letterSpacing="1">{activityValue(activity,key)}</text><text x={cellW/2} y="19" textAnchor="middle" fill={ink} fontSize="8" letterSpacing="1.4">{labelNames[key]}</text></g>})}</g>}
      <text x={frame+15} y={h/2} transform={`rotate(-90 ${frame+15} ${h/2})`} textAnchor="middle" fill={ink} fontSize="8" letterSpacing="2.6" opacity=".55">CORREPRINT · STRAVA</text>
      <text x={w-frame-15} y={h/2} transform={`rotate(90 ${w-frame-15} ${h/2})`} textAnchor="middle" fill={ink} fontSize="8" letterSpacing="2.6" opacity=".55">FEITO PARA CORRER · FEITO PARA LEMBRAR</text>
    </g>
  </svg>
})

import 'dotenv/config'
import crypto from 'node:crypto'
import express from 'express'

const app = express()
const port = Number(process.env.API_PORT || 3001)
const appUrl = process.env.APP_URL || 'http://localhost:3000'
const redirectUri = process.env.STRAVA_REDIRECT_URI || `http://localhost:${port}/api/strava/callback`
// Estado temporário de usuário único. Substituir por Redis quando houver autenticação própria.
let stravaAuth = null

app.use(express.json())
app.use((req, res, next) => {
  const origin = req.headers.origin
  if (origin === appUrl) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
  }
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
  if (req.method === 'OPTIONS') return res.status(204).end()
  next()
})

function createOAuthState() {
  const payload = `${Date.now()}.${crypto.randomBytes(18).toString('hex')}`
  const signature = crypto.createHmac('sha256', process.env.STRAVA_CLIENT_SECRET).update(payload).digest('hex')
  return `${payload}.${signature}`
}

function verifyOAuthState(state) {
  const parts = String(state || '').split('.')
  if (parts.length !== 3) return false
  const [timestamp, nonce, signature] = parts
  const payload = `${timestamp}.${nonce}`
  const expected = crypto.createHmac('sha256', process.env.STRAVA_CLIENT_SECRET).update(payload).digest('hex')
  if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return false
  return Number.isFinite(Number(timestamp)) && Date.now() - Number(timestamp) <= 10 * 60_000
}

function configured() {
  return Boolean(process.env.STRAVA_CLIENT_ID && process.env.STRAVA_CLIENT_SECRET)
}

async function tokenRequest(fields) {
  const response = await fetch('https://www.strava.com/api/v3/oauth/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fields)
  })
  const body = await response.json()
  if (!response.ok) throw new Error(body.message || 'Falha na autenticação com o Strava')
  return body
}

async function accessToken() {
  if (!stravaAuth?.access_token) throw Object.assign(new Error('Não conectado ao Strava'), { status: 401 })
  if (stravaAuth.expires_at > Math.floor(Date.now() / 1000) + 3600) return stravaAuth.access_token
  const refreshed = await tokenRequest({
    client_id: process.env.STRAVA_CLIENT_ID, client_secret: process.env.STRAVA_CLIENT_SECRET,
    grant_type: 'refresh_token', refresh_token: stravaAuth.refresh_token
  })
  stravaAuth = { ...stravaAuth, ...refreshed }
  return stravaAuth.access_token
}

async function stravaFetch(path) {
  const token = await accessToken()
  const response = await fetch(`https://www.strava.com/api/v3${path}`, { headers: { authorization: `Bearer ${token}` } })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw Object.assign(new Error(body.message || `Strava respondeu ${response.status}`), { status: response.status })
  }
  return response.json()
}

function decodePolyline(encoded = '') {
  const points = []; let index = 0, lat = 0, lng = 0
  while (index < encoded.length) {
    let shift = 0, result = 0, byte
    do { byte = encoded.charCodeAt(index++) - 63; result |= (byte & 31) << shift; shift += 5 } while (byte >= 32)
    lat += result & 1 ? ~(result >> 1) : result >> 1
    shift = 0; result = 0
    do { byte = encoded.charCodeAt(index++) - 63; result |= (byte & 31) << shift; shift += 5 } while (byte >= 32)
    lng += result & 1 ? ~(result >> 1) : result >> 1
    points.push([lat / 1e5, lng / 1e5])
  }
  return points
}

function routePath(polyline) {
  const points = decodePolyline(polyline)
  if (points.length < 2) return 'M120 510 C300 180 650 180 875 385'
  const lats = points.map(p => p[0]), lngs = points.map(p => p[1])
  const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLng = Math.min(...lngs), maxLng = Math.max(...lngs)
  const latRange = maxLat - minLat || 1, lngRange = maxLng - minLng || 1
  const mapped = points.map(([lat, lng]) => [120 + ((lng-minLng)/lngRange)*755, 510 - ((lat-minLat)/latRange)*380])
  return mapped.map(([x,y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
}

function duration(seconds = 0) {
  const h = Math.floor(seconds/3600), m = Math.floor(seconds%3600/60), s = seconds%60
  return [h,m,s].map(v => String(v).padStart(2,'0')).join(':')
}

function normalizeActivity(activity) {
  const km = (activity.distance || 0) / 1000
  const paceSeconds = km ? Math.round((activity.moving_time || 0) / km) : 0
  const date = new Intl.DateTimeFormat('pt-BR', { day:'2-digit', month:'short', year:'numeric', timeZone: activity.timezone?.split(' ')?.[1] || 'UTC' }).format(new Date(activity.start_date))
  return {
    id: String(activity.id), name: activity.name, location: [activity.location_city, activity.location_state].filter(Boolean).join(', ') || 'Local não informado',
    date: date.toUpperCase().replace('.', ''), distance: `${km.toFixed(2).replace('.', ',')} KM`, time: duration(activity.moving_time),
    pace: `${Math.floor(paceSeconds/60)}:${String(paceSeconds%60).padStart(2,'0')} /KM`, elevation: `${Math.round(activity.total_elevation_gain || 0)} M`,
    heartRate: activity.average_heartrate ? `${Math.round(activity.average_heartrate)} BPM` : undefined,
    route: routePath(activity.map?.summary_polyline || activity.map?.polyline),
    mapPolyline: activity.map?.summary_polyline || activity.map?.polyline || undefined
  }
}

const mapboxStyles = { minimal:'light-v11', streets:'streets-v12', topographic:'outdoors-v12', dark:'dark-v11', satellite:'satellite-streets-v12' }
function themeStyles() {
  try {
    const styles = JSON.parse(process.env.MAPBOX_THEME_STYLES || '{}')
    return Object.fromEntries(Object.entries(styles).filter(([,value]) => /^[\w.-]+\/[\w-]+$/.test(String(value))))
  } catch { return {} }
}

app.get('/api/maps/config', (_req, res) => {
  const token = process.env.MAPBOX_ACCESS_TOKEN || ''
  const custom = Object.fromEntries(Object.entries(themeStyles()).map(([theme,value]) => [theme, `mapbox://styles/${value}`]))
  res.json({ configured: Boolean(token), accessToken: token.startsWith('pk.') ? token : '', themeStyles: custom })
})

app.post('/api/maps/static', async (req, res, next) => {
  try {
    if (!process.env.MAPBOX_ACCESS_TOKEN) return res.status(503).json({ error: 'Configure MAPBOX_ACCESS_TOKEN no arquivo .env' })
    const { polyline, style = 'minimal', theme, routeColor = '#ee5538', routeWidth = 7, mapAspect, mapCenter, mapZoom } = req.body || {}
    if (polyline && typeof polyline !== 'string') return res.status(400).json({ error: 'Polyline da atividade inválida' })
    if (polyline?.length > 7000) return res.status(400).json({ error: 'Rota longa demais para o mapa estático' })
    const color = String(routeColor).replace('#','').replace(/[^0-9a-f]/gi,'').slice(0,6) || 'ee5538'
    const width = Math.max(1, Math.min(20, Number(routeWidth) || 7))
    const aspect = Math.max(.5, Math.min(3, Number(mapAspect) || 1))
    const imageWidth = aspect >= 1 ? 1280 : Math.round(1280 * aspect)
    const imageHeight = aspect >= 1 ? Math.round(1280 / aspect) : 1280
    const dimensions = `${imageWidth}x${imageHeight}`
    const overlay = polyline ? `path-${width}+${color}-1(${encodeURIComponent(polyline)})` : ''
    const customStyle = themeStyles()[theme]
    const [styleOwner, styleId] = customStyle ? customStyle.split('/') : ['mapbox', mapboxStyles[style] || mapboxStyles.minimal]
    const hasCamera = Array.isArray(mapCenter) && mapCenter.length === 2 && Number.isFinite(Number(mapZoom))
    const camera = hasCamera ? `${Number(mapCenter[0]).toFixed(6)},${Number(mapCenter[1]).toFixed(6)},${Number(mapZoom).toFixed(2)}` : 'auto'
    const padding = hasCamera ? '' : '&padding=70'
    const overlayPath = overlay ? `${overlay}/` : ''
    const url = `https://api.mapbox.com/styles/v1/${styleOwner}/${styleId}/static/${overlayPath}${camera}/${dimensions}@2x?access_token=${encodeURIComponent(process.env.MAPBOX_ACCESS_TOKEN)}${padding}`
    const response = await fetch(url)
    if (!response.ok) {
      const message = await response.text()
      throw Object.assign(new Error(`Mapbox respondeu ${response.status}: ${message}`), { status: response.status })
    }
    const image = Buffer.from(await response.arrayBuffer())
    res.setHeader('Content-Type', response.headers.get('content-type') || 'image/png')
    res.setHeader('Cache-Control', 'private, max-age=3600')
    res.send(image)
  } catch (error) { next(error) }
})

app.get('/api/strava/status', (req, res) => {
  res.json({ configured: configured(), connected: Boolean(stravaAuth?.access_token), athlete: stravaAuth?.athlete ? { firstname: stravaAuth.athlete.firstname, lastname: stravaAuth.athlete.lastname, profile: stravaAuth.athlete.profile } : null })
})

app.get('/api/strava/login', (req, res) => {
  if (!configured()) return res.status(503).send('Configure STRAVA_CLIENT_ID e STRAVA_CLIENT_SECRET no arquivo .env')
  const oauthState = createOAuthState()
  const url = new URL('https://www.strava.com/oauth/authorize')
  url.search = new URLSearchParams({ client_id: process.env.STRAVA_CLIENT_ID, redirect_uri: redirectUri, response_type:'code', approval_prompt:'auto', scope:'read,activity:read_all', state:oauthState }).toString()
  res.redirect(url.toString())
})

app.get('/api/strava/callback', async (req, res) => {
  if (req.query.error) return res.redirect(`${appUrl}?strava=denied`)
  if (!verifyOAuthState(req.query.state)) return res.status(403).send('Estado OAuth inválido ou expirado. Tente conectar novamente.')
  try {
    const result = await tokenRequest({ client_id:process.env.STRAVA_CLIENT_ID, client_secret:process.env.STRAVA_CLIENT_SECRET, code:String(req.query.code), grant_type:'authorization_code' })
    stravaAuth = result
    res.redirect(`${appUrl}?strava=connected`)
  } catch (error) { res.redirect(`${appUrl}?strava=error`) }
})

app.get('/api/strava/activities', async (req, res, next) => {
  try {
    const activities = await stravaFetch('/athlete/activities?page=1&per_page=30')
    res.json(activities
      .filter(activity => ['Run','TrailRun','VirtualRun'].includes(activity.sport_type || activity.type))
      .filter(activity => Boolean(activity.map?.summary_polyline || activity.map?.polyline))
      .map(normalizeActivity))
  } catch (error) { next(error) }
})

app.get('/api/strava/activities/:id/elevation', async (req, res, next) => {
  try {
    if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ error:'ID de atividade inválido' })
    const streams = await stravaFetch(`/activities/${req.params.id}/streams?keys=altitude&key_by_type=true`)
    const values = Array.isArray(streams?.altitude?.data) ? streams.altitude.data : []
    const limit = 100, step = Math.max(1, Math.ceil(values.length/limit))
    res.json({ elevationProfile: values.filter((_,index)=>index%step===0).slice(0,limit) })
  } catch (error) { next(error) }
})

app.post('/api/strava/logout', (req, res) => {
  stravaAuth = null
  res.status(204).end()
})

app.use((error, _req, res, _next) => res.status(error.status || 500).json({ error: error.message || 'Erro interno' }))
app.listen(port, '127.0.0.1', () => console.log(`CorrePrint API em http://localhost:${port}`))

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const palettes = {
  ranch:{name:'CorrePrint — The Ranch',background:'#e1c98f',land:'#eadba9',water:'#d7bd7f',road:'#7b3928',label:'#431b12'},
  classic:{name:'CorrePrint — The Classic',background:'#f5dfb6',land:'#fff4dc',water:'#67acd1',road:'#e95c24',label:'#1f075d'},
  inklines:{name:'CorrePrint — Inklines',background:'#ffffff',land:'#eeeeee',water:'#d5d5d5',road:'#929292',label:'#090909'},
  copper:{name:'CorrePrint — Copper Mine',background:'#292929',land:'#4b4b4b',water:'#111111',road:'#777777',label:'#f1f1ed'},
  moonraker:{name:'CorrePrint — Moonraker',background:'#f7f7f7',land:'#dce3e8',water:'#8297a8',road:'#3b5572',label:'#101e30'},
  nightlife:{name:'CorrePrint — Nightlife',background:'#003044',land:'#07434b',water:'#086987',road:'#0a7778',label:'#e8f4ed'},
  daybreak:{name:'CorrePrint — Daybreak',background:'#ffffff',land:'#e9f7ed',water:'#79d6f3',road:'#98dda9',label:'#283139'},
  electric:{name:'CorrePrint — Electric',base:'light-v11',background:'#11175e',land:'#202a91',water:'#4554d2',road:'#7781ee',label:'#ffffff'},
  streets:{name:'CorrePrint — Streets',base:'streets-v12',background:'#f4f1ea',land:'#eeeae1',water:'#8eb8d8',road:'#ffffff',label:'#0b0b0b'},
  mountains:{name:'CorrePrint — Mountains',base:'outdoors-v12',background:'#d9d2b6',land:'#d8ddc5',water:'#8fb1b3',road:'#9b8c72',label:'#24352a'},
  satellite:{name:'CorrePrint — Satellite',base:'satellite-streets-v12',background:'#111713',land:'#31513d',water:'#172b35',road:'#d7d2bd',label:'#ffffff'}
}

const command = process.argv[2] || 'export'
const token = process.env.MAPBOX_STYLE_TOKEN || process.env.MAPBOX_ACCESS_TOKEN
const username = process.env.MAPBOX_USERNAME
const outputDir = resolve('mapbox-styles')

if (!token) throw new Error('Defina MAPBOX_STYLE_TOKEN (ou MAPBOX_ACCESS_TOKEN).')

function recolor(base, palette) {
  const style = structuredClone(base)
  style.name = palette.name
  delete style.id; delete style.owner; delete style.created; delete style.modified; delete style.draft; delete style.protected; delete style.visibility
  for (const layer of style.layers || []) {
    const source = String(layer['source-layer'] || '').toLowerCase()
    layer.paint ||= {}
    if (layer.type === 'background') layer.paint['background-color'] = palette.background
    if (layer.type === 'fill') layer.paint['fill-color'] = source.includes('water') ? palette.water : palette.land
    if (layer.type === 'line') layer.paint['line-color'] = source.includes('water') ? palette.water : source.includes('road') || source.includes('transport') ? palette.road : palette.label
    if (layer.type === 'symbol') {
      layer.paint['text-color'] = palette.label
      layer.paint['text-halo-color'] = palette.background
      layer.paint['text-halo-width'] = 1
    }
  }
  return style
}

async function exportThemes() {
  await mkdir(outputDir, { recursive: true })
  const bases = new Map()
  for (const [id, palette] of Object.entries(palettes)) {
    const baseId = palette.base || 'light-v11'
    if (!bases.has(baseId)) {
      const response = await fetch(`https://api.mapbox.com/styles/v1/mapbox/${baseId}?access_token=${encodeURIComponent(token)}`)
      if (!response.ok) throw new Error(`Não foi possível baixar ${baseId}: ${response.status} ${await response.text()}`)
      bases.set(baseId, await response.json())
    }
    await writeFile(resolve(outputDir, `${id}.json`), `${JSON.stringify(recolor(bases.get(baseId), palette), null, 2)}\n`)
  }
  console.log(`${Object.keys(palettes).length} arquivos criados em ${outputDir}`)
}

async function uploadThemes() {
  if (!username) throw new Error('Defina MAPBOX_USERNAME.')
  const result = {}
  for (const id of Object.keys(palettes)) {
    const body = await readFile(resolve(outputDir, `${id}.json`), 'utf8')
    const response = await fetch(`https://api.mapbox.com/styles/v1/${encodeURIComponent(username)}?access_token=${encodeURIComponent(token)}`, { method:'POST', headers:{'content-type':'application/json'}, body })
    if (!response.ok) throw new Error(`Falha ao enviar ${id}: ${response.status} ${await response.text()}`)
    const style = await response.json()
    result[id] = `${style.owner}/${style.id}`
    console.log(`${id}: mapbox://styles/${style.owner}/${style.id}`)
  }
  console.log(`\nMAPBOX_THEME_STYLES='${JSON.stringify(result)}'`)
}

if (command === 'export') await exportThemes()
else if (command === 'upload') await uploadThemes()
else throw new Error('Use: npm run mapbox:themes -- export | upload')

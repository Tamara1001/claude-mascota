import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { bandsFile, parseOrder, stackBands } from './bands'
import { PALS } from './palettes'

const PANE = 'mascota'
const PANE_BG = '#0C1020' // fondo del panel lateral (tema por defecto: neón)

// El estado "activity" es el nombre de un SVG de assets/ (sin .svg).
const activity = atom({ plugin: 'mascota', key: 'activity' } as const, 'asleep-fluid', { shape: 'm-2' })
const label = atom({ plugin: 'mascota', key: 'label' } as const, 'Descansando', { shape: 'm-2' })
const busy = atom({ plugin: 'mascota', key: 'busy' } as const, false, { shape: 'm-2' })
const hour = atom({ plugin: 'mascota', key: 'hour' } as const, 12, { shape: 'm-2' })
const prompts = atom({ plugin: 'mascota', key: 'prompts' } as const, 0, { shape: 'm-2' })
const actions = atom({ plugin: 'mascota', key: 'actions' } as const, 0, { shape: 'm-2' })
const activeSeconds = atom({ plugin: 'mascota', key: 'activeSeconds' } as const, 0, { shape: 'm-2' })
const files = atom({ plugin: 'mascota', key: 'files' } as const, [] as string[], { shape: 'm-2' })
const toolCounts = atom({ plugin: 'mascota', key: 'toolCounts' } as const, {} as Record<string, number>, {
  shape: 'm-2',
})
const sceneMode = atom({ plugin: 'mascota', key: 'sceneMode' } as const, 'auto', { shape: 'm-3' })
const theme = atom({ plugin: 'mascota', key: 'theme' } as const, 'neon', { shape: 'm-3' })
const paused = atom({ plugin: 'mascota', key: 'paused' } as const, false, { shape: 'm-2' })
const recent = atom({ plugin: 'mascota', key: 'recent' } as const, [] as string[], { shape: 'm-3' })
const collapsed = atom({ plugin: 'mascota', key: 'collapsed' } as const, {} as Record<string, boolean>, {
  shape: 'm-3',
})

// ---------- sprites (SVG animados de assets/, escena de fondo inyectada) ----------

const cache: Record<string, string> = {}

const rect = (x: number, y: number, w: number, h: number, fill: string, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`

const SCENES = [
  { value: 'auto', label: 'Según la hora' },
  { value: 'synthwave', label: 'Synthwave' },
  { value: 'night', label: 'Noche' },
  { value: 'day', label: 'Día' },
  { value: 'none', label: 'Sin fondo' },
]

type ScenePal = { sky: string; bld: string; floor: string; orb: string; star: string; lamp: string }
const SCENE_PAL: Record<string, Record<'night' | 'dusk' | 'day', ScenePal>> = {
  neon: {
    night: { sky: '#0B1024', bld: '#1B2242', floor: '#0A0E1C', orb: '#DDE6FA', star: '#A9C4F0', lamp: '#FF5FA2' },
    dusk: { sky: '#34203F', bld: '#232B4E', floor: '#161B34', orb: '#FF9AB8', star: '#A9C4F0', lamp: '#4FE3FF' },
    day: { sky: '#7F93C4', bld: '#3A4570', floor: '#252A42', orb: '#F3E3B0', star: '#FFFFFF', lamp: '#F3C56B' },
  },
  violeta: {
    night: { sky: '#22103A', bld: '#2F1650', floor: '#150826', orb: '#D9D2EA', star: '#FFE6A8', lamp: '#F4C66E' },
    dusk: { sky: '#8B4F8E', bld: '#44236A', floor: '#55302F', orb: '#FFA65C', star: '#FFE6A8', lamp: '#F4C66E' },
    day: { sky: '#A9D6EE', bld: '#7B6FAE', floor: '#6E5A52', orb: '#F6D77A', star: '#FFFFFF', lamp: '#F4C66E' },
  },
  bosque: {
    night: { sky: '#0F2A28', bld: '#173C36', floor: '#0A1815', orb: '#DDE8D0', star: '#E6E3A8', lamp: '#E6C86E' },
    dusk: { sky: '#7B8F6E', bld: '#2F5247', floor: '#3A3A2A', orb: '#F2B866', star: '#E6E3A8', lamp: '#E6C86E' },
    day: { sky: '#A6D9E3', bld: '#4F8A6E', floor: '#5E5A3E', orb: '#F4D675', star: '#FFFFFF', lamp: '#E6C86E' },
  },
  cálido: {
    night: { sky: '#2B1614', bld: '#4A2622', floor: '#1B0F0D', orb: '#EBDDC4', star: '#F4D9A0', lamp: '#F0B85C' },
    dusk: { sky: '#C27048', bld: '#6B3328', floor: '#3E2218', orb: '#FFD08A', star: '#F4D9A0', lamp: '#F0B85C' },
    day: { sky: '#A4D3EC', bld: '#B4694F', floor: '#7A5240', orb: '#F6D77A', star: '#FFFFFF', lamp: '#F0B85C' },
  },
}

// Coordenadas del viewBox de los sprites: -20 -40 240 220.
const cityScene = (mode: 'night' | 'dusk' | 'day', th: string) => {
  const pal = (SCENE_PAL[th] ?? SCENE_PAL.neon!)[mode]
  const isNight = mode === 'night'
  const isDusk = mode === 'dusk'
  const sky = pal.sky
  const stars = isNight
    ? [[-5, -30], [40, -25], [95, -35], [150, -28], [200, -10], [10, 10], [180, 20], [120, -15]]
        .map(
          ([sx, sy], i) =>
            `<rect x="${sx}" y="${sy}" width="4" height="4" fill="${pal.star}"><animate attributeName="opacity" values="1;0.2;1" dur="${2 + i * 0.4}s" repeatCount="indefinite"/></rect>`,
        )
        .join('')
    : ''
  const orb = `<circle cx="185" cy="-12" r="${isNight ? 13 : 15}" fill="${pal.orb}"/>`
  const bld = pal.bld
  const city = [
    [-20, 70, 30, 60],
    [12, 55, 26, 75],
    [42, 85, 22, 45],
    [150, 70, 28, 60],
    [182, 50, 34, 80],
    [218, 78, 22, 52],
  ]
    .map(([cx, cy, cw, ch]) => rect(cx, cy, cw, ch, bld))
    .join('')
  const lights = isNight
    ? [[18, 70], [18, 90], [190, 62], [198, 82], [158, 85]]
        .map(([lx, ly]) => rect(lx, ly, 4, 4, pal.lamp, 'opacity="0.85"'))
        .join('')
    : ''
  const floor = rect(-20, 138, 240, 42, pal.floor)
  return rect(-20, -40, 240, 220, sky) + stars + orb + city + lights + floor
}

const synthwaveScene = () => {
  const stripes = [88, 98, 106, 112]
    .map((y, i) => rect(55, y, 90, 2 + i, '#2A0F4F'))
    .join('')
  const bld = [
    [-20, 60, 26, 80, 0.9],
    [8, 40, 22, 100, 0.9],
    [34, 78, 20, 62, 0.9],
    [152, 66, 24, 74, 0.9],
    [180, 38, 26, 102, 0.9],
    [210, 72, 24, 68, 0.9],
  ]
    .map(([x, y, w, h]) => rect(x, y, w, h, '#1B0B3A'))
    .join('')
  const wins = [
    [-14, 72], [-14, 92], [-6, 112], [14, 52], [26, 70], [14, 92], [26, 112], [40, 92], [158, 82], [168, 104],
    [188, 50], [200, 70], [190, 94], [204, 116], [216, 88], [226, 110],
  ]
    .map(([wx, wy], i) =>
      rectA(wx, wy, 4, 4, i % 3 === 0 ? '#5EEAD4' : '#F472B6', `<animate attributeName="opacity" values="1;0.3;1" dur="${3 + (i % 5)}s" repeatCount="indefinite"/>`),
    )
    .join('')
  const grid = [0, 1, 2, 3, 4, 5, 6, 7, 8]
    .map(i => `<line x1="${100 + (i - 4) * 6}" y1="140" x2="${100 + (i - 4) * 38}" y2="180" stroke="#E879F9" stroke-width="0.8" opacity="0.6"/>`)
    .join('')
  const hlines = [143, 148, 155, 165, 178]
    .map(y => `<line x1="-20" y1="${y}" x2="220" y2="${y}" stroke="#E879F9" stroke-width="0.8" opacity="0.6"/>`)
    .join('')
  return (
    `<defs><linearGradient id="sw-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14062F"/><stop offset="0.65" stop-color="#5B1A78"/><stop offset="1" stop-color="#C0268F"/></linearGradient>` +
    `<linearGradient id="sw-sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD84D"/><stop offset="1" stop-color="#F43F8E"/></linearGradient></defs>` +
    rect(-20, -40, 240, 220, 'url(#sw-sky)') +
    [[-8, -28], [30, -34], [74, -20], [130, -32], [172, -22], [206, -34], [14, -2], [196, 8]]
      .map(([sx, sy], i) =>
        rectA(sx, sy, 3, 3, '#FFF8C4', `<animate attributeName="opacity" values="1;0.2;1" dur="${2 + i * 0.5}s" repeatCount="indefinite"/>`),
      )
      .join('') +
    `<circle cx="100" cy="92" r="46" fill="url(#sw-sun)"/>` +
    stripes +
    bld +
    wins +
    rect(-20, 140, 240, 40, '#12052B') +
    hlines +
    grid
  )
}

const rectA = (x: number, y: number, w: number, h: number, fill: string, inner: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}">${inner}</rect>`

const sceneFor = (mode: string, h: number, th: string): string => {
  if (mode === 'none') return ''
  if (mode === 'synthwave') return synthwaveScene()
  if (mode === 'night') return cityScene('night', th)
  if (mode === 'day') return cityScene('day', th)
  const isNight = h >= 20 || h < 7
  const isDusk = (h >= 18 && h < 20) || (h >= 7 && h < 9)
  return cityScene(isNight ? 'night' : isDusk ? 'dusk' : 'day', th)
}

const sprite = async (
  $: EngineInterface,
  name: string,
  mode: string,
  h: number,
  withScene: boolean,
): Promise<string> => {
  let svg = cache[name]
  if (svg === undefined) {
    try {
      svg = await $.fs.read(`${$.plugin.root}/assets/${name}.svg`)
    } catch {
      svg = await $.fs.read(`${$.plugin.root}/assets/idle-fluid.svg`)
    }
    cache[name] = svg
  }
  if (!withScene) return svg
  const end = svg.indexOf('>', svg.indexOf('<svg')) + 1
  const close = svg.lastIndexOf('</svg>')
  // El sprite se escala a CARD_W: el radio se pasa a unidades del viewBox para que coincida con las tarjetas.
  const k = 240 / CARD_W
  const rx = (RADIUS * k).toFixed(1)
  return (
    svg.slice(0, end) +
    `<defs><clipPath id="hero-clip"><rect x="-20" y="-40" width="240" height="220" rx="${rx}"/></clipPath></defs><g clip-path="url(#hero-clip)">` +
    sceneFor(mode, h, T.name) +
    svg.slice(end, close) +
    `</g><rect x="${-20 + k / 2}" y="${-40 + k / 2}" width="${240 - k}" height="${220 - k}" rx="${rx}" fill="none" stroke="${T.edge}" stroke-width="${k.toFixed(2)}"/>` +
    svg.slice(close)
  )
}

// Días con actividad (persisten entre sesiones) y racha actual.
const dayKey = (d = new Date()) => d.toLocaleDateString('sv')
const markDay = async ($: EngineInterface) => {
  try {
    const days = ((await $.store.get('days')) as string[] | undefined) ?? []
    const t = dayKey()
    if (!days.includes(t)) await $.store.set('days', [...days, t].slice(-400))
  } catch {
    // sin almacenamiento
  }
}
const readStreak = async ($: EngineInterface): Promise<{ streak: number; total: number }> => {
  try {
    const days = new Set(((await $.store.get('days')) as string[] | undefined) ?? [])
    let n = 0
    const d = new Date()
    if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1)
    while (days.has(dayKey(d))) {
      n++
      d.setDate(d.getDate() - 1)
    }
    return { streak: n, total: days.size }
  } catch {
    return { streak: 0, total: 0 }
  }
}

// ---------- logica ----------

const LABELS: Record<string, string> = {
  'asleep-fluid': 'Durmiendo... zzz',
  'idle-fluid': 'Estirándose un poco',
  'idle-breathe': 'Respirando hondo',
  'idle-look-around': 'Curioseando por ahí',
  'walking-fluid': 'Dando una vuelta',
  'greeting-fluid': '¡Hola! Ya estoy acá',
  'thinking-fluid': 'Pensando...',
  'typing-fluid': 'Editando código',
  'writing-fluid': 'Creando un archivo',
  'reading-fluid': 'Leyendo con atención',
  'running-commands-fluid': 'Ejecutando comandos',
  'searching-code-fluid': 'Buscando en el código',
  'searching-web-fluid': 'Buscando en la web',
  'testing-fluid': 'Probando que todo ande',
  'committing-fluid': 'Guardando cambios (commit)',
  'directing-helpers-fluid': 'Coordinando ayudantes',
  'done-fluid': '¡Listo! Terminé',
  'error-fluid': 'Uy, algo falló',
  'waiting-for-you-fluid': 'Esperando tu respuesta',
  'compacting-fluid': 'Ordenando la memoria',
  'context-nearly-full-fluid': 'Memoria casi llena',
  'plan-progress-fluid': 'Siguiendo el plan',
  'server-running-fluid': 'Servidor en marcha',
  'using-tool-fluid': 'Usando una herramienta',
  'gag-coffee': 'Pausa para el café',
  'gag-dance': '¡Despliegue exitoso!',
  'gag-buffering': 'Cargando... (por siempre)',
  'gag-prompt': 'Rascándome la cabeza',
  'gag-hallucinate': 'Inventando con mucha seguridad',
  'gag-robot': 'Saludando a otra IA',
  'gag-deploy': 'Subiendo a producción',
  'gag-context': 'Ventana de contexto: llena',
  'gag-nap': 'Siesta rápida',
}

const GAGS = [
  'gag-coffee',
  'gag-dance',
  'gag-buffering',
  'gag-prompt',
  'gag-hallucinate',
  'gag-robot',
  'gag-deploy',
  'gag-context',
  'gag-nap',
]

const IDLE = [
  'idle-fluid',
  'idle-breathe',
  'idle-breathe',
  'idle-look-around',
  'idle-look-around',
  'walking-fluid',
  'waiting-for-you-fluid',
  ...GAGS,
]

const basename = (p: string) => p.split(/[\\/]/).pop() ?? p
// "carpeta/archivo": distingue dos archivos con el mismo nombre y da contexto en la tarjeta.
const tail2 = (p: string) => p.split(/[\\/]/).filter(Boolean).slice(-2).join('/')
const short = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s)

const classify = (tool: string, cmd: string): string => {
  if (tool === 'Write') return 'writing-fluid'
  if (['Edit', 'MultiEdit', 'NotebookEdit'].includes(tool)) return 'typing-fluid'
  if (['Bash', 'PowerShell'].includes(tool)) {
    if (/git\s+commit/.test(cmd)) return 'committing-fluid'
    if (/\b(test|pytest|jest|vitest|validate|tsc)\b/.test(cmd)) return 'testing-fluid'
    if (/\b(serve|dev|start|run dev)\b/.test(cmd)) return 'server-running-fluid'
    return 'running-commands-fluid'
  }
  if (tool === 'Read') return 'reading-fluid'
  if (['Grep', 'Glob', 'ToolSearch'].includes(tool)) return 'searching-code-fluid'
  if (['WebSearch', 'WebFetch'].includes(tool)) return 'searching-web-fluid'
  if (['Agent', 'Task'].includes(tool)) return 'directing-helpers-fluid'
  if (/plan|todo|task/i.test(tool)) return 'plan-progress-fluid'
  return 'using-tool-fluid'
}

const fmtTime = (s: number) => {
  const m = Math.floor(s / 60)
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`
}

let lastChange = 0
let bandOrder: Promise<string[]> | undefined // se lee una vez por sesión

async function readBandOrder($: EngineInterface): Promise<string[]> {
  const file = bandsFile(await $.env.get('CLAUDE_CONFIG_DIR'), await $.env.get('HOME'))
  return file && (await $.fs.exists(file)) ? parseOrder(await $.fs.read(file)) : []
}

const setActivity = async ($: EngineInterface, a: string, text?: string) => {
  lastChange = await $.clock.now()
  await update($, activity, () => a)
  await update($, label, () => text ?? LABELS[a] ?? a)
}

const DWELL_MS = 3500
let pendingAct: { a: string; text?: string } | null = null
let flushTimer: { cancel: () => void } | undefined

// Cambia de animación sin parpadeos: cada una dura un mínimo en pantalla y, si llegan varias
// seguidas, se queda con la última. Si solo cambia el texto, lo actualiza al instante.
const requestActivity = async ($: EngineInterface, a: string, text?: string, urgent = false) => {
  const now = await $.clock.now()
  const wait = DWELL_MS - (now - lastChange)
  const cur = await read($, activity)
  if (cur === a) {
    await update($, label, () => text ?? LABELS[a] ?? a)
    return
  }
  if (urgent || wait <= 0) {
    flushTimer?.cancel()
    flushTimer = undefined
    pendingAct = null
    await setActivity($, a, text)
    return
  }
  pendingAct = { a, text }
  if (flushTimer === undefined) {
    flushTimer = $.clock.after(wait, () => {
      flushTimer = undefined
      const p = pendingAct
      pendingAct = null
      return p ? setActivity($, p.a, p.text) : undefined
    })
  }
}

// Recalcula los datos del chat desde el transcript real (sirve tras recargar el mod).
const refreshStats = async ($: EngineInterface) => {
  try {
    const msgs = await $.session.messages()
    if (!Array.isArray(msgs)) return
    let p = 0
    let n = 0
    const tc: Record<string, number> = {}
    const seen: string[] = []
    for (const m of msgs) {
      if (m.role === 'user' && m.text.trim() !== '') p++
      for (const t of m.toolUses) {
        n++
        tc[t.tool] = (tc[t.tool] ?? 0) + 1
        const fp = t.input.file_path
        if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(t.tool) && typeof fp === 'string') {
          seen.push(tail2(fp))
        }
      }
    }
    const fl = [...new Set(seen.reverse())].slice(0, 12)
    await update($, prompts, () => p)
    await update($, actions, () => n)
    await update($, toolCounts, () => tc)
    await update($, files, () => fl)
  } catch {
    // sin transcript: se quedan los contadores en vivo
  }
}

// Datos que publican otros mods (límites del plan y contexto): si no están, se omiten.
type Limit = { label: string; percent: number }

const readBranch = async ($: EngineInterface): Promise<{ dir: string; branch: string }> => {
  try {
    const cwd = await $.session.cwd()
    let branch = ''
    try {
      const head = await $.fs.read(`${cwd}/.git/HEAD`)
      branch = head.startsWith('ref:') ? head.trim().split('/').slice(2).join('/') : head.trim().slice(0, 7)
    } catch {
      branch = ''
    }
    return { dir: basename(cwd), branch }
  } catch {
    return { dir: '', branch: '' }
  }
}

// ---------- datos de uso (los publica token-weather) y tarjetas SVG ----------

const FORECAST = [
  { upTo: 25, icon: '☀', word: 'Despejado', color: '#F9E2AF' },
  { upTo: 50, icon: '☁', word: 'Nublado', color: '#89DCEB' },
  { upTo: 75, icon: '☂', word: 'Chubascos', color: '#89B4FA' },
  { upTo: 90, icon: '☇', word: 'Tormenta', color: '#CBA6F7' },
  { upTo: Infinity, icon: '↯', word: 'Compactar pronto', color: '#F38BA8' },
]
const forecast = (pct: number) => FORECAST.find(f => pct < f.upTo) ?? FORECAST[4]!

type Usage = {
  ctx: { percent: number; tokens: number; window: number } | null
  limits: Limit[]
  cacheLeftMs: number | null
  cacheTtlMs: number
}

const readUsage = async ($: EngineInterface): Promise<Usage> => {
  let readings: unknown
  let limits: unknown
  let since: unknown
  let ttl: unknown
  try {
    readings = await read($, { plugin: 'token-weather', key: 'readings' } as never)
  } catch {
    // token-weather no está
  }
  try {
    limits = await read($, { plugin: 'token-weather', key: 'limits' } as never)
  } catch {
    // sin límites
  }
  try {
    since = await read($, { plugin: 'token-weather', key: 'lastRequestAt' } as never)
  } catch {
    // sin caché
  }
  try {
    ttl = await read($, { plugin: 'token-weather', key: 'detectedTtl' } as never)
  } catch {
    // sin ttl
  }
  const last = Array.isArray(readings)
    ? (readings.at(-1) as { percent?: number; tokens?: number; window?: number } | undefined)
    : undefined
  const ttlMs = ttl === '1h' ? 3_600_000 : 300_000
  const now = await $.clock.now()
  return {
    ctx:
      last && typeof last.percent === 'number'
        ? { percent: last.percent, tokens: last.tokens ?? 0, window: last.window ?? 0 }
        : null,
    limits: Array.isArray(limits) ? (limits as Limit[]) : [],
    cacheLeftMs: typeof since === 'number' ? since + ttlMs - now : null,
    cacheTtlMs: ttlMs,
  }
}

const fmtTok = (n: number) =>
  n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`
const fmtClock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
const tone = (p: number): [string, string] =>
  p >= 80 ? ['#D8645A', '#E0894F'] : p >= 50 ? ['#E3B567', '#D9965B'] : [T.bar1, T.bar2]
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
// Misma familia que la interfaz de Claude Desktop (sans del sistema) en títulos y datos.
const FONT = 'font-family="Segoe UI, system-ui, -apple-system, sans-serif"'
const RADIUS = 12 // radio común de tarjetas y escena, en px
type Theme = {
  name: string
  bg: string // fondo del panel (surface-0 del tema de la app)
  card: string // tarjeta (surface-2)
  edge: string // borde y separadores
  title: string
  num: string // cifras destacadas
  bar1: string
  bar2: string
  text: string // texto principal (text-primary)
  sub: string // texto secundario (text-secondary)
  muted: string // pistas y etiquetas (text-muted)
  accent: string // acento del tema de la app
}
// Los textos y el acento del panel salen de palettes.ts.
const pal = (name: string) => PALS[name] ?? PALS.neon!
const mk = (name: string, t: Omit<Theme, 'name' | 'text' | 'sub' | 'muted' | 'accent'>): Theme => ({
  name,
  ...t,
  text: pal(name).t1,
  sub: pal(name).t2,
  muted: pal(name).t3,
  accent: pal(name).accent,
})
const THEMES: Record<string, Theme> = {
  neon: mk('neon', { bg: '#0C1020', card: '#151B36', edge: '#2B355A', title: '#E3E8F6', num: '#F3C56B', bar1: '#4FE3FF', bar2: '#FF5FA2' }),
  violeta: mk('violeta', { bg: '#170B22', card: '#231334', edge: '#3E2658', title: '#E6CFEA', num: '#E9C98A', bar1: '#8FB8A8', bar2: '#C48FB0' }),
  bosque: mk('bosque', { bg: '#0C1613', card: '#14231E', edge: '#2B433A', title: '#CFE0C3', num: '#D9C27E', bar1: '#7FA58A', bar2: '#B9B07A' }),
  cálido: mk('cálido', { bg: '#1B1210', card: '#2A1C18', edge: '#4A3128', title: '#F0DDC0', num: '#E3B567', bar1: '#B98560', bar2: '#D9A25E' }),
}
const THEME_OPTIONS = [
  { value: 'neon', label: 'Neón (ciudad bajo la lluvia)' },
  { value: 'violeta', label: 'Violeta' },
  { value: 'bosque', label: 'Bosque' },
  { value: 'cálido', label: 'Cálido' },
]
let T = THEMES.neon!
let CARD_W = 250 // ancho de las tarjetas SVG: se ajusta al ancho del panel en cada dibujo
const cardOpen = (h: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD_W} ${h}" width="${CARD_W}" height="${h}">` +
  `<rect x="0.5" y="0.5" width="${CARD_W - 1}" height="${h - 1}" rx="${RADIUS}" fill="${T.card}" stroke="${T.edge}"/>` +
  `<style>.r:hover .hv{fill-opacity:0.55}.b:hover rect{opacity:1;stroke:${T.text};stroke-width:1}</style>`

// Etiqueta corta y en minúscula para una herramienta: "mcp__obrero__generar" -> "generar".
const toolName = (t: string): string => {
  const m = /^mcp__(.+?)__(.+)$/.exec(t)
  return m ? m[2]! : t
}

// Contexto y límites como anillos, pronóstico + tokens, y cuenta regresiva del caché.
const usageCard = (u: Usage): string => {
  const rings: { name: string; pct: number }[] = []
  if (u.ctx) rings.push({ name: 'CONTEXTO', pct: u.ctx.percent })
  for (const l of u.limits) rings.push({ name: `LÍMITE ${l.label.toUpperCase()}`, pct: l.percent })
  const hasCache = u.cacheLeftMs !== null
  const hasRings = rings.length > 0
  const ringsH = hasRings ? 104 : 8
  const H = ringsH + (u.ctx ? 30 : 0) + (hasCache ? 44 : 0) + 8
  const R = 22
  const C = 2 * Math.PI * R
  let g = cardOpen(H)
  const n = Math.max(1, rings.length)
  rings.forEach((r, i) => {
    const cx = (CARD_W / n) * (i + 0.5)
    const p = Math.max(0, Math.min(100, Math.round(r.pct)))
    const [c1, c2] = tone(p)
    g +=
      `<defs><linearGradient id="r${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>` +
      `<circle cx="${cx}" cy="46" r="${R}" fill="none" stroke="${T.bg}" stroke-width="6"/>` +
      `<circle cx="${cx}" cy="46" r="${R}" fill="none" stroke="url(#r${i})" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(C * p) / 100} ${C}" transform="rotate(-90 ${cx} 46)"/>` +
      `<text x="${cx}" y="51" text-anchor="middle" font-size="14" font-weight="700" fill="${T.text}" ${FONT}>${p}%</text>` +
      `<text x="${cx}" y="88" text-anchor="middle" font-size="10" font-weight="600" letter-spacing="0.6" fill="${T.muted}" ${FONT}>${esc(short(r.name, Math.floor(CARD_W / n / 7)))}</text>`
  })
  let y = ringsH
  if (u.ctx) {
    // Separador fino entre los anillos y las filas de datos.
    if (hasRings) g += `<line x1="12" y1="${y}" x2="${CARD_W - 12}" y2="${y}" stroke="${T.edge}"/>`
    const f = forecast(u.ctx.percent)
    g +=
      `<text x="12" y="${y + 21}" font-size="13" font-weight="600" fill="${f.color}" ${FONT}>${f.icon} ${f.word}</text>` +
      `<text x="${CARD_W - 12}" y="${y + 21}" text-anchor="end" font-size="12.5" fill="${T.sub}" ${FONT}>${fmtTok(u.ctx.tokens)} de ${fmtTok(u.ctx.window)} tokens</text>`
    y += 30
  }
  if (hasCache) {
    const left = u.cacheLeftMs as number
    const cold = left <= 0
    const col = cold ? '#D8645A' : left < 60000 ? '#E3B567' : T.bar1
    const frac = cold ? 0 : Math.max(0.02, Math.min(1, left / u.cacheTtlMs))
    g +=
      `<text x="12" y="${y + 18}" font-size="12.5" fill="${T.sub}" ${FONT}>Caché del prompt</text>` +
      `<text x="${CARD_W - 12}" y="${y + 18}" text-anchor="end" font-size="13" font-weight="700" fill="${col}" ${FONT}>${cold ? 'vencida' : `vence en ${fmtClock(left)}`}</text>` +
      `<rect x="12" y="${y + 27}" width="${CARD_W - 24}" height="6" rx="3" fill="${T.bg}"/>` +
      `<rect x="12" y="${y + 27}" width="${(CARD_W - 24) * frac}" height="6" rx="3" fill="${col}"/>`
  }
  return g + '</svg>'
}

const CAT: Record<string, { color: string; name: string }> = {
  t: { color: '#A58FC4', name: 'tus mensajes' },
  e: { color: '#C98AA8', name: 'ediciones' },
  r: { color: '#8DB48A', name: 'comandos' },
  s: { color: '#7FA6BF', name: 'lecturas' },
  a: { color: '#E3B567', name: 'agentes' },
  p: { color: '#7FB5A8', name: 'plan' },
  o: { color: '#9A92A8', name: 'otros' },
}

// Línea de tiempo: una barrita por acción reciente, coloreada por tipo. La leyenda
// muestra solo los tipos que aparecen, con su cantidad.
const timelineCard = (items0: string[]): string => {
  const items = items0.slice(-40)
  const order = Object.keys(CAT).filter(c => items.includes(c))
  const perRow = CARD_W >= 300 ? 3 : 2
  const legendRows = Math.ceil(order.length / perRow)
  const H = items.length === 0 ? 48 : 58 + legendRows * 18
  const slot = (CARD_W - 24) / 40
  let g = cardOpen(H)
  if (items.length === 0) {
    g += `<text x="14" y="29" font-size="12.5" fill="${T.muted}" ${FONT}>Sin actividad todavía</text>`
    return g + '</svg>'
  }
  items.forEach((c, i) => {
    const x = 12 + (40 - items.length + i) * slot
    const o = 0.4 + (0.6 * (i + 1)) / items.length
    g += `<g class="b"><title>${esc((CAT[c] ?? CAT.o!).name)}</title><rect x="${x.toFixed(1)}" y="14" width="${(slot - 1.5).toFixed(1)}" height="26" rx="2.5" fill="${(CAT[c] ?? CAT.o!).color}" opacity="${o.toFixed(2)}"/></g>`
  })
  const colW = (CARD_W - 24) / perRow
  order.forEach((c, i) => {
    const x = 12 + (i % perRow) * colW
    const y = 60 + Math.floor(i / perRow) * 18
    const count = items.filter(v => v === c).length
    g +=
      `<circle cx="${x + 4}" cy="${y - 4}" r="3.5" fill="${CAT[c]!.color}"/>` +
      `<text x="${x + 12}" y="${y}" font-size="11" fill="${T.sub}" ${FONT}>${CAT[c]!.name} <tspan fill="${T.muted}">${count}</tspan></text>`
  })
  return g + '</svg>'
}

// Barras horizontales de las herramientas más usadas.
const toolsCard = (top: [string, number][]): string => {
  const rowH = 26
  const H = top.length * rowH + 16
  const max = Math.max(1, ...top.map(t => t[1]))
  const sum = Math.max(1, top.reduce((a, t) => a + t[1], 0))
  const barX = Math.round(CARD_W * 0.42)
  const barW = CARD_W - barX - 44
  let g =
    cardOpen(H) +
    `<defs><linearGradient id="tb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${T.bar1}"/><stop offset="1" stop-color="${T.bar2}"/></linearGradient></defs>`
  top.forEach(([name, count], i) => {
    const y = 12 + i * rowH
    g +=
      `<g class="r"><title>${esc(name)}: ${count} ${count === 1 ? 'uso' : 'usos'} (${Math.round((count / sum) * 100)}% de las principales)</title><rect class="hv" x="6" y="${y - 2}" width="${CARD_W - 12}" height="${rowH - 2}" rx="8" fill="${T.edge}" fill-opacity="0"/>` +
      `<text x="14" y="${y + 15}" font-size="12.5" fill="${T.text}" ${FONT}>${esc(short(toolName(name), Math.floor((barX - 22) / 7)))}</text>` +
      `<rect x="${barX}" y="${y + 6}" width="${barW}" height="8" rx="4" fill="${T.bg}"/>` +
      `<rect x="${barX}" y="${y + 6}" width="${Math.max(8, (barW * count) / max)}" height="8" rx="4" fill="url(#tb)"/>` +
      `<text x="${CARD_W - 14}" y="${y + 15}" text-anchor="end" font-size="12.5" font-weight="700" fill="${T.num}" ${FONT}>${count}</text></g>`
  })
  return g + '</svg>'
}

// Estado actual: qué hace ahora, dónde (proyecto y rama), datos del chat y racha.
const statusCard = (
  text: string,
  act: string,
  where: string,
  msgs: number,
  acts: number,
  secs: number,
  st: { streak: number; total: number },
): string => {
  const dot =
    act === 'asleep-fluid' ? T.muted : act === 'done-fluid' ? '#8FB8A8' : act === 'error-fluid' ? '#F43F5E' : '#F4C66E'
  const room = Math.floor((CARD_W - 28) / 6.6)
  let y = 32
  let g =
    `<circle cx="20" cy="${y - 5}" r="4.5" fill="${dot}"/>` +
    `<text x="32" y="${y}" font-size="15" font-weight="600" fill="${T.text}" ${FONT}>${esc(short(text, Math.floor((CARD_W - 44) / 8)))}</text>`
  if (where !== '') {
    y += 22
    g += `<text x="14" y="${y}" font-size="12" fill="${T.muted}" ${FONT}>${esc(short(where, room))}</text>`
  }
  y += 22
  g += `<text x="14" y="${y}" font-size="12" fill="${T.sub}" ${FONT}>${esc(short(`${msgs} ${msgs === 1 ? 'mensaje' : 'mensajes'} · ${acts} ${acts === 1 ? 'acción' : 'acciones'} · ◷ ${fmtTime(secs)}`, room))}</text>`
  if (st.total > 0) {
    y += 20
    const racha = st.streak > 0 ? `Racha: ${st.streak} ${st.streak === 1 ? 'día' : 'días'} seguidos` : 'Hoy empieza una racha'
    g += `<text x="14" y="${y}" font-size="12" fill="${T.num}" ${FONT}>${esc(short(`${racha} · ${st.total} en total`, room))}</text>`
  }
  return cardOpen(y + 16) + g + '</svg>'
}

// Título de sección: sans, chico y seminegrita, como los encabezados de la barra lateral de Claude.
const TITLE_H = 28
const titleSvg = (w: number, title: string, hint: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${TITLE_H}" width="${w}" height="${TITLE_H}">` +
  `<text x="2" y="19" font-size="13" font-weight="600" fill="${T.title}" ${FONT}>${esc(title)}</text>` +
  (hint !== '' ? `<text x="${w - 2}" y="19" text-anchor="end" font-size="11.5" fill="${T.muted}" ${FONT}>${esc(hint)}</text>` : '') +
  `</svg>`

const EXT_COLOR: Record<string, string> = {
  ts: '#8FB8A8', tsx: '#8FB8A8', js: '#8FB8A8', jsx: '#8FB8A8', mjs: '#8FB8A8', py: '#8FB8A8',
  json: '#F4C66E', yml: '#F4C66E', yaml: '#F4C66E', toml: '#F4C66E', env: '#F4C66E',
  md: '#CE94E0', txt: '#CE94E0',
  svg: '#E6A3C4', png: '#E6A3C4', jpg: '#E6A3C4',
}

// Archivos tocados: punto de color por tipo, nombre, carpeta y +/-.
const filesCard = (fl: string[], diffs: Record<string, { add: number; del: number }>): string => {
  const shown = fl.slice(0, 8)
  const rowH = 40
  const H = shown.length * rowH + 8 + (fl.length > 8 ? 22 : 0)
  let g = cardOpen(H)
  shown.forEach((f, i) => {
    const y = 4 + i * rowH
    const parts = f.split(/[\\/]/)
    const base = parts.pop() ?? f
    const dir = parts.pop() ?? ''
    const ext = base.includes('.') ? (base.split('.').pop() ?? '').toLowerCase() : ''
    const d = diffs[base]
    const room = Math.floor((CARD_W - (d ? 100 : 44)) / 7.2)
    // Con carpeta: nombre arriba y carpeta abajo; sin carpeta, el nombre queda centrado en la fila.
    const nameY = dir !== '' ? y + 18 : y + 25
    g +=
      `<g class="r"><title>${esc(f)}${d ? ` · +${d.add} −${d.del} líneas` : ''}</title><rect class="hv" x="6" y="${y + 3}" width="${CARD_W - 12}" height="${rowH - 6}" rx="8" fill="${T.edge}" fill-opacity="0"/>` +
      `<circle cx="20" cy="${nameY - 4.5}" r="4" fill="${EXT_COLOR[ext] ?? T.muted}"/>` +
      `<text x="32" y="${nameY}" font-size="13" font-weight="600" fill="${T.text}" ${FONT}>${esc(short(base, room))}</text>` +
      (dir !== '' ? `<text x="32" y="${y + 33}" font-size="11" fill="${T.muted}" ${FONT}>${esc(short(dir + '/', room))}</text>` : '')
    if (d)
      g += `<text x="${CARD_W - 14}" y="${nameY}" text-anchor="end" font-size="12" font-weight="600" ${FONT}><tspan fill="#7FD4A0">+${d.add}</tspan><tspan fill="${T.muted}"> </tspan><tspan fill="#F08A8A">−${d.del}</tspan></text>`
    g += '</g>'
    if (i < shown.length - 1)
      g += `<line x1="14" y1="${y + rowH + 0.5}" x2="${CARD_W - 14}" y2="${y + rowH + 0.5}" stroke="${T.edge}" opacity="0.7"/>`
  })
  if (fl.length > 8) g += `<text x="14" y="${H - 10}" font-size="11" fill="${T.muted}" ${FONT}>… y ${fl.length - 8} más</text>`
  return g + '</svg>'
}

const catOf = (act: string): string =>
  act.startsWith('typing') || act.startsWith('writing')
    ? 'e'
    : ['running-commands-fluid', 'testing-fluid', 'committing-fluid', 'server-running-fluid'].includes(act)
      ? 'r'
      : act.startsWith('searching') || act === 'reading-fluid'
        ? 's'
        : act === 'directing-helpers-fluid'
          ? 'a'
          : act === 'plan-progress-fluid'
            ? 'p'
            : 'o'

const fileDiff: Record<string, { add: number; del: number }> = {}

// Sprite liviano para la banda (los originales tienen pocos cuadros; los "fluid" pesan mucho más).
const bandSprite = async ($: EngineInterface, name: string): Promise<string> => {
  const base = name.startsWith('gag-') || name.startsWith('idle-') ? 'idle' : name.replace(/-fluid$/, '')
  const key = 's:' + base
  let svg = cache[key]
  if (svg === undefined) {
    try {
      svg = await $.fs.read(`${$.plugin.root}/assets-small/${base}.svg`)
    } catch {
      svg = await $.fs.read(`${$.plugin.root}/assets-small/idle.svg`)
    }
    cache[key] = svg
  }
  return svg
}

// ---------- Replay: ediciones del último turno, paso a paso (adaptado de Replay Theater, Apache-2.0) ----------

type Line = { op: string; t: string }
type Step = { tool: string; file: string; diff: Line[]; note: string }

const PANE_REPLAY = 'mascota-replay'
const MAX_DIFF = 12
const replay = { pending: [] as Step[], steps: [] as Step[], index: 0 }

const splitLines = (text: unknown): string[] => {
  if (text === undefined || text === null || text === '') return []
  const lines = String(text).split('\n')
  if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop()
  return lines
}

const trimContext = (lines: Line[]): Line[] => {
  if (!lines.some(l => l.op !== ' ')) return lines.slice(0, MAX_DIFF)
  const keep = lines.map(
    (l, k) => l.op !== ' ' || (lines[k - 1] !== undefined && lines[k - 1]!.op !== ' ') || (lines[k + 1] !== undefined && lines[k + 1]!.op !== ' '),
  )
  const out: Line[] = []
  let skipped = false
  lines.forEach((l, k) => {
    if (keep[k]) {
      if (skipped && out.length) out.push({ op: '~', t: '⋯' })
      out.push(l)
      skipped = false
    } else skipped = true
  })
  return out
}

const diffLines = (oldText: unknown, newText: unknown): Line[] => {
  const a = splitLines(oldText)
  const b = splitLines(newText)
  if (a.length > 400 || b.length > 400) {
    return [...a.map(t => ({ op: '-', t })), ...b.map(t => ({ op: '+', t }))]
  }
  const n = a.length
  const m = b.length
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!)
  const out: Line[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ op: ' ', t: a[i]! })
      i++
      j++
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) out.push({ op: '-', t: a[i++]! })
    else out.push({ op: '+', t: b[j++]! })
  }
  while (i < n) out.push({ op: '-', t: a[i++]! })
  while (j < m) out.push({ op: '+', t: b[j++]! })
  return trimContext(out)
}

const stepsFor = async ($: EngineInterface, a: Record<string, unknown>, tool: string): Promise<Step[]> => {
  let cwd = ''
  try {
    cwd = (await $.session.cwd()).replace(/\\/g, '/')
  } catch {
    // ruta completa
  }
  const fp = typeof a.file_path === 'string' ? a.file_path : ''
  const norm = fp.replace(/\\/g, '/')
  const file = !fp ? '(archivo desconocido)' : cwd && norm.startsWith(cwd + '/') ? norm.slice(cwd.length + 1) : norm
  if (tool === 'Edit') {
    return [{ tool, file, diff: diffLines(a.old_string, a.new_string), note: a.replace_all ? 'reemplazar todo' : '' }]
  }
  if (tool === 'MultiEdit' && Array.isArray(a.edits)) {
    const edits = a.edits as { old_string?: unknown; new_string?: unknown }[]
    return edits.map((ed, k) => ({
      tool,
      file,
      diff: diffLines(ed.old_string, ed.new_string),
      note: `edición ${k + 1} de ${edits.length}`,
    }))
  }
  if (tool === 'Write') {
    let before = ''
    let isNew = true
    try {
      if (fp && (await $.fs.exists(fp))) {
        before = await $.fs.read(fp)
        isNew = false
      }
    } catch {
      // se muestra como archivo nuevo
    }
    return [{ tool, file, diff: diffLines(before, a.content), note: isNew ? 'archivo nuevo' : 'reescrito' }]
  }
  return []
}

// Abre el panel de otro mod directo, sin mandar ningún comando al chat.
const CMDS: { c: string; l: string }[] = [
  { c: 'compact', l: '⇲ Compactar' },
  { c: 'clear', l: '✕ Limpiar' },
  { c: 'context', l: '◔ Contexto' },
  { c: 'cost', l: '$ Costo' },
  { c: 'model', l: '◇ Modelo' },
  { c: 'resume', l: '↺ Retomar' },
  { c: 'status', l: 'ⓘ Estado' },
  { c: 'memory', l: '✎ Memoria' },
  { c: 'mcp', l: '⌁ MCP' },
  { c: 'help', l: '? Ayuda' },
]
let armed = '' // comando destructivo esperando segunda pulsación

const runCmd = ($: EngineInterface, c: string) => {
  if ((c === 'clear' || c === 'compact') && armed !== c) {
    armed = c
    $.ui.toast(`Tocá "¿Seguro?" para ${c === 'clear' ? 'limpiar la conversación' : 'compactar el contexto'}`)
    $.ui.invalidate('ui.render')
    setTimeout(() => {
      armed = ''
      $.ui.invalidate('ui.render')
    }, 5000)
    return
  }
  armed = ''
  $.command.run({ command: c }).catch((err: unknown) => $.ui.toast(`/${c}: ${String(err)}`))
}

// Banda legible sobre el fondo animado: cada banda apilada (la nuestra y la de token-weather)
// va en una tarjeta opaca con el color del tema. Solo en Desktop/móvil: la terminal no dibuja fondo.
// Se tocan solo las props de cada caja `band:*`; la columna `bands` y sus claves quedan iguales.
const cardBands = (col: unknown, th: Theme): unknown => {
  const c = col as { props?: Record<string, unknown>; children?: unknown[] } | null
  if (!c || !Array.isArray(c.children)) return col
  return {
    ...c,
    children: c.children.map(k => {
      const n = k as { type?: string; props?: Record<string, unknown> } | null
      const key = n?.props?.key
      if (!n || n.type !== 'Box' || typeof key !== 'string' || !key.startsWith('band:')) return k
      return {
        ...n,
        props: {
          ...n.props,
          backgroundColor: th.card,
          borderStyle: 'round',
          borderColor: th.edge,
          paddingX: 1,
          marginBottom: 'xs',
        },
      }
    }),
  }
}

const openOther = ($: EngineInterface, id: string, title: string) => () => {
  $.ui
    .open({ id, title })
    .then(r => {
      if (r && r.isPlaced === false) $.ui.toast(`${title}: no hay lugar para el panel`)
    })
    .catch((err: unknown) => $.ui.toast(`${title}: ${String(err)}`))
}

// Cambia los botones de otro mod (por su clave) dentro de un árbol ya dibujado.
const swapButtons = (node: unknown, repl: Record<string, unknown>): unknown => {
  if (!node || typeof node !== 'object') return node
  const n = node as { type?: string; props?: { key?: unknown }; children?: unknown[] }
  const k = n.props?.key
  if (n.type === 'Button' && typeof k === 'string' && k in repl) return repl[k]
  if (Array.isArray(n.children)) return { ...n, children: n.children.map(c => swapButtons(c, repl)) }
  return node
}

const openReplay = async ($: EngineInterface) => {
  if (!replay.steps.length) return
  replay.index = 0
  await $.ui.open({ id: PANE_REPLAY, title: 'Replay', focus: true, closeOnEscape: true })
  $.ui.invalidate('ui.render')
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'mascota', description: 'Abre el panel de la mascota' })
    void $.ui.open({ id: PANE, title: 'Mascota', backgroundColor: PANE_BG })
    await refreshStats($)

    const start = await $.clock.now()
    lastChange = start
    await update($, hour, () => new Date(start).getHours())
    await setActivity($, 'greeting-fluid')

    $.clock.every(10000, async () => {
      const now = await $.clock.now()
      const hh = new Date(now).getHours()
      await update($, hour, () => hh)
      if (await read($, busy)) {
        await update($, activeSeconds, s => s + 10)
        return
      }
      if (await read($, paused)) return
      const cur = await read($, activity)
      const quick = cur === 'done-fluid' || cur === 'error-fluid' || cur === 'greeting-fluid'
      const hold = quick ? 8000 : 40000
      if (now - lastChange < hold) return
      const isNight = hh >= 23 || hh < 7
      let pick: string
      if (isNight && Math.random() < 0.7) pick = 'asleep-fluid'
      else {
        const pool = IDLE.filter(a => a !== cur)
        pick = pool[Math.floor(Math.random() * pool.length)] ?? 'idle-breathe'
      }
      await setActivity($, pick)
    })

    return next(e)
  })

  on('command.run', { command: 'mascota' }, async $ => {
    await $.ui.open({ id: PANE, title: 'Mascota', backgroundColor: PANE_BG })
    return { text: 'Panel de la mascota abierto.' }
  })

  on('prompt.submit', async ($, e, next) => {
    await update($, busy, () => true)
    await update($, prompts, n => n + 1)
    void markDay($)
    await update($, recent, l => [...l, 't'].slice(-40))
    await requestActivity($, 'thinking-fluid', undefined, true)
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const a = e as unknown as Record<string, unknown>
    const cmd = typeof a.command === 'string' ? a.command : ''
    const act = classify(e.tool, cmd)
    let text = LABELS[act] ?? act
    const fp = typeof a.file_path === 'string' ? a.file_path : typeof a.path === 'string' ? a.path : ''
    if ((act === 'typing-fluid' || act === 'writing-fluid') && fp) {
      text = `${act === 'writing-fluid' ? 'Creando' : 'Editando'} ${short(basename(fp), 28)}`
      const entry = tail2(fp)
      await update($, files, list => [entry, ...list.filter(f => f !== entry)].slice(0, 12))
    } else if (cmd) {
      text = `${LABELS[act] ?? 'Ejecutando'}: ${short(cmd, 30)}`
    } else if (act === 'reading-fluid' && fp) {
      text = `Leyendo ${short(basename(fp), 28)}`
    }
    await update($, busy, () => true)
    await update($, actions, n => n + 1)
    await update($, toolCounts, c => ({ ...c, [e.tool]: (c[e.tool] ?? 0) + 1 }))
    await requestActivity($, act, text)
    await update($, recent, l => [...l, catOf(act)].slice(-40))
    if (['Edit', 'Write', 'MultiEdit'].includes(e.tool)) {
      try {
        const steps = await stepsFor($, a, e.tool)
        replay.pending.push(...steps)
        for (const s of steps) {
          const k = basename(s.file)
          const cur = fileDiff[k] ?? { add: 0, del: 0 }
          fileDiff[k] = {
            add: cur.add + s.diff.filter(l => l.op === '+').length,
            del: cur.del + s.diff.filter(l => l.op === '-').length,
          }
        }
      } catch {
        // grabar nunca debe frenar la edición
      }
    }
    const ran = await next(e)
    return ran
  })

  on('turn.start', ($, e, next) => {
    if (!e.agentId) replay.pending = []
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (!e.agentId) {
      if (replay.pending.length) {
        replay.steps = replay.pending
        replay.pending = []
        replay.index = 0
        $.ui.invalidate('ui.render')
      }
      await update($, busy, () => false)
      if (e.reason === 'answer') await requestActivity($, 'done-fluid', undefined, true)
      else if (e.reason === 'aborted') await requestActivity($, 'waiting-for-you-fluid', 'Interrumpido', true)
      else await requestActivity($, 'error-fluid', undefined, true)
      await refreshStats($)
    }
    return next(e)
  })

  // Banda sobre el prompt: convive con las de otros mods (contexto, caché, límites...)
  // usando la misma convención de apilado que token-weather.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const rest = await next(e)
    if (e.props.hasSurvey) return rest
    const { Box, Text, Svg, Button } = $.ui.resolve(e)
    const a = await read($, activity)
    const text = await read($, label)
    const p = await read($, prompts)
    // Sprite liviano y sin marco interactivo: así no se traba al cambiar de animación.
    const svg = await bandSprite($, a)
    const cols = e.props.bodyColumns || 100
    const isNarrow = cols < 80
    const nEdits = replay.steps.length
    // En Desktop/móvil cada banda va en tarjeta (cardBands le pone el padding); en la terminal, como antes.
    const isCard = e.surface === 'desktop' || e.surface === 'mobile'
    const th = THEMES[await read($, theme)] ?? THEMES.neon!
    const padX = isCard ? 0 : 1
    const top = (
      <Box key="mascota-top" flexDirection="row" paddingX={padX} alignItems="center">
        <Svg key="mascota-sprite" source={svg} alt={text} width={isNarrow ? 36 : 48} height={isNarrow ? 33 : 44} />
        <Box flexDirection="column" paddingLeft={1}>
          <Text bold>{short(text, isNarrow ? 24 : 44)}</Text>
          <Text dimColor>{`${p} mensajes`}</Text>
        </Box>
        {nEdits > 0 && (
          <Box marginLeft={2}>
            <Button key="open-replay" label={`Repasar ediciones (${nEdits})`} onPress={() => void openReplay($)} />
          </Box>
        )}
      </Box>
    )
    // Los iconos de archivos y agentes de la banda de token-weather mandaban un comando al chat:
    // se cambian por botones que abren el panel directo.
    const cwdName = (await readBranch($)).dir || 'proyecto'
    const below: unknown = swapButtons(rest, {
      files: <Button key="files" label="🗀" plain onPress={openOther($, 'filetree', `Archivos: ${cwdName}`)} />,
      agents: <Button key="agents" label="◈" plain onPress={openOther($, 'savvy-agents', 'Agentes')} />,
    })
    const mine = top
    bandOrder ??= readBandOrder($).catch(() => [])
    const stacked = stackBands(below as never, 'mascota', mine, 'above', await bandOrder)
    return (isCard ? cardBands(stacked, th) : stacked) as typeof stacked
  })

  on('ui.render', { component: 'Pane', requestId: PANE_REPLAY }, ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const total = replay.steps.length
    if (!total) return <Text dimColor>No hay ediciones para repasar.</Text>
    const k = Math.max(0, Math.min(replay.index, total - 1))
    const step = replay.steps[k]!
    const width = Math.max(40, (e.props.bodyColumns || 60) - 4)
    const add = step.diff.filter(l => l.op === '+').length
    const del = step.diff.filter(l => l.op === '-').length
    const shown = step.diff.slice(0, MAX_DIFF)
    const go = (to: number) => {
      replay.index = Math.max(0, Math.min(to, total - 1))
      $.ui.invalidate('ui.render')
    }
    return (
      <Box flexDirection="column" paddingX={1}>
        <Box flexDirection="row" justifyContent="space-between">
          <Text bold color="magenta">
            ▶ Replay
          </Text>
          <Text bold>{`paso ${k + 1} de ${total}`}</Text>
        </Box>
        <Box flexDirection="row">
          {replay.steps.map((_, n) => (
            <Text key={`s${n}`} inverse={n === k} color={n === k ? 'cyan' : undefined} dimColor={n !== k}>
              {` ${n + 1} `}
            </Text>
          ))}
        </Box>
        <Text bold color="cyan" wrap="truncate-start">
          {step.file}
        </Text>
        <Box flexDirection="row" columnGap={2}>
          <Text dimColor>{`${step.tool}${step.note ? ' · ' + step.note : ''}`}</Text>
          <Text color="green">{`+${add}`}</Text>
          <Text color="red">{`-${del}`}</Text>
        </Box>
        <Box flexDirection="column" marginTop={1}>
          {shown.map((l, n) => (
            <Text
              key={`d${n}`}
              color={l.op === '+' ? 'green' : l.op === '-' ? 'red' : undefined}
              dimColor={l.op === ' ' || l.op === '~'}
              wrap="truncate-end"
            >
              {`${l.op === '~' ? ' ' : l.op} ${l.t}`.slice(0, width)}
            </Text>
          ))}
          {step.diff.length > MAX_DIFF && <Text dimColor>{`  … ${step.diff.length - MAX_DIFF} líneas más`}</Text>}
          {shown.length === 0 && <Text dimColor>  (sin cambios de línea)</Text>}
        </Box>
        <Box flexDirection="row" columnGap={2} marginTop={1}>
          <Button key="prev" label="◀ Anterior" hotkey="p" onPress={() => go(k - 1)} />
          <Button key="next" label="Siguiente ▶" hotkey="n" autoFocus onPress={() => go(k + 1)} />
          <Button key="close" label="Cerrar" hotkey="c" onPress={() => void $.ui.close({ id: PANE_REPLAY })} />
        </Box>
      </Box>
    )
  })

  // Dashboard lateral: escena + tarjetas de uso, actividad, herramientas y archivos.
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Svg, Button, Select } = $.ui.resolve(e)
    const a = await read($, activity)
    const hr = await read($, hour)
    const mode = await read($, sceneMode)
    const isPaused = await read($, paused)
    const text = await read($, label)
    const p = await read($, prompts)
    const secs = await read($, activeSeconds)
    const fl = await read($, files)
    const tc = await read($, toolCounts)
    const rec = await read($, recent)
    const col = await read($, collapsed)
    const th = await read($, theme)
    T = THEMES[th] ?? THEMES.neon!
    const streak = await readStreak($)
    let cmdNames: Set<string> | null = null
    try {
      const list = await $.command.list()
      if (list.length > 0) cmdNames = new Set(list.map(x => x.name.replace(/^\//, '')))
    } catch {
      // sin lista: se muestran todos
    }
    const top = Object.entries(tc)
      .sort((x, y) => y[1] - x[1])
      .slice(0, 5)
    // Todo se escala al ancho del panel (unos 8 px por columna) y queda centrado si se agranda.
    // CARD_W se fija antes de dibujar la escena: su radio depende del ancho.
    const cols = e.props.bodyColumns || 40
    const W = Math.max(230, Math.min(420, cols * 8 - 24))
    CARD_W = W
    const svg = await sprite($, a, mode, hr, true)
    const usage = await readUsage($)
    const proj = await readBranch($)
    const nActs = await read($, actions)
    const nEdits = replay.steps.length
    const hasUsage = usage.ctx !== null || usage.limits.length > 0 || usage.cacheLeftMs !== null
    const heroH = Math.round((W * 220) / 240)
    // Las tarjetas llevan alto explícito: sin él, cada redibujo las colapsa un instante y el scroll vuelve arriba.
    const svgH = (s: string) => Number(/height="([\d.]+)"/.exec(s)?.[1] ?? 100)
    const usageSvg = usageCard(usage)
    const timelineSvg = timelineCard(rec)
    const toolsSvg = toolsCard(top)
    const where = proj.dir !== '' ? `⎇ ${proj.dir}${proj.branch !== '' ? ' · ' + proj.branch : ''}` : ''
    const statusSvg = statusCard(text, a, where, p, nActs, secs, streak)
    const filesSvg = filesCard(fl, fileDiff)
    const wCells = Math.ceil(W / 8) + 2

    const isOpen = (id: string) => col[id] !== true
    const head = (id: string, title: string, hint = '') => {
      const tsvg = titleSvg(W - 34, title, hint)
      return (
        <Box key={`h-${id}`} flexDirection="row" justifyContent="space-between" alignItems="center" marginTop={1}>
          <Svg key={`ts-${id}`} source={tsvg} alt={title} width={W - 34} height={TITLE_H} />
          <Button key={`t-${id}`} plain onPress={() => void update($, collapsed, c => ({ ...c, [id]: !c[id] }))}>
            <Text color={T.accent} bold>
              {isOpen(id) ? '▾' : '▸'}
            </Text>
          </Button>
        </Box>
      )
    }

    return (
      <Box flexDirection="column" alignItems="center" paddingX={1} paddingY={1} minHeight="100%" backgroundColor={T.bg}>
        <Box flexDirection="column" width={wCells}>
       <Svg key="hero" source={svg} alt={text} width={W} height={heroH} />
        <Box key="status" marginTop={1}>
          <Svg key="statussvg" source={statusSvg} alt={text} width={W} height={svgH(statusSvg)} />
        </Box>

        {head('uso', 'Uso', usage.cacheLeftMs !== null && usage.cacheLeftMs <= 0 ? 'caché vencida' : '')}
        {isOpen('uso') &&
          (hasUsage ? (
            <Svg key="usage" source={usageSvg} alt="Contexto, límites del plan y caché" width={W} height={svgH(usageSvg)} />
          ) : (
            <Text dimColor>El uso aparece después del primer turno.</Text>
          ))}

        {head('arch', 'Archivos editados', fl.length > 0 ? `${fl.length}` : '')}
        {isOpen('arch') && fl.length === 0 && <Text dimColor>Todavía no se editó ningún archivo.</Text>}
        {isOpen('arch') && fl.length > 0 && (
          <Svg key="filessvg" isInteractive source={filesSvg} alt="Archivos editados" width={W} height={svgH(filesSvg)} />
        )}

        {head('act', 'Actividad', rec.length > 0 ? `últimas ${rec.length}` : '')}
        {isOpen('act') && <Svg key="timeline" isInteractive source={timelineSvg} alt="Actividad reciente" width={W} height={svgH(timelineSvg)} />}
        {isOpen('act') && top.length > 0 && (
          <Box marginTop={1}>
            <Svg key="tools" isInteractive source={toolsSvg} alt="Herramientas más usadas" width={W} height={svgH(toolsSvg)} />
          </Box>
        )}

        {head('acc', 'Acciones')}
        {isOpen('acc') && (
          <Box key="acc-body" flexDirection="column" rowGap={1}>
            <Box flexDirection="row" flexWrap="wrap" columnGap={1} rowGap={1}>
              {nEdits > 0 && <Button key="replay" label={`↻ Repasar ediciones (${nEdits})`} onPress={() => void openReplay($)} />}
              <Button
                key="files"
                label="▤ Archivos"
                onPress={openOther($, 'filetree', `Archivos: ${proj.dir || 'proyecto'}`)}
              />
              <Button key="agents" label="◈ Agentes" onPress={openOther($, 'savvy-agents', 'Agentes')} />
              <Button
                key="gag"
                label="✦ Sorpresa"
                onPress={() => {
                  const g = GAGS[Math.floor(Math.random() * GAGS.length)] ?? 'gag-coffee'
                  void setActivity($, g)
                }}
              />
              <Button key="sleep" label="☾ Dormir" onPress={() => void setActivity($, 'asleep-fluid')} />
            </Box>
            <Text dimColor>Comandos de Claude</Text>
            <Box flexDirection="row" flexWrap="wrap" columnGap={1} rowGap={1}>
              {CMDS.filter(x => cmdNames === null || cmdNames.has(x.c)).map(x => (
                <Button
                  key={`cmd-${x.c}`}
                  label={armed === x.c ? '¿Seguro? ✓' : x.l}
                  onPress={() => runCmd($, x.c)}
                />
              ))}
            </Box>
          </Box>
        )}

        <Box key="controls" flexDirection="row" flexWrap="wrap" columnGap={1} alignItems="center" marginTop={2}>
          <Select
            key="scene"
            label="Escena"
            options={SCENES}
            value={mode}
            onSelect={v => void update($, sceneMode, () => v)}
          />
          <Select
            key="theme"
            label="Tema"
            options={THEME_OPTIONS}
            value={th}
            onSelect={v => {
              void update($, theme, () => v)
              void $.ui.open({ id: PANE, title: 'Mascota', backgroundColor: THEMES[v]?.bg ?? PANE_BG })
            }}
          />
          <Button
            key="pause"
            label={isPaused ? '▶ Seguir' : '⏸ Pausa'}
            onPress={() => void update($, paused, p0 => !p0)}
          />
        </Box>
        </Box>
      </Box>
    )
  })
}


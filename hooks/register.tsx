import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { bandsFile, parseOrder, stackBands } from './bands'
import { alEmpezarTurno, alIniciar, alMensaje, alTerminarTurno, computadora, encender, hangCompanero, llegaCarta, seVe } from './companero/companero'
import { svgDe } from './companero/actuaciones'
import { wornNow } from './companero/closet'
import { openWardrobe } from './companero/window'
import { PALS } from './palettes'
import { conFondo, deClawd, fondo, piso } from './escena'
import { dibujarPanel, medidas } from './panel'
import type { Tema, Uso } from './panel'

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
// Si Clawd se ve sobre el cuadro de mensaje (lo maneja companero/).
const companero = atom({ plugin: 'mascota', key: 'companero' } as const, true)
// Con qué animaciones se dibuja la mascota: las del generador (el Clawd del chat) o los SVG de assets/.
const estilo = atom({ plugin: 'mascota', key: 'estilo' } as const, 'nuevo')
const paused = atom({ plugin: 'mascota', key: 'paused' } as const, false, { shape: 'm-2' })
const recent = atom({ plugin: 'mascota', key: 'recent' } as const, [] as string[], { shape: 'm-3' })
const collapsed = atom({ plugin: 'mascota', key: 'collapsed' } as const, {} as Record<string, boolean>, {
  shape: 'm-3',
})

// ---------- sprites (SVG animados de assets/, escena de fondo inyectada) ----------

const cache: Record<string, string> = {}

const SCENES = [
  { value: 'auto', label: 'Según la hora' },
  { value: 'synthwave', label: 'Synthwave' },
  { value: 'night', label: 'Noche' },
  { value: 'day', label: 'Día' },
  { value: 'none', label: 'Sin fondo' },
]

const sprite = async ($: EngineInterface, name: string): Promise<string> => {
  let svg = cache[name]
  if (svg === undefined) {
    try {
      svg = await $.fs.read(`${$.plugin.root}/assets/${name}.svg`)
    } catch {
      svg = await $.fs.read(`${$.plugin.root}/assets/idle-fluid.svg`)
    }
    cache[name] = svg
  }
  return svg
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
  'gag-fishing': 'Pescando un bug',
  'gag-duck': 'Explicándole el código al patito',
  'gag-paint': 'Pintando su autorretrato',
  'gag-arcade': 'Un fichín y sigo',
  'gag-magic': 'Nada por aquí, nada por allá',
  'gag-weights': 'Entrenando modelos pesados',
  'gag-balloon': 'Inflando el alcance',
  'gag-juggle': 'Malabares con las tareas',
  'gag-rain': 'Bajando cosas de la nube',
  'gag-cat': 'Mimos al gato',
  'gag-pizza': 'Pausa para la pizza',
  'gag-telescope': 'Buscando otra constelación',
  'gag-guitar': 'Tocando de oído',
  'gag-photo': 'Foto para el recuerdo',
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
  'gag-fishing',
  'gag-duck',
  'gag-paint',
  'gag-arcade',
  'gag-magic',
  'gag-weights',
  'gag-balloon',
  'gag-juggle',
  'gag-rain',
  'gag-cat',
  'gag-pizza',
  'gag-telescope',
  'gag-guitar',
  'gag-photo',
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

// ---------- datos de uso (los publica token-weather) y temas ----------

type Usage = Uso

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

// Los textos y el acento del panel salen de palettes.ts.
const pal = (name: string) => PALS[name] ?? PALS.neon!
type Theme = Tema
const mk = (
  name: string,
  t: Omit<Theme, 'name' | 'text' | 'sub' | 'muted' | 'accent' | 'danger' | 'warning' | 'success' | 'pro'>,
): Theme => ({
  name,
  ...t,
  text: pal(name).t1,
  sub: pal(name).t2,
  muted: pal(name).t3,
  accent: pal(name).accent,
  danger: pal(name).danger,
  warning: pal(name).warning,
  success: pal(name).success,
  pro: pal(name).pro,
})
const THEMES: Record<string, Theme> = {
  neon: mk('neon', { bg: '#0C1020', card: '#151B36', edge: '#2B355A', title: '#E3E8F6', num: '#F3C56B', bar1: '#4FE3FF', bar2: '#FF5FA2' }),
  violeta: mk('violeta', { bg: '#170B22', card: '#231334', edge: '#3E2658', title: '#E6CFEA', num: '#E9C98A', bar1: '#8FB8A8', bar2: '#C48FB0' }),
  bosque: mk('bosque', { bg: '#0C1613', card: '#14231E', edge: '#2B433A', title: '#CFE0C3', num: '#D9C27E', bar1: '#7FA58A', bar2: '#B9B07A' }),
  cálido: mk('cálido', { bg: '#1B1210', card: '#2A1C18', edge: '#4A3128', title: '#F0DDC0', num: '#E3B567', bar1: '#B98560', bar2: '#D9A25E' }),
}
const ESTILOS = [
  { value: 'nuevo', label: 'Igual al del chat' },
  { value: 'clasico', label: 'Clásico' },
]
const THEME_OPTIONS = [
  { value: 'neon', label: 'Neón (ciudad bajo la lluvia)' },
  { value: 'violeta', label: 'Violeta' },
  { value: 'bosque', label: 'Bosque' },
  { value: 'cálido', label: 'Cálido' },
]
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

// La misma animación como SVG, para la banda y para donde no se puede dibujar en vivo. Se guarda: armarla cuesta.
const armados = new Map<string, string>()
const svgNuevo = async ($: EngineInterface, name: string, cuadros: number): Promise<string> => {
  const look = (await wornNow($)).him
  const computer = await computadora($)
  const tema = await read($, theme)
  const id = JSON.stringify([name, cuadros, tema, computer, look])
  let svg = armados.get(id)
  if (svg === undefined) {
    svg = svgDe(name, tema, { computer, look }, cuadros)
    if (armados.size >= 40) armados.clear()
    armados.set(id, svg)
  }
  return svg
}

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
  { c: 'compact', l: 'Compactar' },
  { c: 'clear', l: 'Limpiar' },
  { c: 'context', l: 'Contexto' },
  { c: 'cost', l: 'Costo' },
  { c: 'model', l: 'Modelo' },
  { c: 'resume', l: 'Retomar' },
  { c: 'status', l: 'Estado' },
  { c: 'memory', l: 'Memoria' },
  { c: 'mcp', l: 'MCP' },
  { c: 'help', l: 'Ayuda' },
]
let armed = '' // comando destructivo esperando segunda pulsación

const runCmd = ($: EngineInterface, c: string) => {
  if ((c === 'clear' || c === 'compact') && armed !== c) {
    armed = c
    $.ui.toast(`Tocá "¿Seguro?" para ${c === 'clear' ? 'limpiar la conversación' : 'compactar el contexto'}`)
    $.ui.invalidate('ui.render')
    $.clock.after(5000, () => {
      armed = ''
      $.ui.invalidate('ui.render')
    })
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
  hangCompanero(on)

  on('session.start', async ($, e, next) => {
    await alIniciar($)
    await $.command.register({ name: 'mascota', description: 'Abre el panel de la mascota' })
    await $.command.register({ name: 'ropero', description: 'Abre el ropero de Clawd' })
    void $.ui.open({ id: PANE, title: 'Mascota', backgroundColor: PANE_BG })
    const guardado = await $.store.get('estilo').catch(() => undefined)
    if (guardado === 'clasico') await update($, estilo, () => 'clasico')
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

  on('command.run', { command: 'ropero' }, async $ => {
    await openWardrobe($)
    return { text: 'Ropero abierto.' }
  })

  on('prompt.submit', async ($, e, next) => {
    const hasLetter = await alMensaje($, e)
    await update($, busy, () => true)
    await update($, prompts, n => n + 1)
    void markDay($)
    await update($, recent, l => [...l, 't'].slice(-40))
    await requestActivity($, 'thinking-fluid', undefined, true)
    const done = await next(e)
    if (hasLetter && done.drop === undefined) llegaCarta($)
    return done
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

  on('turn.start', async ($, e, next) => {
    await alEmpezarTurno($, e)
    if (!e.agentId) replay.pending = []
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    await alTerminarTurno($, e)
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
    // En Desktop, con el compañero a la vista sobre el cuadro de mensaje, no se repite acá.
    const isDoubled = e.surface === 'desktop' && (await seVe($))
    const isNuevo = (await read($, estilo)) !== 'clasico'
    const svg = isDoubled ? '' : isNuevo ? await svgNuevo($, a, 14) : await bandSprite($, a)
    const cols = e.props.bodyColumns || 100
    const isNarrow = cols < 80
    const nEdits = replay.steps.length
    // En Desktop/móvil cada banda va en tarjeta (cardBands le pone el padding); en la terminal, como antes.
    const isCard = e.surface === 'desktop' || e.surface === 'mobile'
    const th = THEMES[await read($, theme)] ?? THEMES.neon!
    const padX = isCard ? 0 : 1
    const top = (
      <Box key="mascota-top" flexDirection="row" paddingX={padX} alignItems="center">
        {!isDoubled && (
          <Svg key="mascota-sprite" source={svg} alt={text} width={isNuevo ? (isNarrow ? 64 : 88) : isNarrow ? 36 : 48} height={isNuevo ? (isNarrow ? 32 : 44) : isNarrow ? 33 : 44} />
        )}
        <Box flexDirection="column" paddingLeft={isDoubled ? 0 : 1}>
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

  // Panel lateral: acá se juntan los datos; el dibujo está en panel.tsx.
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const a = await read($, activity)
    const mode = await read($, sceneMode)
    const hasCompanero = await read($, companero)
    const tc = await read($, toolCounts)
    const th = await read($, theme)
    let cmdNames: Set<string> | null = null
    try {
      const list = await $.command.list()
      if (list.length > 0) cmdNames = new Set(list.map(x => x.name.replace(/^\//, '')))
    } catch {
      // sin lista: se muestran todos
    }
    const proj = await readBranch($)
    const cols = e.props.bodyColumns || 40
    const esWidget = (e.props.placement as string) === 'widget'
    const { filas, escala } = medidas(cols, esWidget)
    const isNuevo = (await read($, estilo)) !== 'clasico'
    // En Desktop el Clawd del panel se mueve en vivo, delante del fondo; en el resto va adentro de la imagen.
    const isVivo = isNuevo && e.surface === 'desktop'
    const hr = await read($, hour)
    const dibujo = isVivo ? '' : isNuevo ? deClawd(await svgNuevo($, a, 28)) : await sprite($, a)

    return dibujarPanel(
      $.ui.resolve(e),
      {
        columnas: cols,
        esWidget,
        esDesktop: e.surface === 'desktop',
        tema: THEMES[th] ?? THEMES.neon!,
        heroe: conFondo(dibujo, fondo(mode, hr, th), filas * 16),
        filas,
        clawd: isVivo
          ? { id: a, computer: await computadora($), look: (await wornNow($)).him, tema: th, escala, piso: piso(mode, hr, th) ?? null }
          : null,
        estado: await read($, label),
        punto: a === 'asleep-fluid' ? 'quieto' : a === 'done-fluid' ? 'listo' : a === 'error-fluid' ? 'error' : 'activo',
        proyecto: proj.dir,
        rama: proj.branch,
        mensajes: await read($, prompts),
        acciones: await read($, actions),
        tiempo: fmtTime(await read($, activeSeconds)),
        racha: await readStreak($),
        uso: await readUsage($),
        archivos: await read($, files),
        cambios: fileDiff,
        recientes: await read($, recent),
        herramientas: Object.entries(tc)
          .sort((x, y) => y[1] - x[1])
          .slice(0, 5),
        plegadas: await read($, collapsed),
        ediciones: replay.steps.length,
        comandos: CMDS.filter(x => cmdNames === null || cmdNames.has(x.c)),
        armado: armed,
        hayCompanero: hasCompanero,
        enPausa: await read($, paused),
        escenas: SCENES,
        escena: mode,
        temas: THEME_OPTIONS,
        estilos: ESTILOS,
        estilo: isNuevo ? 'nuevo' : 'clasico',
      },
      {
        plegar: id => void update($, collapsed, c => ({ ...c, [id]: !c[id] })),
        repasar: () => void openReplay($),
        archivos: openOther($, 'filetree', `Archivos: ${proj.dir || 'proyecto'}`),
        agentes: openOther($, 'savvy-agents', 'Agentes'),
        sorpresa: () => void setActivity($, GAGS[Math.floor(Math.random() * GAGS.length)] ?? 'gag-coffee'),
        dormir: () => void setActivity($, 'asleep-fluid'),
        ropero: () => void openWardrobe($),
        companero: () => void encender($, !hasCompanero),
        comando: c => runCmd($, c),
        escena: v => void update($, sceneMode, () => v),
        tema: v => {
          void update($, theme, () => v)
          void $.ui.open({ id: PANE, title: 'Mascota', backgroundColor: THEMES[v]?.bg ?? PANE_BG })
        },
        estilo: v => {
          void update($, estilo, () => v)
          void $.store.set('estilo', v).catch(() => undefined)
        },
        pausa: () => void update($, paused, p0 => !p0),
      },
    )
  })
}

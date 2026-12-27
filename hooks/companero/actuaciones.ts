import type { Look } from '../../types'
import { IDLES } from './idles'
import type { Pastime } from './idles'
import { HEIGHT, LEFT, paint } from './pixels'
import type { Part } from './pixels'
import { GAGS, TRABAJOS } from './repertorio'
import { frame } from './scenes'
import type { Scene } from './scenes'
import { tenir } from './tintes'
import { dress, sew } from './wardrobe'

/**
 * El generador: de un nombre de actividad del panel a los cuadros de su animación, con el Clawd del chat. `cuadro` da uno
 * solo, para dibujarlo en vivo; `svgDe` junta un bucle entero en un SVG animado, para donde no se puede.
 */

/** `escena` es una de las que ya hace en el chat, y dura lo que tarda en volver a empezar; `gesto`, una del repertorio. */
type Actuacion = { gesto: Pastime } | { escena: Scene; lasts: number }

const delChat = (name: string): Actuacion => ({ gesto: IDLES.find(idle => idle.name === name) ?? TRABAJOS.respirar })
const ACTUACIONES: Readonly<Record<string, Actuacion>> = {
  'asleep-fluid': { escena: 'sleep', lasts: 60 },
  'idle-fluid': delChat('Stretches'),
  'idle-breathe': { gesto: TRABAJOS.respirar },
  'idle-look-around': delChat('Looks around'),
  'walking-fluid': { gesto: TRABAJOS.caminar },
  'greeting-fluid': { gesto: TRABAJOS.saludar },
  'thinking-fluid': { escena: 'ponder', lasts: 60 },
  'typing-fluid': { escena: 'code', lasts: 120 },
  'writing-fluid': { gesto: TRABAJOS.crear },
  'reading-fluid': { escena: 'read', lasts: 120 },
  'running-commands-fluid': { escena: 'command', lasts: 120 },
  'searching-code-fluid': { gesto: TRABAJOS.buscar },
  'searching-web-fluid': { escena: 'web', lasts: 120 },
  'testing-fluid': { gesto: TRABAJOS.probar },
  'committing-fluid': { gesto: TRABAJOS.guardar },
  'directing-helpers-fluid': { gesto: TRABAJOS.dirigir },
  'done-fluid': { escena: 'done', lasts: 40 },
  'error-fluid': { gesto: TRABAJOS.fallar },
  'waiting-for-you-fluid': { gesto: TRABAJOS.esperar },
  'compacting-fluid': { escena: 'compact', lasts: 90 },
  'context-nearly-full-fluid': { gesto: TRABAJOS.apilar },
  'plan-progress-fluid': { gesto: TRABAJOS.planear },
  'server-running-fluid': { gesto: TRABAJOS.servir },
  'using-tool-fluid': { gesto: TRABAJOS.ajustar },
  ...Object.fromEntries(Object.entries(GAGS).map(([id, gesto]) => [id, { gesto }])),
}
export const NOMBRES: readonly string[] = Object.keys(ACTUACIONES)
const de = (id: string): Actuacion => ACTUACIONES[id] ?? { gesto: TRABAJOS.respirar }
export const duraDe = (id: string): number => {
  const una = de(id)
  return 'gesto' in una ? una.gesto.lasts : una.lasts
}
/** Sentado a la computadora ocupa todo el ancho; parado, la mitad izquierda. Esto es lo que va al centro del panel. */
export const centroDe = (id: string): number => {
  const una = de(id)
  if ('escena' in una) return ['code', 'read', 'command', 'web', 'compact'].includes(una.escena) ? 52 : 40
  return /^(idle|greeting|walking|waiting)|prompt|context$|nap|weights|juggle|rain/.test(id) ? 38 : 52
}

export type Con = {
  /** En cuál de las cinco computadoras trabaja: la misma que en el chat. */
  computer?: number
  look?: Look
  /** Cuánto sigue en eso: de 1 a 0 mientras guarda sus cosas. */
  into?: number
  /** Cuánto se metió bajo el piso, al cambiar de actividad. */
  baja?: number
  parpadea?: boolean
}
/** Un cuadro, `t` décimas de segundo después de empezar. */
export const cuadro = (id: string, t: number, { computer = 0, look, into = 1, baja = 0, parpadea = false }: Con = {}): Part[] => {
  const una = de(id)
  if ('escena' in una) {
    const cap = una.escena === 'sleep' ? 1 : 0
    return frame(una.escena, t, computer, undefined, undefined, baja, undefined, parpadea, { cap, ...(look !== undefined && { outfit: look }) })
  }
  Object.assign(paint, { parts: [], origin: LEFT, drop: baja, isBlinking: parpadea, window: undefined, into, lean: 0, shrug: 0, turned: 0 })
  dress(look)
  una.gesto.draw(t % una.gesto.lasts)
  sew()
  paint.into = 1

  return paint.parts
}

const trazo = ([x, y, w, h]: Part): string => `M${x} ${y}h${w}v${h}h${-w}z`
/** Rectángulos seguidos del mismo color, en un solo trazo. */
const pinta = (partes: readonly Part[], tema: string): string => {
  let g = ''
  for (let i = 0; i < partes.length; ) {
    const color = partes[i]![4]
    let d = ''
    for (; i < partes.length && partes[i]![4] === color; i++) d += trazo(partes[i]!)
    g += `<path fill="${tenir(tema, color)}" d="${d}"/>`
  }
  return g
}
/**
 * El bucle entero como SVG animado (SMIL, sin scripts ni CSS), en `ancho` por 48 píxeles suyos. Los cuadros iguales se
 * juntan, y no hay más de `cuadros`: con muchos, un SVG pasa el tamaño que la app acepta.
 */
export const svgDe = (id: string, tema: string, con: Con = {}, cuadros = 32): string => {
  const dura = duraDe(id)
  const paso = Math.max(1.5, dura / cuadros)
  const grupos: { desde: number; g: string }[] = []
  for (let t = 0; t < dura; t += paso) {
    const g = pinta(cuadro(id, t, { ...con, parpadea: t % 47 > 1 && t % 47 < 3 }), tema)
    if (grupos[grupos.length - 1]?.g !== g) grupos.push({ desde: t / dura, g })
  }
  const dibujos = grupos.map(({ desde, g }, i) => {
    if (grupos.length === 1) return g
    const hasta = grupos[i + 1]?.desde ?? 1
    const claves = [...(desde > 0 ? [[0, 0]] : []), [desde, 1], ...(hasta < 1 ? [[hasta, 0]] : [])] as [number, number][]
    return `<g opacity="${i === 0 ? 1 : 0}"><animate attributeName="opacity" calcMode="discrete" values="${claves.map(c => c[1]).join(';')}" keyTimes="${claves.map(c => +c[0].toFixed(4)).join(';')}" dur="${dura / 10}s" repeatCount="indefinite"/>${g}</g>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 ${HEIGHT}" width="192" height="${HEIGHT * 2}" shape-rendering="crispEdges">${dibujos.join('')}</svg>`
}

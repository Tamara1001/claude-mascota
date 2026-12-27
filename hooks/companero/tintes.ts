import { PALS } from '../palettes'

/**
 * El arte del compañero está dibujado con los colores de busy-clawd. Acá se traducen, justo antes de mostrarse, a la
 * paleta que el panel de la mascota tenga elegida. El coral del personaje (y su mano) no cambia nunca.
 */

/** Fondo de las páginas que lee y escribe: papel de noche, no una hoja blanca. Es un color propio para no teñir la ropa. */
export const PAGE = '#f4f1eb'

/** Mezcla `a` con `b`: 0 es todo `a`, 1 es todo `b`. */
const mix = (a: string, b: string, by: number): string =>
  '#' +
  [1, 3, 5]
    .map(i => {
      const from = parseInt(a.slice(i, i + 2), 16)
      const to = parseInt(b.slice(i, i + 2), 16)
      return Math.round(from + (to - from) * by).toString(16).padStart(2, '0')
    })
    .join('')

/** El celeste de cada tema, que la paleta del panel no trae. */
const CIAN: Readonly<Record<string, string>> = { neon: '#4fe3ff', violeta: '#8fb8e8', bosque: '#7fb8c4', cálido: '#8fb4c9' }

type Tinte = Readonly<Record<string, string>>
const tinteDe = (name: string): Tinte => {
  const p = PALS[name] ?? PALS.neon!
  const cian = CIAN[name] ?? CIAN.neon!

  return {
    // Tinta, papel y metal
    '#1f1e1d': mix(p.s0, '#000000', 0.15),
    '#0c0c0c': p.s0,
    [PAGE]: mix(p.s2, p.t3, 0.12),
    '#f4f1ea': p.t1,
    '#c9d6ce': p.t2,
    '#9aa8a0': p.t3,
    '#8b9691': p.t3,
    '#7f958a': mix(p.t3, p.s2, 0.25),
    '#a9beb3': mix(p.t2, p.t3, 0.4),
    '#a3b8ad': mix(p.t2, p.t3, 0.5),
    '#5d766a': mix(p.t3, p.s2, 0.45),
    '#50685c': mix(p.t3, p.s2, 0.55),
    '#3a4742': mix(p.s2, p.t3, 0.25),
    '#33443c': mix(p.s2, p.t3, 0.15),
    '#26343c': p.s2,
    '#4d5162': mix(p.s2, p.t3, 0.4),
    '#6d7286': mix(p.s2, p.t3, 0.65),
    '#3f4c6b': mix(p.s2, p.t3, 0.35),
    '#26344f': mix(p.s2, p.t3, 0.15),
    '#56658a': mix(p.s2, p.t3, 0.6),
    // Verdes
    '#2f8560': mix(p.success, p.s0, 0.35),
    '#8fd0b1': p.success,
    '#5fd38a': p.success,
    '#62b96c': mix(p.success, p.s0, 0.18),
    '#1f4a3a': mix(p.success, p.s0, 0.7),
    // Celestes
    '#6aabf1': cian,
    '#45b4e0': mix(cian, p.s0, 0.12),
    '#3f70b8': mix(cian, p.s0, 0.45),
    '#2f9c9c': mix(cian, p.success, 0.5),
    // Dorados
    '#f2bd4b': p.warning,
    '#d9982b': mix(p.warning, p.s0, 0.25),
    // Rojos y rosas
    '#c8323c': p.danger,
    '#e8505a': mix(p.danger, p.t1, 0.15),
    '#e0676f': mix(p.danger, p.t1, 0.15),
    '#9c2430': mix(p.danger, p.s0, 0.35),
    '#7a1a26': mix(p.danger, p.s0, 0.5),
    '#5a2a2e': mix(p.danger, p.s0, 0.7),
    '#ee8fb4': p.accent,
    '#c9527f': mix(p.accent, p.s0, 0.25),
    // Violetas
    '#a89af0': p.pro,
    '#8763c4': mix(p.pro, p.s0, 0.2),
    '#6a48a3': mix(p.pro, p.s0, 0.4),
  }
}

const TINTES = new Map<string, Tinte>()
const tinte = (tema: string): Tinte => {
  const listo = TINTES.get(tema) ?? tinteDe(tema)
  TINTES.set(tema, listo)

  return listo
}
/** El color que le toca a uno del arte en un tema. Los que no están en la tabla (coral, maderas, naranjas) quedan igual. */
export const tenir = (tema: string, color: string): string => tinte(tema)[color] ?? color
/** Lo mismo para todos los `fill` de un SVG ya armado. */
export const tenirSvg = (tema: string, svg: string): string =>
  svg.replace(/fill="(#[0-9a-f]{6})"/g, (_, color: string) => `fill="${tenir(tema, color)}"`)

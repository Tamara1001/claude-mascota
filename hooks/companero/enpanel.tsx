import type { ClientModule } from 'claude-code'

import type { Look } from '../../types'
import { centroDe, cuadro, duraDe } from './actuaciones'
import { ease, PER_COLUMN, PER_ROW } from './pixels'
import type { Part } from './pixels'
import { tenir } from './tintes'


/** El Clawd del panel: el mismo del chat, en vivo, más grande y con lo que tenga puesto. */

type Props = { id: string; computer: number; look: Look; tema: string; escala: number; piso: { base: string; borde: string } | null }
type Dibujado = { parts: Part[]; centro: number }

/** Cuántas filas de vereda se ven debajo de él. */
const PISO = 1.5
const CADA_MS = 66
const POR_CUADRO = CADA_MS / 100
/** Cuánto tarda en guardar lo que tiene, y en bajar o subir, en décimas. */
const GUARDA = 5
const BAJA = 6

type Vida = { id: string; quiere: string; t: number; sale: number; sube: number; centro: number; computer: number; look: Look; parpadeo: number }
const vidas = new WeakMap<object, Vida>()

const avanza = (v: Vida): void => {
  v.t += POR_CUADRO
  v.parpadeo = v.parpadeo <= 0 ? 25 + Math.random() * 35 : v.parpadeo - POR_CUADRO
  v.sube = Math.min(BAJA, v.sube + POR_CUADRO)
  if (v.quiere !== v.id) {
    v.sale += POR_CUADRO
    if (v.sale >= GUARDA + BAJA) Object.assign(v, { id: v.quiere, t: 0, sale: 0, sube: 0, centro: centroDe(v.quiere) })
  } else v.sale = 0
}
const dibuja = (v: Vida, isStill: boolean): Dibujado => {
  if (isStill) return { parts: cuadro(v.quiere, Math.min(18, duraDe(v.quiere) / 2), { computer: v.computer, look: v.look }), centro: centroDe(v.quiere) }
  const baja = Math.round(60 * (ease(v.sale, GUARDA, GUARDA + BAJA) + 1 - ease(v.sube, 0, BAJA)))
  return { parts: cuadro(v.id, v.t, { computer: v.computer, look: v.look, into: 1 - ease(v.sale, 0, GUARDA), baja, parpadea: v.parpadeo < 1.5 }), centro: v.centro }
}

const EnPanel: ClientModule<Props, Dibujado> = ({ id, computer, look, tema, escala, piso }, surface) => {
  const { Box } = surface.elements
  let v = vidas.get(surface)
  if (v === undefined) {
    const nueva: Vida = { id, quiere: id, t: 0, sale: 0, sube: BAJA, centro: centroDe(id), computer, look, parpadeo: 30 }
    v = nueva
    vidas.set(surface, nueva)
    let antes = ''
    surface.every(CADA_MS, () => {
      avanza(nueva)
      const ahora = dibuja(nueva, surface.isMotionReduced)
      const clave = JSON.stringify(ahora)
      if (clave === antes) return
      antes = clave
      surface.setState(ahora)
    })
  } else Object.assign(v, { quiere: id, look, computer })
  const { parts, centro } = surface.state ?? dibuja(v, surface.isMotionReduced)
  const [cx, cy] = [escala / PER_COLUMN, escala / PER_ROW]
  const left = surface.columns / 2 - centro * cx
  const suelo = surface.rows - PISO
  const arriba = suelo - 48 * cy

  return (
    <Box width="100%" height="100%" overflow="hidden">
      {parts.map(([x, y, ancho, alto, color]) => (
        <Box position="absolute" left={left + x * cx} top={arriba + y * cy} width={ancho * cx} height={alto * cy} backgroundColor={tenir(tema, color)} />
      ))}
      {piso !== null && <Box position="absolute" left={0} right={0} top={suelo} bottom={0} backgroundColor={piso.base} />}
      {piso !== null && <Box position="absolute" left={0} right={0} top={suelo} height={cy} backgroundColor={piso.borde} />}
    </Box>
  )
}

export default EnPanel

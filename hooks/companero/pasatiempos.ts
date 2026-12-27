import { IDLES as DE_FABRICA } from './idles'
import type { Pastime } from './idles'
import { GAGS } from './repertorio'

/** Todo lo que hace para pasar el rato sobre el cuadro de mensaje: lo que traía busy-clawd y los chistes de la mascota. */
export const IDLES: readonly Pastime[] = [...DE_FABRICA, ...Object.values(GAGS)]

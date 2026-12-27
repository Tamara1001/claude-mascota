import { during, him, isIn, mug, thing } from './idles'
import type { Pastime } from './idles'
import { BLUE, body, CLAY, dressed, ease, edge, eyes, GOLD, GRAY, GREEN, HAND, hand, HEIGHT, INK, LEFT, legs, LINE, MINT, paint, PALE, PAPER, pick, r, RED, stub, times, WIDTH, within } from './pixels'
import { PAGE } from './tintes'

/**
 * Las actuaciones propias de la mascota. Cada una se escribe una sola vez, con el cuerpo y los colores del Clawd del chat,
 * y sirve en los dos lados: el panel las usa según lo que hace Claude, y los chistes también salen en el chat.
 *
 * Para agregar una: un nombre, cuántas décimas de segundo dura, y qué se ve en el momento `t`. Tiene que empezar y terminar
 * con él parado, sin nada al lado, para que el bucle no salte. El piso está en y = 48, él va de x = 8 a 40, y lo que
 * tenga al lado entra entre x = 42 y 84. Con `thing` las cosas se guardan bajo el piso si lo interrumpen.
 */

const VIOLETA = '#a89af0'
const ROSA = '#ee8fb4'
const NOCHE = '#26343c'
const COLORES = [GOLD, ROSA, BLUE, GREEN, VIOLETA] as const

type Punto = readonly [number, number]
type Renglones = readonly string[]
type Tintas = Readonly<Record<string, string>>

const onda = (t: number, periodo: number): number => Math.sin((t / periodo) * Math.PI * 2)
/** Algo que sube desde el piso al empezar y baja al terminar. */
const sube = (t: number, dura: number, draw: () => void, alto = 50): void => {
  const { drop } = paint
  paint.drop += Math.round(alto * (1 - during(t, 0, dura, 7)))
  thing(draw, alto)
  paint.drop = drop
}
/** Un dibujito escrito en renglones, un píxel suyo por letra. */
const dibujo = (x: number, y: number, renglones: readonly string[], tintas: Readonly<Record<string, string>>): void =>
  renglones.forEach((renglon, j) => {
    for (const tramo of renglon.matchAll(/([^.])\1*/g)) r(x + tramo.index, y + j, tramo[0].length, 1, tintas[tramo[1] ?? ''] ?? INK)
  })
const globo = (x: number, y: number, w: number, h: number): void => {
  edge(x + 1, y, w - 2, h)
  edge(x, y + 1, w, h - 2)
  r(x + 1, y, w - 2, h, PAPER)
  r(x, y + 1, w, h - 2, PAPER)
  r(x + 2, y + h, 3, 1, PAPER)
  r(x + 1, y + h + 1, 2, 1, PAPER)
}
const TILDE = ['.....#', '#...#.', '.#.#..', '..#...'] as const
const PREGUNTA = ['.###.', '#...#', '...#.', '..#..', '.....', '..#..'] as const
const gotas = (t: number): void => {
  if (t % 14 < 9) r(38, 26 + (t % 14) * 0.5, 1, 2, BLUE)
}
/** Su altura de más con lo que tenga puesto en la cabeza. */
const gorro = (): number => dressed.hat?.tall ?? 0
/** Un Clawd de la mitad de tamaño, con casco. */
const chico = (x: number, alza: number, casco: string): void => {
  ;[1, 3, 8, 10].forEach(q => r(x + q, 45 - alza, 1, 3, CLAY))
  r(x - 2, 41 - alza, 16, 2, CLAY)
  r(x, 37 - alza, 12, 9, CLAY)
  r(x + 2, 39 - alza, 1, 2, INK)
  r(x + 9, 39 - alza, 1, 2, INK)
  r(x + 1, 34 - alza, 10, 3, casco)
  r(x - 1, 36 - alza, 14, 1, casco)
}

// ---- Trabajos: lo que hace en el panel mientras Claude usa cada herramienta ----

export const TRABAJOS = {
  respirar: { name: 'Respira hondo', lasts: 40, draw: t => him({ squash: 1.6 * Math.max(0, onda(t, 40)), left: onda(t, 40) > 0.6 ? -1 : 0, right: onda(t, 40) > 0.6 ? -1 : 0 }) },
  caminar: {
    name: 'Da una vuelta',
    lasts: 112,
    draw: t => {
      const dx = -12 * ease(t, 2, 26) + 40 * ease(t, 32, 80) - 28 * ease(t, 86, 110)
      const anda = isIn(t, 3, 25) || isIn(t, 33, 79) || isIn(t, 87, 109)
      const pie = (lado: number): number => (anda && Math.floor(t / 2) % 2 === lado ? 2 : 0)
      him({ dx, ex: isIn(t, 1, 27) || isIn(t, 84, 111) ? -3 : isIn(t, 30, 81) ? 3 : 0, feet: [pie(0), pie(1), pie(0), pie(1)], squash: anda && Math.floor(t / 2) % 2 === 0 ? 1 : 0 })
    },
  },
  saludar: {
    name: 'Saluda',
    lasts: 64,
    draw: t => {
      const alto = during(t, 2, 60)
      him({ look: isIn(t, 6, 56) ? 'happy' : 'open', right: 8 * alto + (isIn(t, 7, 54) ? 2 * onda(t, 6) : 0), lean: isIn(t, 7, 54) ? onda(t, 12) : 0 })
      if (!isIn(t, 8, 56) || paint.into < 1) return
      globo(44, 13, 23, 11)
      dibujo(48, 16, ['#.#.###.#...###', '#.#.#.#.#...#.#', '###.#.#.#...###', '#.#.#.#.#...#.#', '#.#.###.###.#.#'], { '#': INK })
    },
  },
  crear: {
    name: 'Escribe un archivo nuevo',
    lasts: 104,
    draw: t => {
      const escribe = isIn(t, 10, 78)
      const p = Math.max(0, Math.min(67.9, t - 10))
      const renglon = Math.floor(p / 11.4)
      const avance = (p % 11.4) / 11.4
      const largos = [14, 20, 17, 21, 12, 18] as const
      him({ ex: isIn(t, 4, 100) ? 3 : 0, ey: escribe ? Math.min(2, renglon - 2) : 0, look: isIn(t, 80, 96) ? 'happy' : 'open', right: escribe ? 3 - renglon * 0.6 : 0 })
      sube(t, 104, () => {
        edge(48, 9, 28, 36)
        r(48, 9, 28, 36, PAGE)
        r(71, 9, 5, 5, LINE)
        times(6, i => {
          const w = i < renglon ? pick(largos, i) : i === renglon && t > 10 ? pick(largos, i) * avance : 0
          r(51 + (i % 3 === 1 ? 2 : 0), 17 + i * 4, w, 2, i === 0 ? CLAY : i % 3 === 1 ? GREEN : LINE)
        })
        if (!escribe) return
        const x = 51 + pick(largos, renglon) * avance
        const y = 16 + renglon * 4
        r(x, y, 1, 2, INK)
        times(4, i => r(x + 1 + i, y - 2 - i, 2, 2, GOLD))
        r(x + 5, y - 7, 2, 2, ROSA)
      })
    },
  },
  buscar: {
    name: 'Busca con la lupa',
    lasts: 96,
    draw: t => {
      const fila = Math.min(4, Math.floor(Math.max(0, t - 8) / 13))
      const cruza = ((Math.max(0, t - 8) % 13) / 13) * 22
      const hallado = isIn(t, 60, 88)
      const x = hallado ? 60 : 47 + (fila % 2 === 0 ? cruza : 22 - cruza)
      const y = hallado ? 26 : 9 + fila * 5
      him({ ex: isIn(t, 4, 92) ? 3 : 0, ey: isIn(t, 8, 88) ? Math.round(fila - 2) * 0.7 : 0, right: isIn(t, 5, 90) ? 5 - fila : 0, look: isIn(t, 66, 86) ? 'happy' : 'open' })
      sube(t, 96, () => {
        r(43, 6, 40, 33, GRAY)
        r(45, 8, 36, 29, NOCHE)
        r(58, 39, 10, 6, GRAY)
        r(52, 45, 22, 3, PALE)
        times(6, i => {
          if (i === 4 && hallado) r(46, 28, 34, 5, GREEN)
          r(47 + pick([0, 3, 3, 6, 3, 0], i), 10 + i * 4.8, pick([14, 20, 11, 17, 23, 8], i), 2, i === 4 && hallado ? PAPER : pick([VIOLETA, BLUE, PALE, GOLD, BLUE, MINT], i))
        })
        if (!isIn(t, 7, 90)) return
        r(x + 2, y, 6, 1, GOLD)
        r(x + 2, y + 9, 6, 1, GOLD)
        r(x, y + 2, 1, 6, GOLD)
        r(x + 9, y + 2, 1, 6, GOLD)
        r(x + 1, y + 1, 1, 1, GOLD)
        r(x + 8, y + 1, 1, 1, GOLD)
        r(x + 1, y + 8, 1, 1, GOLD)
        r(x + 8, y + 8, 1, 1, GOLD)
        r(x + 3, y + 2, 2, 1, PAPER)
        r(x - 1, y + 9, 2, 2, HAND)
        r(x - 3, y + 11, 2, 2, HAND)
      })
    },
  },
  probar: {
    name: 'Prueba que todo ande',
    lasts: 100,
    draw: t => {
      const hechas = Math.max(0, Math.min(4, Math.floor((t - 6) / 14)))
      const golpe = isIn(t, 14, 66) && (t - 6) % 14 < 4
      him({ ex: isIn(t, 4, 94) ? 3 : 0, look: isIn(t, 66, 90) ? 'happy' : 'open', right: golpe ? 5 : isIn(t, 66, 90) ? 8 : 2 * during(t, 4, 94), left: isIn(t, 66, 90) ? 8 : 0, squash: isIn(t, 66, 90) ? Math.max(0, onda(t, 8)) * 2 : 0 })
      sube(t, 100, () => {
        r(46, 8, 32, 38, HAND)
        edge(48, 11, 28, 33)
        r(48, 11, 28, 33, PAGE)
        r(56, 6, 12, 5, GRAY)
        times(4, i => {
          const y = 15 + i * 7
          r(51, y, 5, 5, i < hechas ? GREEN : LINE)
          if (i >= hechas) r(52, y + 1, 3, 3, PAGE)
          else dibujo(51, y - 1, TILDE, { '#': PAPER })
          r(59, y + 1, pick([13, 10, 14, 8], i), 2, i < hechas ? GREEN : LINE)
        })
      })
    },
  },
  guardar: {
    name: 'Empaqueta los cambios',
    lasts: 104,
    draw: t => {
      const sale = 44 * ease(t, 68, 88)
      const cierra = ease(t, 38, 43)
      const sello = isIn(t, 50, 56)
      him({ ex: isIn(t, 3, 96) ? 3 : 0, ey: isIn(t, 8, 36) ? (Math.floor(t / 5) % 2 === 0 ? -1 : 1) : 0, right: 9 * during(t, 44, 56, 5) - (sello ? 7 : 0), look: isIn(t, 60, 92) ? 'happy' : 'open' })
      sube(t, 104, () => {
        ;[6, 16, 26].forEach((de, i) => {
          const y = -8 + 44 * ease(t, de, de + 9)
          if (t > de && t < 42) within(40, 0, 84, 36, () => r(50 + i * 7, y, 6, 6, pick([VIOLETA, GREEN, BLUE], i)))
        })
        within(40, 0, 84, 48, () => {
          r(47 + sale, 32, 26, 16, GOLD)
          r(47 + sale, 32, 26, 2, HAND)
          // Las solapas, abiertas y después cerradas.
          if (cierra < 1) {
            r(42 + sale, 30, 5, 3, GOLD)
            r(73 + sale, 30, 5, 3, GOLD)
          } else {
            r(47 + sale, 30, 26, 3, GOLD)
            r(57 + sale, 30, 6, 8, PALE)
          }
          if (t < 53) return
          r(55 + sale, 39, 10, 7, GREEN)
          dibujo(57 + sale, 40, TILDE, { '#': PAPER })
        })
        if (isIn(t, 44, 60)) {
          const y = sello ? 32 : 22
          r(56, y, 8, 3, GRAY)
          r(58, y - 5, 4, 5, RED)
        }
      })
    },
  },
  dirigir: {
    name: 'Coordina a los ayudantes',
    lasts: 80,
    draw: t => {
      const compas = Math.floor(t / 5) % 2
      const dirige = isIn(t, 6, 74)
      him({ ex: isIn(t, 3, 77) ? 3 : 0, left: dirige ? (compas === 0 ? 7 : 1) : 0, right: dirige ? (compas === 1 ? 8 : 2) : 0, look: isIn(t, 60, 74) ? 'happy' : 'open' })
      if (dirige && paint.into === 1) times(5, i => r(40 + i, 35 - (compas === 1 ? 8 : 2) - i, 1, 1, PALE))
      sube(t, 80, () => {
        chico(48, dirige && compas === 0 ? 3 * Math.sin(((t % 5) / 5) * Math.PI) : 0, GOLD)
        chico(67, dirige && compas === 1 ? 3 * Math.sin(((t % 5) / 5) * Math.PI) : 0, BLUE)
      })
    },
  },
  fallar: {
    name: 'Algo falló',
    lasts: 72,
    draw: t => {
      const niega = isIn(t, 16, 44)
      him({ look: isIn(t, 14, 48) ? 'shut' : 'open', lean: niega ? onda(t, 7) * 1.6 : 0, ex: isIn(t, 4, 14) || isIn(t, 50, 66) ? 3 : 0, left: isIn(t, 50, 64) ? 4 : 0, right: isIn(t, 50, 64) ? 4 : 0, squash: isIn(t, 14, 48) ? 1 : 0 })
      if (isIn(t, 10, 62) && paint.into === 1) gotas(t)
      sube(t, 72, () => {
        times(12, i => r(61 - i, 14 + i * 2, 2 + i * 2, 2, RED))
        times(8, i => r(61 - i * 0.9, 19 + i * 2, 2 + i * 1.8, 2, t % 12 < 6 ? RED : '#5a2a2e'))
        r(60, 22, 4, 8, PAPER)
        r(60, 32, 4, 3, PAPER)
        r(60, 38, 4, 10, GRAY)
      })
    },
  },
  esperar: {
    name: 'Espera una respuesta',
    lasts: 80,
    draw: t => {
      him({ feet: [0, 0, 0, isIn(t, 8, 72) && Math.floor(t / 3) % 4 === 1 ? 2 : 0], ex: isIn(t, 20, 34) ? -2 : isIn(t, 44, 58) ? 2 : 0, look: isIn(t, 38, 40) ? 'shut' : 'open' })
      if (!isIn(t, 5, 75) || paint.into < 1) return
      const y = 10 + Math.round(onda(t, 20))
      globo(44, y, 15, 14)
      dibujo(49, y + 4, PREGUNTA, { '#': CLAY })
    },
  },
  apilar: {
    name: 'Memoria casi llena',
    lasts: 108,
    draw: t => {
      const cuantas = Math.min(9, 2 + Math.floor(Math.max(0, t - 6) / 7))
      const tiembla = isIn(t, 40, 80) ? onda(t, 6) * 0.35 : 0
      const aplasta = ease(t, 82, 88)
      him({ ex: isIn(t, 3, 104) ? 3 : 0, ey: isIn(t, 30, 80) ? -2 : 0, right: isIn(t, 5, 80) ? 4 : t > 80 ? 8 * during(t, 76, 90, 5) : 0, lean: tiembla * 3, look: isIn(t, 90, 102) ? 'happy' : 'open' })
      if (isIn(t, 40, 82) && paint.into === 1) gotas(t)
      sube(t, 108, () => {
        const alto = 4 - aplasta * 3
        times(cuantas, i => {
          const y = 48 - (i + 1) * alto
          const x = 48 + pick([0, 2, -1, 1, 3], i) * (1 - aplasta) + tiembla * i
          edge(x, y, 24, alto - 1)
          r(x, y, 24, Math.max(1, alto - 1), i > 6 ? RED : i > 4 ? GOLD : PAGE)
          if (aplasta < 0.5) r(x + 3, y + 1, pick([14, 9, 17], i), 1, i > 4 ? PAPER : LINE)
        })
      })
    },
  },
  planear: {
    name: 'Sigue el plan',
    lasts: 100,
    draw: t => {
      const paso = Math.max(0, Math.min(3, (t - 10) / 20))
      const puntos: readonly [Punto, ...Punto[]] = [[49, 32], [58, 20], [68, 28], [76, 15]]
      him({ ex: isIn(t, 3, 96) ? 3 : 0, ey: isIn(t, 10, 80) ? -1 : 0, right: isIn(t, 8, 84) ? 5 + onda(t, 20) : 0, look: isIn(t, 74, 92) ? 'happy' : 'open' })
      sube(t, 100, () => {
        r(61, 40, 4, 8, HAND)
        r(43, 7, 41, 34, HAND)
        r(45, 9, 37, 30, NOCHE)
        puntos.slice(1).forEach(([x, y], i) => {
          const [de, alto] = pick(puntos, i)
          times(6, j => r(de + ((x - de) * j) / 6 + 1, alto + ((y - alto) * j) / 6 + 1, 1, 1, paso > i + j / 6 ? GREEN : GRAY))
        })
        puntos.forEach(([x, y], i) => r(x, y, 4, 4, paso >= i ? GREEN : GRAY))
        const i = Math.min(2, Math.floor(paso))
        const [[x, y], [x2, y2]] = [pick(puntos, i), pick(puntos, i + 1)]
        const [bx, by] = [x + (x2 - x) * (paso - i), y + (y2 - y) * (paso - i)]
        r(bx + 1, by - 6, 1, 7, PALE)
        r(bx + 2, by - 6, 5, 3, RED)
      })
    },
  },
  servir: {
    name: 'Cuida el servidor',
    lasts: 80,
    draw: t => {
      him({ ex: isIn(t, 4, 40) ? 3 : 0, lean: 2 * during(t, 4, 74), right: 4 * during(t, 4, 74), look: isIn(t, 44, 70) ? 'happy' : 'open' })
      sube(t, 80, () => {
        r(48, 8, 30, 40, GRAY)
        times(4, i => {
          const y = 11 + i * 9
          r(50, y, 26, 7, NOCHE)
          r(52, y + 2, 2, 2, (Math.floor(t / 3) + i) % 4 === 0 ? '#1f4a3a' : '#5fd38a')
          r(55, y + 2, 2, 2, (Math.floor(t / 2) * 3 + i * 5) % 7 < 3 ? GOLD : '#1f4a3a')
          times(5, j => r(61 + j * 3, y + 2, 1, 3, (Math.floor(t / 2) + i) % 5 === j ? BLUE : GRAY))
        })
      })
      // La señal que sale por arriba.
      if (isIn(t, 10, 70) && paint.into === 1) times(3, i => (t % 12 > i * 3 ? r(61 - i * 3, 5 - i * 2, 4 + i * 6, 1, MINT) : undefined))
    },
  },
  ajustar: {
    name: 'Usa una herramienta',
    lasts: 72,
    draw: t => {
      const gira = isIn(t, 8, 62)
      const tira = gira ? during(t % 12, 0, 12, 5) : 0
      him({ ex: isIn(t, 3, 68) ? 3 : 0, ey: 1, right: 1 + tira * 5, lean: gira ? 1 - tira * 2 : 0, look: gira && tira > 0.7 ? 'shut' : 'open' })
      sube(t, 72, () => {
        const vuelta = Math.floor(t / 6) % 2 === 1 && gira
        r(56, 22, 20, 20, LINE)
        if (vuelta) {
          ;[[55, 21], [73, 21], [55, 39], [73, 39]].forEach(([x = 0, y = 0]) => r(x, y, 4, 4, LINE))
        } else {
          r(63, 18, 6, 28, LINE)
          r(52, 29, 28, 6, LINE)
        }
        r(61, 27, 10, 10, NOCHE)
        r(64, 30, 4, 4, GOLD)
        // La llave, desde su mano hasta la tuerca.
        const y = 36 - tira * 5
        r(43, y, 18, 3, PALE)
        r(59, y - 2, 5, 2, PALE)
        r(59, y + 3, 5, 2, PALE)
        hand(41, y - 1)
        if (gira && tira > 0.8) times(3, i => r(56 + i * 9, 13 - (i % 2) * 3, 2, 2, GOLD))
      })
    },
  },
} satisfies Record<string, Pastime>

// ---- Chistes: en el panel y también en el chat, cuando no hay nada que hacer ----

const CHISTES = {
  'gag-coffee': {
    name: 'Pausa para el café',
    lasts: 130,
    draw: t => {
      const sirve = isIn(t, 12, 40)
      const lleva = ease(t, 44, 52) - ease(t, 92, 98)
      const sorbo = during(t, 54, 88, 6)
      const nervios = isIn(t, 96, 120)
      him({ ex: isIn(t, 4, 50) ? 3 : 0, look: sorbo > 0.7 ? 'shut' : 'open', right: nervios ? 5 + (Math.floor(t) % 2) * 2 : isIn(t, 8, 16) ? 6 : 0, left: nervios ? 5 + ((Math.floor(t) + 1) % 2) * 2 : 0, lean: nervios ? (Math.floor(t) % 2) * 2 - 1 : 0 })
      if (nervios && paint.into === 1) [[2, 26], [44, 22], [5, 19], [40, 16]].forEach(([x = 0, y = 0], i) => (Math.floor(t / 2) % 2 === i % 2 ? r(x, y, 2, 2, GOLD) : undefined))
      sube(t, 130, () => {
        r(54, 14, 24, 34, RED)
        r(54, 14, 24, 4, PALE)
        r(57, 26, 18, 17, INK)
        r(57, 43, 18, 3, GRAY)
        r(63, 26, 6, 3, GRAY)
        r(57, 20, 3, 3, sirve ? GREEN : GOLD)
        if (sirve) r(65, 29, 2, 9, '#8b5a3c')
        if (lleva <= 0) mug(63, 38, sirve ? t : 20)
      })
      if (lleva > 0)
        thing(() => {
          const x = 63 - 25 * lleva - 13 * sorbo
          const y = 38 - 3 * lleva - sorbo
          mug(x, y, t)
          hand(x + 5, y + 1)
        })
    },
  },
  'gag-dance': {
    name: 'Baila',
    lasts: 96,
    draw: t => {
      const baila = isIn(t, 8, 88)
      const lado = Math.floor(t / 6) % 2 === 0 ? 1 : -1
      const pulso = Math.abs(onda(t, 12))
      if (baila && paint.into === 1) times(6, i => r(-8 + i * 15, 46, 11, 2, pick(COLORES, i + Math.floor(t / 6))))
      him({ look: baila ? 'happy' : 'open', lean: baila ? lado * 2.4 * pulso : 0, left: baila ? (lado > 0 ? 9 : 1) : 0, right: baila ? (lado > 0 ? 1 : 9) : 0, squash: baila ? 2 * (1 - pulso) : 0, feet: baila ? (lado > 0 ? [2, 2, 0, 0] : [0, 0, 2, 2]) : [0, 0, 0, 0] })
      // La bola baja del techo.
      const y = -16 + 20 * during(t, 2, 94, 8) * paint.into
      r(63, -2, 1, y + 3, LINE)
      r(59, y + 1, 9, 9, PALE)
      r(58, y + 2, 11, 7, PALE)
      r(61, y, 5, 11, PALE)
      times(6, i => r(59 + (i % 3) * 3, y + 2 + Math.floor(i / 3) * 4, 2, 2, pick(COLORES, i + Math.floor(t / 3))))
      if (baila && paint.into === 1) times(8, i => r(44 + ((i * 17) % 38), 16 + ((t * 0.7 + i * 9) % 28), 1, 2, pick(COLORES, i)))
    },
  },
  'gag-buffering': {
    name: 'Se queda cargando',
    lasts: 96,
    draw: t => {
      const anda = isIn(t, 5, 88)
      const paso = Math.floor(t / 2) % 8
      const giro = (paso / 8) * Math.PI * 2
      him({ ex: anda ? Math.round(Math.sin(giro) * 2) : 0, ey: anda ? -1 - Math.round(Math.cos(giro)) : 0 })
      if (anda && paint.into === 1)
        times(8, i => {
          const a = (i / 8) * Math.PI * 2
          const detras = (paso - i + 8) % 8
          r(23 + Math.sin(a) * 7, 13 - Math.cos(a) * 7 - Math.min(4, gorro()), 2, 2, detras === 0 ? PAPER : detras < 3 ? LINE : NOCHE)
        })
      sube(t, 96, () => {
        // Llega casi al final y ahí se queda.
        const p = t < 34 ? ease(t, 8, 34) * 0.93 : 0.93 + 0.03 * Math.max(0, onda(t, 18))
        r(46, 26, 36, 10, GRAY)
        r(47, 27, 34, 8, NOCHE)
        r(48, 28, 32 * p, 6, GREEN)
        r(60, 36, 8, 12, GRAY)
      })
    },
  },
  'gag-prompt': {
    name: 'No entiende el pedido',
    lasts: 84,
    draw: t => {
      him({ right: 9 * during(t, 4, 62) + (isIn(t, 9, 57) ? 1.5 * onda(t, 4) : 0), ex: isIn(t, 5, 60) ? 2 : 0, ey: isIn(t, 5, 60) ? -2 : 0, left: isIn(t, 64, 78) ? 4 : 0, lean: isIn(t, 64, 78) ? -1 : 0, look: isIn(t, 64, 78) ? 'shut' : 'open' })
      ;[8, 20, 32].forEach((de, i) => {
        if (!isIn(t, de, 62) || paint.into < 1) return
        const y = pick([20, 9, 17], i) + Math.round(onda(t + i * 5, 16)) + 5 * (1 - ease(t, de, de + 4))
        dibujo(pick([45, 55, 66], i), y, PREGUNTA, { '#': pick([GOLD, ROSA, BLUE], i) })
      })
    },
  },
  'gag-hallucinate': {
    name: 'Inventa con mucha seguridad',
    lasts: 120,
    draw: t => {
      const cual = Math.min(2, Math.floor(Math.max(0, t - 10) / 33))
      const ve = isIn(t, 10, 109)
      him({ look: ve ? 'happy' : 'open', squash: ve ? Math.max(0, onda(t, 11)) * 1.5 : 0, left: ve ? 2 : 0, right: ve ? 5 + onda(t, 22) : 0 })
      if (!isIn(t, 6, 113) || paint.into < 1) return
      edge(45, 5, 36, 24)
      edge(47, 3, 32, 28)
      r(45, 5, 36, 24, PAPER)
      r(47, 3, 32, 28, PAPER)
      r(43, 32, 3, 3, PAPER)
      r(41, 37, 2, 2, PAPER)
      if (!ve) return
      const y = 10 + Math.round(onda(t, 14))
      const cosas: readonly [Renglones, ...Renglones[]] = [
        // Un pez con patas, una vaca voladora y un cactus con corona.
        ['...######.......', '..########...##.', '.##.#######.###.', '.#############..', '.#############..', '..########..###.', '...######.....#.', '...a..a.........', '...a..a.........', '..aa.aa.........'],
        ['..b....b........', '..bbbbbb..##....', '..b.bb.b.####...', '.bbbbbb#######b.', '..aabbbbbb##bbb.', '..aabbbbbbbbbb.b', '....bb##bbb##b.b', '....b.b...b.b...', '....b.b...b.b...'],
        ['.....a.a.a......', '.....aaaaa......', '......###.......', '..##..###.......', '..##..###..##...', '..##..###..##...', '..#######..##...', '......#######...', '......###.......', '......###.......', '.....bbbbb......', '.....bbbbb......'],
      ]
      const tintas: readonly [Tintas, ...Tintas[]] = [{ '#': BLUE, a: CLAY }, { '#': INK, b: '#c9d6ce', a: ROSA }, { '#': GREEN, a: GOLD, b: HAND }]
      dibujo(55, y, pick(cosas, cual), pick(tintas, cual))
    },
  },
  'gag-robot': {
    name: 'Conoce a otra IA',
    lasts: 112,
    draw: t => {
      const saluda = isIn(t, 14, 50)
      const charla = isIn(t, 54, 98)
      const habla = Math.floor((t - 54) / 11) % 2
      him({ ex: isIn(t, 6, 104) ? 3 : 0, look: saluda ? 'happy' : 'open', right: saluda ? 7 + 2 * onda(t, 6) : 0, squash: charla && habla === 0 ? Math.max(0, onda(t, 4)) : 0 })
      sube(t, 112, () => {
        r(65, 13, 2, 6, LINE)
        r(64, 11, 4, 3, t % 10 < 5 ? RED : GOLD)
        r(55, 19, 22, 15, PALE)
        r(58, 22, 16, 8, NOCHE)
        const cierra = isIn(t % 31, 0, 2)
        ;[61, 69].forEach(x => r(x - (charla ? 1 : 0), cierra ? 26 : 24, 2, cierra ? 1 : 4, MINT))
        r(58, 35, 16, 9, GRAY)
        r(64, 37, 4, 4, BLUE)
        r(60, 44, 3, 4, PALE)
        r(69, 44, 3, 4, PALE)
        r(74, 36, 6, 3, LINE)
        r(51, saluda ? 30 + 2 * onda(t, 6) : 36, 7, 3, LINE)
      })
      if (!charla || paint.into < 1) return
      const x = habla === 0 ? 24 : 42
      globo(x, 4, 15, 8)
      times(3, i => r(x + 3 + i * 4, 7, 2, 2, Math.floor(t / 3) % 3 >= i ? (habla === 0 ? CLAY : BLUE) : LINE))
    },
  },
  'gag-deploy': {
    name: 'Lanza un cohete',
    lasts: 116,
    draw: t => {
      const vuela = 70 * Math.max(0, (t - 40) / 26) ** 2
      const prende = isIn(t, 32, 72)
      const mira = Math.min(4, vuela / 8)
      him({ ex: isIn(t, 4, 80) ? 3 : 0, ey: isIn(t, 40, 80) ? -mira * 0.7 : 0, right: isIn(t, 22, 30) ? 5 : isIn(t, 70, 104) ? 9 : 0, left: isIn(t, 70, 104) ? 9 : 0, look: isIn(t, 76, 104) ? 'happy' : 'open', lean: isIn(t, 32, 46) ? (Math.floor(t) % 2) - 0.5 : 0, squash: isIn(t, 76, 104) ? 2 * Math.max(0, onda(t, 9)) : 0 })
      const { drop } = paint
      paint.drop += Math.round(48 * (1 - ease(t, 0, 10)))
      thing(() => {
        const y = 19 - vuela + (prende && vuela < 1 ? Math.floor(t) % 2 : 0)
        if (y > -52) {
          if (prende) {
            r(59, y + 29, 8, 5 + (Math.floor(t) % 2) * 3, GOLD)
            r(61, y + 29, 4, 9 + (Math.floor(t) % 2) * 3, CLAY)
          }
          r(61, y - 3, 4, 3, RED)
          r(59, y, 8, 4, RED)
          r(57, y + 4, 12, 22, PALE)
          r(60, y + 8, 6, 6, BLUE)
          r(61, y + 9, 2, 2, PAPER)
          r(53, y + 18, 4, 10, RED)
          r(69, y + 18, 4, 10, RED)
          r(59, y + 26, 8, 3, GRAY)
        }
      }, 48)
      paint.drop = drop
      if (isIn(t, 34, 74) && paint.into === 1)
        times(8, i => {
          const u = (t - 34) / 40
          const s = 5 - u * 4
          r(61 + (i - 3.5) * (2 + u * 7), 44 - (i % 3) * 2, s, s, i % 2 === 0 ? PALE : LINE)
        })
    },
  },
  'gag-context': {
    name: 'Lo tapan los papeles',
    lasts: 124,
    draw: t => {
      const nivel = Math.max(0, Math.min(11, Math.floor((t - 6) / 6)))
      const salta = isIn(t, 86, 100)
      const u = (t - 86) / 14
      const alto = salta ? 9 * 4 * Math.max(0, u) * (1 - u) : 0
      const { drop } = paint
      paint.drop -= Math.round(alto * paint.into)
      him({ ey: isIn(t, 2, 30) ? -2 : 0, look: isIn(t, 66, 84) ? 'shut' : salta ? 'happy' : 'open', left: salta ? 9 : 0, right: salta ? 9 : 0, squash: isIn(t, 80, 86) ? 2 : 0 })
      paint.drop = drop
      thing(() => {
        times(12, i => {
          const cae = 6 + i * 6
          const x = 24 + pick([-19, 4, -9, 9, -15, 0, -21, 7, -11, 2, -17, -4], i)
          const meta = 45 - Math.floor(i * 1.75)
          if (t < cae - 6 || t >= 100) return
          if (salta) {
            const lejos = pick([-1, 1, -0.5, 0.7, -0.8, 0.3, -1.2, 1.2, -0.3, 0.9, -0.9, 0.1], i)
            const y = meta - 40 * u * (1.1 - Math.abs(lejos) * 0.3) + 70 * u * u
            r(x + lejos * 34 * u, y, 9, 5, PAGE)
            return
          }
          const y = i < nivel ? meta : -6 + (meta + 6) * Math.min(1, (t - cae + 6) / 6)
          edge(x, y, 17, 3)
          r(x, y, 17, 3, PAGE)
          r(x + 2, y + 1, pick([11, 7, 13], i), 1, i % 4 === 0 ? CLAY : LINE)
        })
      })
    },
  },
  'gag-nap': {
    name: 'Se duerme una siesta',
    lasts: 140,
    draw: t => {
      const sentado = Math.round(4 * during(t, 4, 126, 8) * paint.into)
      const duerme = isIn(t, 24, 104) && paint.into === 1
      const susto = isIn(t, 104, 116) ? 1 : 0
      const cabeceo = duerme ? Math.round(1 + onda(t, 26)) : 0
      if (sentado === 0) him()
      else {
        legs(12, 44)
        stub(8, 35 + sentado - susto * 6)
        stub(35, 35 + sentado - susto * 6, true)
        body(12, Math.min(33, 28 + sentado - 1 + cabeceo - susto * 2), sentado === 4 ? 17 - cabeceo + susto * 2 : 16)
        if (sentado === 4) {
          r(14, 46, 5, 2, HAND)
          r(29, 46, 5, 2, HAND)
        }
        eyes(16, Math.min(37, 31 + sentado + cabeceo - susto * 2), duerme || isIn(t, 16, 19) ? 'shut' : 'open', 14)
      }
      if (susto === 1 && paint.into === 1) [[2, 24], [45, 22], [0, 32]].forEach(([x = 0, y = 0]) => r(x, y, 2, 2, GOLD))
      if (!duerme) return
      times(3, i => {
        const v = (t - 24 + i * 11) % 33
        const grande = v > 14
        const [x, y] = [41 + v * 0.8, 27 - v * 0.75]
        if (v <= t - 24) dibujo(x, y, grande ? ['#####', '...#.', '..#..', '.#...', '#####'] : ['###', '.#.', '###'], { '#': LINE })
      })
    },
  },
  'gag-fishing': {
    name: 'Pesca un bug',
    lasts: 130,
    draw: t => {
      const pica = isIn(t, 58, 72)
      const saca = ease(t, 72, 80)
      const listo = isIn(t, 82, 116)
      him({ ex: isIn(t, 4, 122) ? 3 : 0, ey: listo ? -1 : isIn(t, 14, 72) ? 1 : 0, look: listo ? 'happy' : isIn(t, 34, 48) ? 'shut' : 'open', right: 3 * during(t, 8, 120) + 5 * during(t, 72, 116), left: listo ? 6 : 0, lean: pica ? onda(t, 4) : -1.5 * during(t, 72, 90) })
      sube(t, 130, () => {
        // El charco, la caña y lo que cuelga.
        r(54, 45, 28, 3, BLUE)
        r(51, 46, 34, 2, BLUE)
        r(58 + 3 * onda(t, 30), 46, 7, 1, PAPER)
        const alza = Math.round(3 * during(t, 8, 120) + 5 * during(t, 72, 116))
        times(12, i => r(40 + i * 2.2, 37 - alza - i * 1.6, 3, 2, HAND))
        const [px, py] = [66, 18 - alza]
        const fondo = 44 + (pica ? (Math.floor(t / 2) % 2) * 2 : 0) - 16 * saca
        r(px, py, 1, Math.max(1, fondo - py), PALE)
        if (saca <= 0) {
          r(px - 1, fondo - 2, 3, 2, RED)
          r(px - 1, fondo, 3, 1, PAPER)
          if (pica) times(3, i => r(60 + i * 5, 42 - (Math.floor(t) + i) % 3, 2, 1, PALE))
          return
        }
        const pata = Math.floor(t / 2) % 2
        dibujo(px - 5, fondo, ['...a...a...', '....a.a....', pata ? 'a..#####..a' : '...#####...', '.a#######a.', '..#o###o#..', pata ? '.a#######a.' : 'aa#######aa', '..#######..', pata ? 'a..#####..a' : '.a.#####.a.'], { '#': RED, a: LINE, o: INK })
        if (t < 90) times(3, i => r(62 + i * 4, 34 + (t - 78) + i, 1, 2, BLUE))
      })
    },
  },
  'gag-duck': {
    name: 'Le explica el código a un patito',
    lasts: 126,
    draw: t => {
      const habla = isIn(t, 12, 72)
      const idea = isIn(t, 82, 114)
      him({ ex: isIn(t, 4, 76) ? 3 : 0, look: idea ? 'happy' : isIn(t, 74, 80) ? 'shut' : 'open', right: habla ? 3 + 3 * onda(t, 14) : idea ? 9 : 0, left: idea ? 9 : 0, squash: habla ? Math.max(0, onda(t, 5)) : 0 })
      sube(t, 126, () => {
        r(54, 38, 24, 3, HAND)
        r(57, 41, 3, 7, HAND)
        r(72, 41, 3, 7, HAND)
        const cabecea = isIn(t % 24, 18, 22) && habla ? 1 : 0
        r(61, 30, 14, 6, GOLD)
        r(63, 36, 10, 2, GOLD)
        r(74, 28, 3, 4, GOLD)
        r(67, 32, 6, 2, '#d99b3d')
        r(60, 22 + cabecea, 9, 9, GOLD)
        r(62, 25 + cabecea, 2, 2, INK)
        r(56, 27 + cabecea, 4, 2, RED)
      })
      if (paint.into < 1) return
      if (habla) {
        const y = 8 - Math.min(6, gorro() / 3)
        globo(22, y, 26, 14)
        times(3, i => {
          const w = Math.min(pick([16, 11, 14], i), Math.max(0, (t - 12 - i * 18) * 1.2))
          if (w > 0) r(25 + (i === 1 ? 3 : 0), y + 3 + i * 3, w, 1, pick([CLAY, BLUE, GREEN], i))
        })
      }
      if (idea) {
        const y = 10 - Math.min(9, gorro() / 2) - Math.round(Math.abs(onda(t, 16)))
        dibujo(20, y, ['..####..', '.######.', '.######.', '.######.', '..####..', '..aaaa..', '...aa...'], { '#': GOLD, a: GRAY })
        if (t % 8 < 5) [[16, y + 2], [30, y + 2], [23, y - 4]].forEach(([x = 0, j = 0], i) => r(x, j, i === 2 ? 1 : 3, i === 2 ? 3 : 1, GOLD))
      }
    },
  },
  'gag-paint': {
    name: 'Pinta su autorretrato',
    lasts: 136,
    draw: t => {
      const p = Math.max(0, Math.min(1, (t - 12) / 84))
      const pinta = isIn(t, 12, 96)
      him({ ex: isIn(t, 4, 126) ? 3 : 0, right: pinta ? 4 + 3 * onda(t, 9) : isIn(t, 100, 124) ? 8 : 0, lean: isIn(t, 98, 124) ? -2 : 0, look: isIn(t, 100, 124) ? 'happy' : 'open' })
      sube(t, 136, () => {
        times(4, i => r(52 - i, 36 + i * 3, 2, 3, HAND))
        times(4, i => r(76 + i, 36 + i * 3, 2, 3, HAND))
        r(64, 4, 2, 4, HAND)
        r(47, 7, 36, 29, HAND)
        r(49, 9, 32, 25, PAPER)
        // El cuadro aparece de izquierda a derecha, con cada pincelada.
        within(49, 9, 49 + 32 * p, 34, () => {
          r(49, 9, 32, 17, BLUE)
          r(49, 26, 32, 8, GREEN)
          r(73, 11, 5, 5, GOLD)
          r(57, 17, 14, 9, CLAY)
          r(55, 21, 18, 2, CLAY)
          ;[58, 61, 66, 69].forEach(x => r(x, 26, 1, 3, CLAY))
          r(59, 19, 1, 3, INK)
          r(67, 19, 1, 3, INK)
        })
        if (!pinta) return
        const x = 49 + 32 * p
        const y = 21 + 9 * onda(t, 9)
        r(x - 1, y, 3, 3, pick(COLORES, Math.floor(t / 9)))
        times(4, i => r(x - 3 - i * 2, y + 2 + i, 2, 2, HAND))
      })
    },
  },
  'gag-arcade': {
    name: 'Juega a los fichines',
    lasts: 130,
    draw: t => {
      const juega = isIn(t, 10, 94)
      const gana = isIn(t, 96, 120)
      him({ ex: isIn(t, 4, 122) ? 3 : 0, right: juega ? 3 + (Math.floor(t / 2) % 3) : gana ? 9 : 0, left: gana ? 9 : 0, look: gana ? 'happy' : 'open', lean: juega ? 1.5 * onda(t, 20) : 0, squash: gana ? 2 * Math.max(0, onda(t, 8)) : 0 })
      sube(t, 130, () => {
        r(50, 3, 30, 45, VIOLETA)
        r(52, 5, 26, 5, ROSA)
        times(4, i => r(54 + i * 6, 6, 4, 3, Math.floor(t / 4) % 4 === i ? PAPER : GOLD))
        r(52, 12, 26, 19, NOCHE)
        r(47, 33, 33, 4, GRAY)
        r(50, 30 + (Math.floor(t / 3) % 2), 2, 3, RED)
        r(58, 32, 3, 1, GOLD)
        r(63, 32, 3, 1, GREEN)
        r(56, 41, 18, 4, NOCHE)
        r(64, 42, 2, 2, GOLD)
        if (gana) {
          if (t % 8 < 5) dibujo(56, 18, ['#...#.#.#..#', '#.#.#.#.##.#', '#.#.#.#.#.##', '.#.#..#.#..#'], { '#': GOLD })
          return
        }
        // Marcianitos: van cayendo de a uno.
        const muertos = Math.floor(Math.max(0, t - 16) / 13)
        const corre = Math.round(2 * onda(t, 24))
        times(6, i => (i >= muertos ? dibujo(56 + (i % 3) * 7 + corre, 14 + Math.floor(i / 3) * 5, ['#.#', '###', '#.#'], { '#': i < 3 ? GREEN : ROSA }) : undefined))
        const nave = 64 + 8 * onda(t, 26)
        r(nave - 1, 28, 5, 2, BLUE)
        r(nave + 1, 27, 1, 1, BLUE)
        if (juega) r(nave + 1, 26 - ((t * 1.5) % 12), 1, 2, PAPER)
      })
    },
  },
  'gag-magic': {
    name: 'Hace un truco de magia',
    lasts: 124,
    draw: t => {
      const toca = isIn(t, 16, 44)
      const sale = during(t, 48, 104, 7)
      him({ ex: isIn(t, 4, 114) ? 3 : 0, right: toca ? 5 + 3 * onda(t, 9) : 8 * during(t, 46, 106), left: 8 * during(t, 50, 106), look: isIn(t, 52, 106) ? 'happy' : 'open' })
      sube(t, 124, () => {
        // El conejo, detrás del ala de la galera.
        if (sale > 0)
          within(40, 0, 84, 32, () => {
            const y = 32 - 20 * sale
            const oreja = isIn(t % 20, 0, 4) ? 2 : 0
            r(60, y + oreja, 3, 9 - oreja, PAPER)
            r(67, y, 3, 9, PAPER)
            r(61, y + 2 + oreja, 1, 6 - oreja, ROSA)
            r(68, y + 2, 1, 6, ROSA)
            r(58, y + 8, 14, 13, PAPER)
            r(61, y + 11, 2, 3, INK)
            r(67, y + 11, 2, 3, INK)
            r(64, y + 14, 2, 1, ROSA)
          })
        r(52, 32, 26, 3, PALE)
        r(56, 35, 18, 13, GRAY)
        r(56, 37, 18, 3, RED)
      })
      if (paint.into < 1) return
      if (isIn(t, 10, 46)) {
        const y = 33 - (toca ? 5 + 3 * onda(t, 9) : 0)
        times(6, i => r(42 + i * 2, y - i, 2, 2, i > 4 ? PAPER : VIOLETA))
      }
      if (isIn(t, 26, 74)) times(8, i => ((t + i * 5) % 12 < 6 ? r(50 + ((i * 13) % 32), 6 + ((i * 7) % 22), 2, 2, pick(COLORES, i)) : undefined))
    },
  },
  'gag-weights': {
    name: 'Levanta pesas',
    lasts: 118,
    draw: t => {
      const alza = ease(t, 22, 32) * 0.45 + ease(t, 42, 54) * 0.55 - ease(t, 88, 94)
      const tiembla = isIn(t, 24, 86) ? onda(t, 3) * 0.6 : 0
      const arriba = isIn(t, 56, 86)
      him({ look: arriba && t > 64 ? 'happy' : isIn(t, 22, 58) ? 'shut' : 'open', ey: isIn(t, 8, 20) ? 3 : 0, left: 9 * alza - (isIn(t, 14, 22) ? 4 : 0), right: 9 * alza - (isIn(t, 14, 22) ? 4 : 0), squash: isIn(t, 14, 44) ? 2 : isIn(t, 92, 97) ? 2 : 0, lean: tiembla })
      if (isIn(t, 30, 84) && paint.into === 1) {
        gotas(t)
        if (t % 14 > 6) r(9, 24 + (t % 7) * 0.5, 1, 2, BLUE)
      }
      sube(t, 118, () => {
        const y = 41 - 17 * alza
        const x = tiembla
        r(-1 + x, y + 1, 50, 2, PALE)
        ;[-7, 45].forEach(lado => {
          r(lado + x, y - 4, 4, 11, GRAY)
          r(lado + (lado < 0 ? 5 : -5) + x, y - 2, 4, 7, RED)
        })
        if (isIn(t, 94, 98)) [-10, 52].forEach(lado => r(lado, 45, 4, 2, LINE))
      })
    },
  },
  'gag-balloon': {
    name: 'Infla un globo de más',
    lasts: 112,
    draw: t => {
      const soplo = Math.max(0, Math.min(5, (t - 10) / 11))
      const infla = Math.floor(soplo) + ease(soplo % 1, 0, 0.6)
      const revienta = isIn(t, 74, 82)
      const susto = isIn(t, 74, 92)
      him({ ex: isIn(t, 4, 74) ? 3 : 0, look: isIn(t, 10, 66) && (t - 10) % 11 < 6 ? 'shut' : 'open', right: isIn(t, 6, 74) ? 3 : susto ? 9 : 0, left: susto ? 9 : isIn(t, 96, 106) ? 4 : 0, squash: isIn(t, 10, 66) ? 2 * Math.max(0, 1 - ((t - 10) % 11) / 6) : susto ? -2 : 0, lean: isIn(t, 74, 80) ? -2 : 0 })
      if (isIn(t, 5, 74))
        thing(() => {
          const s = 4 + infla * 5
          const [x, y] = [44, 33 - s * 0.55 + (t > 66 ? onda(t, 2) * 0.6 : 0)]
          hand(40, 33)
          r(42, 34, 3, 2, ROSA)
          // Redondeado de a escalones.
          ;[[0.32, 0], [0.18, 0.08], [0.08, 0.18], [0, 0.32]].forEach(([a = 0, b = 0]) => {
            const [i, j] = [Math.round(s * a), Math.round(s * b)]
            r(x + i, y + j, s - 2 * i, s - 2 * j, ROSA)
          })
          r(x + s * 0.65, y + s * 0.2, Math.max(1, s * 0.12), Math.max(1, s * 0.25), PAPER)
        }, 40)
      if (!revienta || paint.into < 1) return
      const u = (t - 74) * 2.2
      times(8, i => r(57 + Math.cos((i * Math.PI) / 4) * (5 + u), 22 + Math.sin((i * Math.PI) / 4) * (5 + u) * 0.8, 3, 3, i % 2 === 0 ? ROSA : GOLD))
    },
  },
  'gag-juggle': {
    name: 'Hace malabares',
    lasts: 116,
    draw: t => {
      const juega = isIn(t, 8, 90)
      const paso = Math.floor(t / 6) % 2
      him({ ey: juega ? -2 : 0, ex: juega ? Math.round(2 * onda(t, 12)) : isIn(t, 92, 108) ? 3 : 0, left: juega ? (paso === 0 ? 5 : 2) : 0, right: juega ? (paso === 1 ? 5 : 2) : 0, look: isIn(t, 94, 98) ? 'shut' : 'open', lean: juega ? onda(t, 12) * 0.8 : 0 })
      if (paint.into < 1) return
      const alto = 22 + Math.min(4, gorro() / 4)
      times(3, i => {
        const color = pick([RED, GOLD, BLUE], i)
        if (juega) {
          const u = ((t + i * 8) % 24) / 24
          const ida = u < 0.5 ? u * 2 : 2 - u * 2
          const v = (u * 2) % 1
          r(5 + 34 * ida, 30 - alto * 4 * v * (1 - v), 4, 4, color)
        } else if (t >= 90 && t < 112) {
          // Se le caen, y se van rodando.
          const cae = t - 90
          r(20 + i * 6 + cae * (2 + i * 0.7), Math.min(44, 14 + cae * cae * 0.6) - (cae > 8 && cae < 14 ? 5 * Math.sin(((cae - 8) / 6) * Math.PI) : 0), 4, 4, color)
        }
      })
    },
  },
  'gag-rain': {
    name: 'Lo agarra la lluvia',
    lasts: 132,
    draw: t => {
      const nube = 90 - 90 * ease(t, 2, 20) - 64 * ease(t, 100, 120)
      const llueve = isIn(t, 22, 100)
      const abre = ease(t, 42, 48) - ease(t, 104, 110)
      const mojado = isIn(t, 24, 42)
      him({ ey: isIn(t, 8, 24) ? -2 : 0, look: mojado ? 'shut' : isIn(t, 50, 100) ? 'happy' : 'open', right: 6 * during(t, 38, 112), squash: mojado ? 2 : 0, lean: isIn(t, 50, 100) ? onda(t, 24) : 0 })
      if (paint.into < 1) return
      const techo = 17 - Math.min(5, gorro() / 3)
      if (abre > 0) {
        r(40, techo + 3, 1, 32 - techo, GRAY)
        const w = 46 * abre
        r(24 - w / 2, techo + 4, w, 3, RED)
        r(24 - w * 0.38, techo + 1, w * 0.76, 3, RED)
        r(24 - w * 0.2, techo - 1, w * 0.4, 2, RED)
        times(3, i => r(24 + (i - 1) * w * 0.3 - 2, techo + 4, 4, 3, PAPER))
      }
      if (llueve)
        times(14, i => {
          const x = -3 + i * 4 + (i % 2)
          const y = 9 + ((t * 2.4 + i * 11) % 38)
          if (abre < 0.5 || y < techo - 3 || x < 0 || x > 47) r(x, y, 1, 3, BLUE)
        })
      within(-12, 0, 84, 48, () => {
        r(nube - 2, 4, 52, 6, LINE)
        r(nube + 5, 1, 18, 4, LINE)
        r(nube + 26, 0, 16, 5, LINE)
        r(nube + 2, 8, 44, 2, GRAY)
      })
    },
  },
  'gag-cat': {
    name: 'Acaricia un gato',
    lasts: 140,
    draw: t => {
      const llega = ease(t, 2, 28)
      const va = ease(t, 112, 136)
      const mimos = isIn(t, 34, 104)
      const x = 90 - 46 * llega + 46 * va
      const anda = isIn(t, 2, 28) || isIn(t, 112, 136)
      him({ ex: isIn(t, 8, 134) ? 3 : 0, ey: mimos ? 1 : 0, look: isIn(t, 42, 104) ? 'happy' : 'open', right: mimos ? 2 + onda(t, 10) : 0, lean: mimos ? 2 : 0 })
      thing(() => {
        const salto = anda ? Math.floor(t / 2) % 2 : 0
        const lado = va > 0 ? 1 : 0
        const cabeza = x + lado * 15
        const cola = lado === 1 ? x - 1 : x + 21
        ;[4, 8, 15, 19].forEach((q, i) => r(x + q, 44, 2, 4 - (anda && i % 2 === salto ? 2 : 0), PALE))
        r(x + 3, 37, 19, 8, PALE)
        times(3, i => r(x + 10 + i * 4, 37, 2, 4, GRAY))
        r(cola, 29 + Math.round(onda(t, 18)), 2, 9, PALE)
        r(cola, 28 + Math.round(onda(t, 18)), 2, 2, GRAY)
        r(cabeza, 32, 10, 9, PALE)
        r(cabeza, 29, 3, 3, PALE)
        r(cabeza + 7, 29, 3, 3, PALE)
        if (mimos && t > 42) [2, 6].forEach(q => r(cabeza + q, 36, 2, 1, INK))
        else [2, 7].forEach(q => r(cabeza + q, 35, 1, 3, INK))
        r(cabeza + 4, 38, 2, 1, ROSA)
      })
      if (!isIn(t, 46, 106) || paint.into < 1) return
      times(2, i => {
        const u = (t - 46 + i * 13) % 26
        if (u <= t - 46) dibujo(46 + i * 12 + onda(u, 16), 24 - u * 0.7, ['.#.#.', '#####', '#####', '.###.', '..#..'], { '#': ROSA })
      })
    },
  },
  'gag-pizza': {
    name: 'Come pizza',
    lasts: 128,
    draw: t => {
      const vuelta = Math.floor((t - 14) / 30)
      const u = ((t - 14) % 30) / 30
      const come = isIn(t, 14, 104)
      const llega = come ? ease(u, 0.05, 0.3) : 0
      const mastica = come && u > 0.35
      him({ ex: isIn(t, 4, 116) && !mastica ? 3 : 0, look: isIn(t, 106, 120) || (mastica && u > 0.6) ? 'happy' : 'open', right: come ? 2 * llega : 0, squash: mastica ? Math.max(0, onda(t, 4)) : 0 })
      sube(t, 128, () => {
        r(54, 24, 28, 18, HAND)
        r(56, 26, 24, 14, '#e8d3b0')
        r(64, 30, 8, 6, RED)
        r(52, 43, 32, 5, HAND)
        r(54, 41, 28, 2, '#e8d3b0')
        const quedan = 3 - (come ? vuelta + 1 : t >= 104 ? 3 : 0)
        times(quedan, i => {
          r(55 + i * 9, 39, 8, 2, GOLD)
          r(57 + i * 9, 38, 2, 1, RED)
        })
      })
      if (!come || u > 0.92) return
      thing(() => {
        const x = 55 - 17 * llega
        const falta = Math.floor(Math.max(0, u - 0.35) / 0.15)
        const y = 36 - Math.round(4 * llega)
        // La porción, con la punta hacia él: se la va comiendo desde ahí.
        for (let j = falta * 3; j < 12; j++) {
          const alto = 2 * Math.floor(j / 3) + 2
          r(x + j, y - alto / 2, 1, alto, j > 9 ? HAND : GOLD)
        }
        if (falta < 2) r(x + 5, y - 1, 2, 2, RED)
        if (falta < 3) r(x + 8, y - 3, 2, 2, RED)
        if (falta < 3) r(x + 8, y + 1, 2, 2, RED)
        hand(x + 11, y - 1)
      })
    },
  },
  'gag-telescope': {
    name: 'Mira las estrellas',
    lasts: 136,
    draw: t => {
      const mira = isIn(t, 12, 84)
      const fugaz = isIn(t, 88, 104)
      him({ ex: isIn(t, 4, 126) ? 3 : 0, ey: mira ? 1 : isIn(t, 84, 124) ? -2 : 0, look: mira && t % 40 > 30 ? 'shut' : isIn(t, 100, 124) ? 'happy' : 'open', right: mira ? 2 : isIn(t, 88, 120) ? 8 : 0, lean: mira ? 3 : 0 })
      sube(t, 136, () => {
        times(7, i => {
          r(56 - i, 34 + i * 2, 2, 2, HAND)
          r(59 + i, 34 + i * 2, 2, 2, HAND)
        })
        r(57, 32, 4, 5, GRAY)
        times(10, i => r(47 + i * 2, 35 - i * 1.4, 4, i > 6 ? 7 : 5, i > 7 ? PALE : i === 3 ? GOLD : BLUE))
      })
      if (!isIn(t, 8, 128) || paint.into < 1) return
      times(7, i => {
        const brilla = (t + i * 9) % 30 < 5
        const [x, y] = [44 + ((i * 23) % 40), 1 + ((i * 11) % 15)]
        r(x, y, 1, 1, PAPER)
        if (!brilla) return
        r(x - 1, y, 3, 1, GOLD)
        r(x, y - 1, 1, 3, GOLD)
      })
      if (fugaz) times(7, i => r(84 - (t - 88) * 3.4 + i * 2, 1 + (t - 88) * 0.9 - i * 0.6, 2, i < 2 ? 2 : 1, i < 2 ? PAPER : i < 4 ? GOLD : GRAY))
    },
  },
  'gag-guitar': {
    name: 'Toca la guitarra',
    lasts: 124,
    draw: t => {
      const toca = isIn(t, 14, 108)
      const rasga = toca ? onda(t, 6) : 0
      him({ look: toca && t % 48 > 14 ? 'happy' : 'open', lean: toca ? 1.6 * onda(t, 24) : 0, right: 4 * during(t, 6, 118), feet: [0, 0, 0, toca && Math.floor(t / 6) % 2 === 0 ? 2 : 0] })
      sube(t, 124, () => {
        const x = toca ? 1.6 * onda(t, 24) : 0
        times(9, i => r(29 + i * 2 + x, 38 - i, 3, 2, HAND))
        r(46 + x, 27, 5, 4, NOCHE)
        r(14 + x, 36, 10, 9, GOLD)
        r(22 + x, 35, 9, 8, GOLD)
        r(16 + x, 35, 5, 11, GOLD)
        r(20 + x, 38, 4, 4, INK)
        times(10, i => r(17 + i * 3 + x, 41 - Math.round(i * 1.4), 3, 1, PALE))
        hand(17 + x, 38 + 2 * rasga)
      })
      if (!toca || paint.into < 1) return
      times(3, i => {
        const u = (t - 14 + i * 12) % 36
        if (u > t - 14) return
        dibujo(50 + i * 9 + 2 * onda(u, 18), 26 - u * 0.65, i === 1 ? ['.####', '.#..#', '.#..#', '##.##', '##.##'] : ['..##.', '..#.#', '..#..', '###..', '##...'], { '#': pick([ROSA, GOLD, BLUE], i) })
      })
    },
  },
  'gag-photo': {
    name: 'Se saca una foto',
    lasts: 120,
    draw: t => {
      const posa = isIn(t, 14, 56)
      const flash = isIn(t, 46, 51)
      const sale = ease(t, 58, 76)
      him({ ex: posa ? 2 : isIn(t, 56, 110) ? 3 : 0, look: isIn(t, 51, 56) ? 'shut' : posa || isIn(t, 86, 108) ? 'happy' : 'open', left: posa ? 9 : 0, right: isIn(t, 84, 108) ? 7 : 0, lean: posa ? -1.5 : 0 })
      sube(t, 120, () => {
        times(6, i => {
          r(61 - i, 30 + i * 3, 2, 3, GRAY)
          r(68 + i, 30 + i * 3, 2, 3, GRAY)
        })
        r(65, 30, 2, 18, GRAY)
        // La foto sale por abajo, con él adentro.
        if (sale > 0) {
          const y = 14 + 17 * sale
          within(40, 28, 84, 48, () => {
            r(57, y, 18, 17, PAPER)
            r(59, y + 2, 14, 10, BLUE)
            r(62, y + 5, 8, 6, CLAY)
            r(61, y + 7, 10, 1, CLAY)
            r(64, y + 6, 1, 2, INK)
            r(68, y + 6, 1, 2, INK)
          })
        }
        r(53, 13, 26, 16, NOCHE)
        r(53, 13, 26, 4, GRAY)
        r(56, 10, 7, 3, flash ? PAPER : PALE)
        r(61, 17, 10, 10, PALE)
        r(63, 19, 6, 6, BLUE)
        r(64, 20, 2, 2, PAPER)
        r(74, 18, 2, 2, isIn(t, 14, 46) && t % 8 < 4 ? RED : GRAY)
      })
      if (flash && paint.into === 1) times(8, i => r(58.5 + Math.cos((i * Math.PI) / 4) * 8, 9 + Math.sin((i * Math.PI) / 4) * 7, 2, 2, i % 2 === 0 ? PAPER : GOLD))
    },
  },
} satisfies Record<string, Pastime>

/** Los mismos, sin nada que se salga de su lugar a los costados: lo que llega o se va, aparece y desaparece en el borde. */
export const GAGS: Readonly<Record<string, Pastime>> = Object.fromEntries(
  Object.entries<Pastime>(CHISTES).map(([id, gesto]) => [id, { ...gesto, draw: (t: number) => within(-LEFT, -HEIGHT, WIDTH - LEFT, 2 * HEIGHT, () => gesto.draw(t)) }]),
)

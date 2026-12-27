// Escena panorámica detrás de la mascota. Se dibuja mucho más ancha que el recuadro: el panel, al agrandarse, deja ver
// más ciudad a los costados y la mascota no cambia de tamaño. Todo va en bloques, sin curvas ni degradados.

type Hora = 'night' | 'dusk' | 'day'
type Paleta = { sky: string; bld: string; floor: string; orb: string; star: string; lamp: string }

const PALETAS: Record<string, Record<Hora, Paleta>> = {
  neon: {
    night: { sky: '#0B1024', bld: '#1B2242', floor: '#0A0E1C', orb: '#DDE6FA', star: '#A9C4F0', lamp: '#FF5FA2' },
    dusk: { sky: '#34203F', bld: '#232B4E', floor: '#161B34', orb: '#FF9AB8', star: '#A9C4F0', lamp: '#4FE3FF' },
    day: { sky: '#7F93C4', bld: '#3A4570', floor: '#252A42', orb: '#F3E3B0', star: '#FFFFFF', lamp: '#F3C56B' },
  },
  violeta: {
    night: { sky: '#22103A', bld: '#2F1650', floor: '#150826', orb: '#D9D2EA', star: '#FFE6A8', lamp: '#F4C66E' },
    dusk: { sky: '#8B4F8E', bld: '#44236A', floor: '#2C1636', orb: '#FFA65C', star: '#FFE6A8', lamp: '#F4C66E' },
    day: { sky: '#A9D6EE', bld: '#7B6FAE', floor: '#4B3F63', orb: '#F6D77A', star: '#FFFFFF', lamp: '#F4C66E' },
  },
  bosque: {
    night: { sky: '#0F2A28', bld: '#173C36', floor: '#0A1815', orb: '#DDE8D0', star: '#E6E3A8', lamp: '#E6C86E' },
    dusk: { sky: '#7B8F6E', bld: '#2F5247', floor: '#1C302A', orb: '#F2B866', star: '#E6E3A8', lamp: '#E6C86E' },
    day: { sky: '#A6D9E3', bld: '#4F8A6E', floor: '#2F4A3C', orb: '#F4D675', star: '#FFFFFF', lamp: '#E6C86E' },
  },
  cálido: {
    night: { sky: '#2B1614', bld: '#4A2622', floor: '#1B0F0D', orb: '#EBDDC4', star: '#F4D9A0', lamp: '#F0B85C' },
    dusk: { sky: '#C27048', bld: '#6B3328', floor: '#3E2218', orb: '#FFD08A', star: '#F4D9A0', lamp: '#F0B85C' },
    day: { sky: '#A4D3EC', bld: '#B4694F', floor: '#5C3A2C', orb: '#F6D77A', star: '#FFFFFF', lamp: '#F0B85C' },
  },
}
const SYNTH: Paleta = { sky: '#2A0E4F', bld: '#1B0B3A', floor: '#12052B', orb: '#FFB35C', star: '#FFF8C4', lamp: '#5EEAD4' }

/** Hasta dónde llega la escena, en unidades del dibujo (la mascota ocupa de -20 a 220). */
const DESDE = -900
const HASTA = 1100
const SUELO = 138
const U = 5

const r = (x: number, y: number, w: number, h: number, fill: string, dentro = ''): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${dentro === '' ? '/>' : `>${dentro}</rect>`}`
const mezcla = (a: string, b: string, k: number): string =>
  '#' +
  [1, 3, 5]
    .map(i => {
      const de = parseInt(a.slice(i, i + 2), 16)
      return Math.round(de + (parseInt(b.slice(i, i + 2), 16) - de) * k).toString(16).padStart(2, '0')
    })
    .join('')
/** Azar que siempre da lo mismo: la ciudad no cambia entre un dibujo y otro. */
const azar = (semilla: number): (() => number) => {
  let s = semilla
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
const titila = (s: number): string =>
  `<animate attributeName="opacity" calcMode="discrete" values="1;0.35;1" dur="${s.toFixed(1)}s" repeatCount="indefinite"/>`

const edificios = (semilla: number, color: string, alto: number, luz: string | null): string => {
  const n = azar(semilla)
  let g = ''
  for (let x = DESDE; x < HASTA; ) {
    const w = (4 + Math.floor(n() * 5)) * U
    // Detrás de la mascota quedan más bajos, para que su silueta se lea.
    const esCentro = x + w > 20 && x < 180
    const h = Math.round((alto * (0.45 + n() * 0.55) * (esCentro ? 0.6 : 1)) / U) * U
    const y = SUELO - h
    g += r(x, y, w, h, color)
    if (n() > 0.6) g += r(x + Math.floor(w / U / 2) * U, y - 2 * U, U, 2 * U, color)
    if (luz !== null)
      for (let wy = y + U; wy < SUELO - 2 * U; wy += 3 * U)
        for (let wx = x + U; wx < x + w - U; wx += 2 * U) {
          const k = n()
          if (k > 0.82) g += r(wx, wy, U, U, luz, k > 0.985 ? titila(3 + k * 4) : '')
        }
    x += w + (n() > 0.7 ? U : 0)
  }
  return g
}
/** Un disco hecho de escalones. */
const disco = (cx: number, cy: number, radio: number, fill: string): string => {
  let g = ''
  for (let y = -radio; y < radio; y += U) {
    const w = Math.round(Math.sqrt(radio * radio - (y + U / 2) ** 2) / U) * U
    g += r(cx - w, cy + y, w * 2, U, fill)
  }
  return g
}
const lluvia = (color: string): string => {
  const n = azar(77)
  let g = ''
  for (let x = DESDE; x < HASTA; x += 25) {
    const y = Math.floor(n() * 36) * U - 40
    g += r(x + Math.floor(n() * 4) * U, y, 1.5, 9, color) + r(x + Math.floor(n() * 4) * U, y - 180, 1.5, 9, color)
  }
  return `<g opacity="0.3">${g}<animateTransform attributeName="transform" type="translate" from="0 0" to="0 180" dur="1.6s" repeatCount="indefinite"/></g>`
}

const ciudad = (hora: Hora, p: Paleta, esLluvia: boolean, esSynth = false): string => {
  const ancho = HASTA - DESDE
  const esNoche = hora === 'night'
  const n = azar(11)
  let g = r(DESDE, -60, ancho, 260, p.sky)
  // El horizonte se aclara de a franjas.
  const brillo = esSynth ? '#F43F8E' : mezcla(p.sky, esNoche ? p.lamp : p.orb, 0.6)
  ;[50, 80, 105, 122].forEach((y, i) => (g += r(DESDE, y, ancho, SUELO - y, mezcla(p.sky, brillo, 0.1 * (i + 1) * (esSynth ? 1.6 : 1)))))
  if (esNoche)
    for (let i = 0; i < 60; i++) {
      const x = DESDE + Math.floor((n() * ancho) / U) * U
      g += r(x, -40 + Math.floor(n() * 18) * U, 3, 3, p.star, i % 4 === 0 ? titila(2.5 + n() * 3) : '')
    }
  if (esSynth) {
    g += disco(100, 80, 85, p.orb)
    ;[40, 58, 74, 88].forEach((y, i) => (g += r(10, y, 180, 2 + i, '#7A1F7E')))
  } else g += disco(190, -8, 15, p.orb)
  g += edificios(5, mezcla(p.bld, p.sky, 0.55), 105, null)
  g += edificios(29, p.bld, 75, hora === 'day' ? null : p.lamp)
  g += r(DESDE, SUELO, ancho, 80, p.floor) + r(DESDE, SUELO, ancho, 2, mezcla(p.floor, p.lamp, 0.45))
  if (esSynth) {
    for (let x = -40; x <= 40; x++) g += `<path d="M${100 + x * 14} ${SUELO}L${100 + x * 44} 200" stroke="#E879F9" stroke-width="0.8" opacity="0.5"/>`
    ;[145, 154, 167].forEach(y => (g += r(DESDE, y, ancho, 1, '#E879F9')))
  } else {
    // Reflejos en el piso mojado (o vetas del suelo, de día).
    const reflejo = mezcla(p.floor, hora === 'day' ? p.bld : p.lamp, hora === 'day' ? 0.35 : 0.3)
    for (let i = 0; i < 90; i++) {
      const w = (1 + Math.floor(n() * 5)) * U
      g += r(DESDE + Math.floor((n() * ancho) / U) * U, SUELO + 7 + Math.floor(n() * 8) * U, w, 2, reflejo)
    }
  }
  if (esLluvia) g += lluvia(p.star)
  return g
}

const horaDe = (modo: string, hora: number): Hora =>
  modo === 'night' || modo === 'day' ? modo : hora >= 20 || hora < 7 ? 'night' : hora >= 18 || hora < 9 ? 'dusk' : 'day'
/** El cordón de la vereda, donde se para el Clawd en vivo: mismo suelo y mismo borde que la escena. */
export const piso = (modo: string, hora: number, tema: string): { base: string; borde: string } | undefined => {
  if (modo === 'none') return undefined
  const p = modo === 'synthwave' ? SYNTH : (PALETAS[tema] ?? PALETAS.neon!)[horaDe(modo, hora)]
  return { base: p.floor, borde: mezcla(p.floor, p.lamp, 0.45) }
}
/** Un SVG del generador (96 por 48), llevado al tamaño y al lugar de la mascota en la escena. */
export const deClawd = (svg: string): string => {
  const abre = svg.indexOf('>') + 1
  return `${svg.slice(0, abre)}<g transform="translate(6 54) scale(2)">${svg.slice(abre, svg.lastIndexOf('</svg>'))}</g></svg>`
}

const listas = new Map<string, string>()
/** El fondo para un modo del selector ("auto" sigue la hora), en el tema del panel. */
export const fondo = (modo: string, hora: number, tema: string): string => {
  if (modo === 'none') return ''
  const cual = horaDe(modo, hora)
  const id = modo === 'synthwave' ? modo : `${tema}:${cual}`
  let g = listas.get(id)
  if (g === undefined) {
    g =
      modo === 'synthwave'
        ? ciudad('night', SYNTH, false, true)
        : ciudad(cual, (PALETAS[tema] ?? PALETAS.neon!)[cual], tema === 'neon' && cual === 'night')
    listas.set(id, g)
  }
  return g
}

/**
 * La mascota sobre su fondo. Lo que queda fuera del recuadro también se ve si hay lugar: por eso el dibujo se centra
 * (`meet`) en vez de recortarse, y se declara ancho para que la app lo estire hasta donde llegue el panel.
 */
export const conFondo = (sprite: string, atras: string, alto: number): string => {
  const abre = sprite.indexOf('>', sprite.indexOf('<svg')) + 1
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -40 240 212" width="1600" height="${alto}" preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges">` +
    atras +
    (sprite === '' ? '</svg>' : sprite.slice(abre))
  )
}

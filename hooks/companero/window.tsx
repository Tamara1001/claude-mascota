import { atom, read, update } from 'claude-code'
import type { EngineInterface, On } from 'claude-code'

import type { Everyone, Look, Shown } from '../../types'
import { forgetLook, saveLook, wearOn, wornNow } from './closet'
import { CREWS } from './crews'
import { BLUE, body, CLAY, eyes, GOLD, GREEN, INK, LEFT, legs, paint, pick, r, RED, stub } from './pixels'
import type { Part } from './pixels'
import { ownHat, worn } from './minis'
import { nombre } from './nombres'
import { tenirSvg } from './tintes'
import { dress, sew, WARDROBE } from './wardrobe'

/**
 * His wardrobe, a pane beside the chat: the whole team as it is now, and under that everything there is to put on, for all
 * of them or for the one who is selected.
 */

const PANE = 'mascota-ropero'
/** El tema del panel de la mascota, que también tiñe el ropero. */
const theme = atom({ plugin: 'mascota', key: 'theme' } as const, 'neon', { shape: 'm-3' })
/** El que se está dibujando: se fija justo antes de armar las imágenes, que se arman sin esperar nada. */
let tema = 'neon'
/** Opens it. Open already, it only comes to the front. */
export async function openWardrobe($: EngineInterface): Promise<void> {
  await $.ui.open({ id: PANE, title: 'Ropero de Clawd', columns: 72 })
}

// ---- What they have on ----

const NOBODY: Everyone = { him: {}, minis: [{}, {}, {}, {}, {}] }
const saved = atom({ plugin: 'mascota', key: 'favourites' } as const, [] as readonly Everyone[])
/** Has them wear something else, worked out from what they have on by then and not from what was drawn. */
async function change($: EngineInterface, how: (now: Everyone) => Everyone): Promise<void> {
  await wearOn($, how(await wornNow($)))
}

type Slot = keyof Look
/** Every single thing by slot, in the order it hangs in. */
export const RACKS: { readonly [slot in Slot]-?: { readonly [id: string]: { readonly name: string } } } = WARDROBE
const SLOTS = ['hat', 'clothes', 'accessory'] as const
/** What there is of a look. Something kept by another version may not be there any more. */
const partsOf = (look: Look): { slot: Slot; id: string; name: string }[] =>
  SLOTS.flatMap(slot => {
    const id = look[slot] ?? ''
    const thing = Object.hasOwn(RACKS[slot], id) ? RACKS[slot][id] : undefined

    return thing === undefined ? [] : [{ slot, id, name: nombre(slot, id, thing.name) }]
  })
const namesOf = (look: Look): string[] => partsOf(look).map(({ name }) => name)
/** The same for two that are the same, whatever order they were put on in. */
const idOf = (look: Look): string => SLOTS.map(slot => look[slot] ?? '').join('.')
const idOfAll = ({ him, minis }: Everyone): string => [him, ...minis].map(idOf).join('/')
const NOTHING = idOf({})

/** Who is being dressed: him, or the mini with this number, from 1. */
const lookOf = ({ him, minis }: Everyone, who: number): Look => (who === 0 ? him : (minis[who - 1] ?? {}))
const SEATS = [0, 1, 2, 3, 4, 5]
const titleOf = (who: number): string => (who === 0 ? 'Clawd' : `Mini ${who}`)
const withLook = ({ him, minis }: Everyone, who: number, look: Look): Everyone => {
  const [a, b, c, d, e] = minis.map((one, i) => (i === who - 1 ? look : one))

  return { him: who === 0 ? look : him, minis: [a ?? {}, b ?? {}, c ?? {}, d ?? {}, e ?? {}] }
}
/** A look with this in its slot instead of what was there, or without it if it is what was there. */
const withThis = (look: Look, slot: Slot, id: string): Look => {
  const { [slot]: before, ...rest } = look

  return before === id ? rest : { ...rest, [slot]: id }
}

// ---- Their pictures ----

/** Him, standing, with this on. */
const standing = (look: Look): readonly Part[] => {
  Object.assign(paint, { parts: [], origin: LEFT, drop: 0, isBlinking: false, window: undefined, into: 1, lean: 0, shrug: 0, turned: 0 })
  dress(look)
  legs(12, 44)
  stub(8, 36)
  stub(35, 36, true)
  body(12, 28)
  eyes(16, 32, 'open', 14)
  sew()
  dress()

  return paint.parts
}
/** Where the middle of his feet is in what is drawn of him, and how far around that anything of his can be. */
const [FEET_X, FEET_Y, REACH, TALL] = [36, 48, 26, 40]
/** Someone, drawn around the middle of the feet, and how far he goes to either side and up. */
type Figure = { shapes: string; wide: number; high: number }

/**
 * What was drawn, in as few shapes as there are: one for each color, of only what shows of it. Everything is drawn in halves
 * of his pixels, so that is what it is worked out in.
 */
const figureOf = (parts: readonly Part[], feet = FEET_X): Figure => {
  const [across, down] = [REACH * 4, TALL * 2]
  const inks = ['']
  const dots = new Uint8Array(across * down)
  for (const [x, y, w, h, color] of parts) {
    let ink = inks.indexOf(color)
    if (ink === -1) ink = inks.push(color) - 1
    const [left, top] = [(x - feet + REACH) * 2, (y - FEET_Y + TALL) * 2]
    const [from, to, end] = [Math.max(0, left), Math.min(across, left + w * 2), Math.min(down, top + h * 2)]
    if (from < to) for (let j = Math.max(0, top); j < end; j++) dots.fill(ink, j * across + from, j * across + to)
  }
  const shapes = inks.map(() => '')
  // The same run in one row after another is one piece. Each is known by its two ends and its color, and has the row it began in.
  let above = new Map<number, number>()
  for (let j = 0; j <= down; j++) {
    const here = new Map<number, number>()
    for (let i = 0, end = 0; j < down && i < across; i = end) {
      const ink = dots[j * across + i] ?? 0
      for (end = i + 1; end < across && dots[j * across + end] === ink; ) end += 1
      const run = (i * 256 + end) * 256 + ink
      if (ink > 0) here.set(run, above.get(run) ?? j)
    }
    above.forEach((from, run) => {
      const [left, wide] = [run >> 16, ((run >> 8) & 255) - (run >> 16)]
      if (!here.has(run)) shapes[run & 255] += `M${left - REACH * 2} ${from - TALL * 2}h${wide}v${j - from}h-${wide}z`
    })
    above = here
  }

  return {
    shapes: shapes.map((shape, ink) => (shape === '' ? '' : `<path fill="${inks[ink]}" d="${shape}"/>`)).join(''),
    wide: Math.max(...parts.map(([x, , w]) => Math.max(feet - x, x + w - feet))),
    high: Math.max(...parts.map(([, y]) => FEET_Y - y)),
  }
}

/** Everyone in every look, worked out the first time it is shown. */
const drawn = new Map<string, Figure>()
const MOST_DRAWN = 600
const once = (key: string, draw: () => Figure): Figure => {
  const before = drawn.get(key)
  if (before !== undefined) return before
  if (drawn.size >= MOST_DRAWN) drawn.clear()
  const figure = draw()
  drawn.set(key, figure)

  return figure
}
const himIn = (look: Look): Figure => once(idOf(look), () => figureOf(standing(look)))
/** A mini, standing, at its real size. */
const miniIn = (look: Look, who: number): Figure =>
  once(`mini/${idOf(look) === NOTHING ? who : idOf(look)}`, () => {
    Object.assign(paint, { parts: [], origin: 0, drop: 0, isBlinking: false, window: undefined, into: 1, lean: 0, shrug: 0, turned: 0 })
    const has = worn(look)
    ;[2, 4, 9, 11].forEach(x => r(x, 45, 1, 3, CLAY))
    ;[0, 12].forEach(x => {
      r(x, 41, 2, 2, CLAY)
      has?.arm(x, 41, x > 0)
    })
    r(1, 37, 12, 9, CLAY)
    if (has === undefined) ownHat(1, 37, pick([GOLD, GREEN, BLUE, RED, '#ee8fb4'], who - 1))
    else has.body(1, 37, 46)
    has?.face(4, 39)
    ;[4, 11].forEach(x => r(x, 39, 1, 2, INK))

    return figureOf(paint.parts, 7)
  })

type Picture = { source: string; width: number; height: number }
/** Part of a drawing, in his pixels from the middle of his feet, and how large each of those is on the screen. */
type View = readonly [x: number, y: number, w: number, h: number]
const svgOf = (shapes: string, [x, y, w, h]: View, size: number): Picture => ({
  source: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[x, y, w, h].map(n => Math.round(n * 200) / 100).join(' ')}" shape-rendering="crispEdges">${tenirSvg(tema, shapes)}</svg>`,
  width: Math.round(w * size),
  height: Math.round(h * size),
})
/** His hats need his head, his clothes the rest of him, and a whole look all of him. */
const HEAD: View = [-18, -31, 36, 24]
const REST: View = [-18, -21, 36, 21]
const ALL: View = [-18, -31.5, 36, 31.5]
/** On most screens each of his pixels then comes out as a whole number of theirs. */
const CARD_SIZE = 8 / 3
/** Whoever reaches out of a view is seen from this much further away, in a picture as large. */
const FURTHER = 4 / 3
/** One of them alone. A mini is shown at twice its size, so that it fills the same place, but for being a little taller. */
const alone = (who: number, look: Look, [x, top, w, down]: View, size: number): Picture => {
  const { shapes, wide, high } = who === 0 ? himIn(look) : miniIn(look, who)
  const [scale, more] = who === 0 ? [1, 0] : [2, 2]
  const [y, h] = [top - more, down + more]
  const by = (wide * scale > w / 2 || high * scale > -y ? FURTHER : 1) / scale

  return svgOf(shapes, [x * by, y * by, w * by, h * by], size / by)
}

/** All six: him, and his minis in front of him. */
const ROOM = 17
const PHOTO: View = [-44, -31.5, 88, 47.5]
const photoOf = ({ him, minis }: Everyone, size: number): Picture =>
  svgOf(`${himIn(him).shapes}${minis.map((look, i) => `<g transform="translate(${(i - 2) * ROOM * 2} 32)">${miniIn(look, i + 1).shapes}</g>`).join('')}`, PHOTO, size)

// ---- What hangs in it ----

const TABS = [
  ['favourites', 'Favoritos'],
  ['crews', 'Equipos'],
  ['sets', 'Conjuntos'],
  ['hat', 'Sombreros'],
  ['clothes', 'Ropa'],
  ['accessory', 'Accesorios'],
] as const
const PARTS = [
  ['everyone', 'Todos'],
  ['him', 'Solo Clawd'],
  ['minis', 'Solo los minis'],
] as const
const shown = atom({ plugin: 'mascota', key: 'window' } as const, { tab: 'crews', who: 0, part: 'everyone' } as Shown)

type Card = { key: string; name: string; isOn: boolean; picture: Picture; wear: (now: Everyone) => Everyone }
const crewCard = (key: string, name: string, crew: Everyone, now: Everyone, part: Shown['part'], size: number): Card => ({
  key,
  name,
  isOn: idOfAll(crew) === idOfAll(now),
  picture: photoOf(crew, size),
  wear: before => ({ him: part === 'minis' ? before.him : crew.him, minis: part === 'him' ? before.minis : crew.minis }),
})
/** What a saved look is called: the crew it is, or else what he has on. */
const nameOf = (everyone: Everyone): string =>
  Object.entries(CREWS).flatMap(([id, crew]) => (idOfAll(crew) === idOfAll(everyone) ? [nombre('crews', id, crew.name)] : []))[0] ?? (namesOf(everyone.him).slice(0, 2).join(', ') || 'Solo los minis')
/** Every different look in the crews for him or for a mini. A crew whose minis aren't all alike has its number on each. */
const setsFor = (who: number): { key: string; name: string; look: Look }[] => {
  const seen = new Set<string>()

  return Object.entries(CREWS).flatMap(([id, { name: original, him, minis }]) => {
    const name = nombre('crews', id, original)
    const looks = (who === 0 ? [him] : minis).filter(look => !seen.has(idOf(look)) && seen.add(idOf(look)))

    return looks.map((look, i) => ({ key: `set-${id}-${i}`, name: looks.length > 1 ? `${name} ${i + 1}` : name, look }))
  })
}
const cardsOf = (now: Everyone, favourites: readonly Everyone[], { tab, who, part }: Shown, photoSize: number): Card[] => {
  if (tab === 'favourites') return favourites.map(one => crewCard(`saved-${idOfAll(one)}`, nameOf(one), one, now, part, photoSize))
  if (tab === 'crews') return Object.entries(CREWS).map(([id, crew]) => crewCard(`crew-${id}`, nombre('crews', id, crew.name), crew, now, part, photoSize))
  const look = lookOf(now, who)
  if (tab === 'sets')
    return setsFor(who).map(({ key, name, look: set }) => ({
      key,
      name,
      isOn: idOf(set) === idOf(look),
      picture: alone(who, set, ALL, CARD_SIZE),
      wear: before => withLook(before, who, set),
    }))

  return Object.entries(RACKS[tab]).map(([id, { name }]) => ({
    key: `${tab}-${id}`,
    name: nombre(tab, id, name),
    isOn: look[tab] === id,
    picture: alone(who, { [tab]: id }, tab === 'hat' ? HEAD : REST, CARD_SIZE),
    wear: before => withLook(before, who, withThis(lookOf(before, who), tab, id)),
  }))
}

// ---- The window ----

/** How wide a card is at least, with one of them on it or all six, and what is between two cards, in columns. */
const [ONE, SIX, SIX_NARROW, GAP] = [12.4, 21.6, 15, 0.75]
/** As many cards as fit next to each other, and how wide that makes each. A hair less than all there is, so none is pushed off. */
const cardWidth = (columns: number, least: number): number => {
  const many = Math.max(1, Math.floor((columns + GAP) / (least + GAP)))

  return Math.min(least * 1.6, Math.floor(((columns + GAP) / many - GAP) * 100 - 1) / 100)
}
/** A long name goes on two lines, broken as near its middle as it can be. */
const linesOf = (name: string, width: number): string[] => {
  if (name.length <= width * 1.3) return [name]
  const middle = name.length / 2
  const at = [...name.matchAll(/ /g)].map(({ index }) => index).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0]

  return at === undefined ? [name] : [name.slice(0, at), name.slice(at + 1)]
}
/** Under this many columns the team stands in two rows, and the first tab is only its star. */
const NARROW = 65
const CLEAR = '#00000000'

/** Draws the window whenever it is open. */
/** The first Claude Code whose buttons can have pictures in them. An older one would draw nothing at all. */
const PICTURES = [2, 1, 337] as const
async function hasPictures($: EngineInterface): Promise<boolean> {
  const { base } = await $.session.version().catch(() => ({ base: undefined }))
  const [one = 0, two = 0, three = 0] = (/^\d+\.\d+\.\d+/.exec(base ?? '')?.[0] ?? '').split('.').map(Number)
  if (one === 0) return true
  const [major, minor, patch] = PICTURES

  return one !== major ? one > major : two !== minor ? two > minor : three >= patch
}

export function hangWardrobe(on: On): void {
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const now = await wornNow($)
    const favourites = await read($, saved)
    const view = await read($, shown)
    const temaElegido = await read($, theme)
    const { tab, who, part } = view
    const show = (next: Partial<Shown>) => () => update($, shown, before => ({ ...before, ...next }))
    const look = lookOf(now, who)
    const names = namesOf(look).join(', ') || 'sin nada puesto'
    const isAnyoneDressed = [now.him, ...now.minis].some(one => idOf(one) !== NOTHING)
    const isSaved = favourites.some(one => idOfAll(one) === idOfAll(now))
    const undress = `Desvestir a ${who === 0 ? 'Clawd' : `mini ${who}`}`
    const star = isSaved ? '★ Quitar de favoritos' : '☆ Guardar este look'
    const keepOrDrop = async (): Promise<void> => (isSaved ? forgetLook($, now) : saveLook($, now))
    const columns = e.props.bodyColumns
    const isNarrow = columns < NARROW
    tema = temaElegido
    const cards = cardsOf(now, favourites, view, isNarrow ? 4 / 3 : 2)
    const isForAll = tab === 'favourites' || tab === 'crews'
    const none = 'Todavía no hay. Vestilos y tocá ☆ Guardar este look.'

    // They aren't drawn anywhere else, so there it is only lists.
    if (e.surface !== 'desktop' || !(await hasPictures($))) {
      const { Box, Button, Text } = $.ui.resolve(e)
      const mark = (name: string, isOn: boolean): string => (isOn ? `${name} (puesto)` : name)

      return (
        <Box flexDirection="column">
          <Box flexWrap="wrap" columnGap={2}>
            {SEATS.map(one => (
              <Button key={`who-${one}`} plain label={mark(titleOf(one), one === who)} onPress={show({ who: one })} />
            ))}
          </Box>
          <Text>
            {titleOf(who)}: {names}
          </Text>
          {isAnyoneDressed && <Button key="star" plain label={star} onPress={keepOrDrop} />}
          {idOf(look) !== NOTHING && <Button key="undress" plain label={undress} onPress={() => change($, before => withLook(before, who, {}))} />}
          {isAnyoneDressed && <Button key="undress-all" plain label="Desvestir a todos" onPress={() => wearOn($, NOBODY)} />}
          <Box flexWrap="wrap" columnGap={2} marginTop={1}>
            {TABS.map(([id, title]) => (
              <Button key={`tab-${id}`} plain label={mark(title, id === tab)} onPress={show({ tab: id })} />
            ))}
          </Box>
          {isForAll && (
            <Box flexWrap="wrap" columnGap={2}>
              {PARTS.map(([id, title]) => (
                <Button key={`for-${id}`} plain label={mark(title, id === part)} onPress={show({ part: id })} />
              ))}
            </Box>
          )}
          <Box flexDirection="column" marginTop={1}>
            {cards.length === 0 && <Text dimColor>{none}</Text>}
            {cards.map(({ key, name, isOn, wear }) => (
              <Button key={key} plain label={mark(name, isOn)} onPress={() => change($, wear)} />
            ))}
          </Box>
        </Box>
      )
    }

    tema = temaElegido
    const { Box, Button, Svg, Text } = $.ui.resolve(e)
    if (e.props.placement === 'widget') {
      return (
        <Box flexDirection="column" alignItems="center">
          <Svg {...photoOf(now, 2)} alt="Clawd y sus minis" />
        </Box>
      )
    }

    const size = isNarrow ? 3 : 4
    const width = cardWidth(columns, isForAll ? (isNarrow ? SIX_NARROW : SIX) : ONE)
    const person = (one: number) => {
      const wears = lookOf(now, one)

      return (
        <Button
          key={`who-${one}`}
          plain
          label={`${titleOf(one)}, ${namesOf(wears).join(', ') || 'sin nada puesto'}${one === who ? ', se está vistiendo' : ''}`}
          onPress={show({ who: one })}
        >
          <Box flexDirection="column" alignItems="center">
            <Svg {...(one === 0 ? alone(0, wears, [-22, -31.5, 44, 31.5], size) : alone(one, wears, ALL, size / 2))} alt="" />
            <Box width={one === 0 ? 8 : 4} height={0.1} marginTop={0.8} backgroundColor={one === who ? 'claude' : CLEAR} />
          </Box>
        </Button>
      )
    }

    return (
      <Box flexDirection="column">
        <Box flexWrap="wrap" justifyContent="center" alignItems="flex-end" rowGap={0.5}>
          {person(0)}
          <Box flexWrap="wrap" justifyContent="center" alignItems="flex-end">{SEATS.slice(1).map(person)}</Box>
        </Box>
        <Box marginTop={1} justifyContent="center">
          <Text>
            <Text weight="medium">{titleOf(who)}</Text>
            <Text dimColor>{`  ${names}`}</Text>
          </Text>
        </Box>
        <Box marginTop={0.5} minHeight={isNarrow ? 2.4 : 1.2} flexWrap="wrap" justifyContent="center" alignItems="flex-start" columnGap={1.5} rowGap={0.4}>
          {isAnyoneDressed && <Button key="star" plain dimColor label={star} onPress={keepOrDrop} />}
          {isAnyoneDressed && (
            <Box flexWrap="wrap" justifyContent="center" columnGap={1.5} rowGap={0.4}>
              {idOf(look) !== NOTHING && <Button key="undress" plain dimColor label={undress} onPress={() => change($, before => withLook(before, who, {}))} />}
              <Button key="undress-all" plain dimColor label="Desvestir a todos" onPress={() => wearOn($, NOBODY)} />
            </Box>
          )}
        </Box>
        <Box marginTop={1.5} marginBottom={1.5} flexWrap="wrap" justifyContent="center" gap={0.25}>
          {TABS.map(([id, title]) => (
            <Button key={`tab-${id}`} plain label={id === tab ? `${title}, a la vista` : title} onPress={show({ tab: id })}>
              <Box flexDirection="column" paddingX={isNarrow ? 0.9 : 1.25} paddingTop={0.6}>
                <Text dimColor={id !== tab} weight="medium">
                  {isNarrow && id === 'favourites' ? '★' : title}
                </Text>
                <Box height={0.1} marginTop={0.6} backgroundColor={id === tab ? 'claude' : CLEAR} />
              </Box>
            </Button>
          ))}
        </Box>
        {isForAll && cards.length > 0 && (
          <Box marginBottom={1} justifyContent="center" gap={0.5}>
            {PARTS.map(([id, title]) => (
              <Button key={`for-${id}`} plain label={id === part ? `${title}, elegido` : title} onPress={show({ part: id })}>
                <Text size="footnote" dimColor={id !== part} weight={id === part ? 'medium' : 'regular'}>
                  {title}
                </Text>
              </Button>
            ))}
          </Box>
        )}
        {cards.length === 0 && (
          <Box justifyContent="center">
            <Text dimColor>{none}</Text>
          </Box>
        )}
        <Box flexWrap="wrap" gap={GAP}>
          {cards.map(({ key, name, isOn, picture, wear }) => (
            <Button key={key} plain label={isOn ? `${name}, puesto` : name} onPress={() => change($, wear)}>
              <Box width={width} flexDirection="column" alignItems="center" borderStyle="round" borderColor={isOn ? 'claude' : CLEAR} paddingX={0} paddingTop={0.8} paddingBottom={0.6}>
                <Svg {...picture} alt="" />
                <Box flexDirection="column" alignItems="center" marginTop={0.6}>
                  {linesOf(name, width).map(line => (
                    <Text size="caption" dimColor={!isOn} wrap="truncate-end">
                      {line}
                    </Text>
                  ))}
                </Box>
              </Box>
            </Button>
          ))}
        </Box>
      </Box>
    )
  })
}

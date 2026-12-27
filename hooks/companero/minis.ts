import type { Look } from '../../types'
import { ACCESSORIES, CLOTHES, HATS, lineAround, lined, picture, sleeve } from './costumes'
import { drawnBy, dressed, LINE, onMini, PAPER, put, r, within } from './pixels'

/**
 * How a mini wears his things. It is half his size, so they are drawn half as big, and what would be too fine to make out
 * then has a simpler picture here, a letter for each of a mini's own pixels.
 */

/** How far under the top of its head its collar is. */
const COLLAR = 5
/** What it is wearing, a piece at a time, each right after the part of it that goes under. */
export type Worn = {
  /** A sleeve on what shows of an arm, a pixel wide, from `x` on. */
  arm: (x: number, y: number, isRight: boolean) => void
  /** The rest of that sleeve if the arm is up: from under it down to its shoulder. */
  side: (x: number, from: number, shoulder: number, isRight: boolean) => void
  /** All that is on its body and its head, by its left side, the top of its head and its hem. */
  body: (x: number, top: number, hem: number) => void
  /** What is on its face, by the left one of its eyes, just before they go over it. */
  face: (eye: number, y: number) => void
}

// ---- Its own pictures ----

type Small = (x: number, y: number) => void
/** A hat, 14 across with the middle of the head in the middle. Its last `low` rows are over the forehead or down the sides. */
const hat = (low: number, ...rows: readonly string[]): Small => {
  const draw = picture(...rows)

  return (x, top) => draw(x - 1, top + low - rows.length)
}
/** Clothes, 12 across, from its collar down. The last two rows only show as it stretches up to shrug. */
const clothes = (...rows: readonly string[]): Small => {
  const draw = picture(...rows)

  return (x, top) => draw(x, top + COLLAR)
}

const SMALL_HATS: Readonly<Record<string, Small>> = {
  santa: hat(1, '.......rrr....', '.....rrrrrr...', '....rrrrr.ww..', '....rrrrr.ww..', '..wwwwwwwwww..'),
}
const SUIT = clothes('nnnWWWWWWnnn', 'nnnnWrrWnnnn', 'nnnnnrrnnnnn', 'nnnnnrrnnnnn', 'nnnnnnnnnnnn', 'nnnnnnnnnnnn')
const OPEN_SUIT = clothes('nnnWWWWWWnnn', 'nnnnWWWWnnnn', 'nnnnnWWnnnnn', 'nnnnnnnnnnnn', 'nnnnnnnnnnnn', 'nnnnnnnnnnnn')
const SMALL_SLEEVES = { suit: sleeve('n') }
const SMALL_CLOTHES: Readonly<Record<string, Small>> = {
  suit: (x, top) => (dressed.isTied === true ? OPEN_SUIT : SUIT)(x, top),
  hivis: clothes('LLyLxxxxLyLL', 'LLyLLLLLLyLL', 'yyyyyyyyyyyy', 'LLyLLLLLLyLL', 'LLyLLLLLLyLL', 'LLyLLLLLLyLL'),
  sheriff: clothes('TTThhhhTToTT', 'TTThhhhToooT', 'TTThhhhToToT', 'TTThhhhTTTTT', 'TTThhhhTTTTT', 'TTThhhhTTTTT'),
  hawaii: clothes('qqqqxxxxqqqq', 'qWqqqqqqqoqq', 'qqqqoqqqqqqq', 'qqqqqqqWqqqq', 'qqqqqqqqqqqq', 'qqWqqqqqqoqq'),
  breton: clothes('WWWWWWWWWWWW', 'nnnnnnnnnnnn', 'WWWWWWWWWWWW', 'nnnnnnnnnnnn', 'WWWWWWWWWWWW', 'nnnnnnnnnnnn'),
  christmas: clothes('rrrrrrrrrrrr', 'WrWrWrWrWrWr', 'rrrrrrrrrrrr', 'gggggggggggg', 'rrrrrrrrrrrr', 'rrrrrrrrrrrr'),
  football: clothes('uuuuxxxxuuuu', 'uuuWuWWWuuuu', 'uuuWuWuWuuuu', 'uuuWuWWWuuuu', 'uuuuuuuuuuuu', 'uuuuuuuuuuuu'),
  pyjamas: clothes(...Array<string>(6).fill('bpbpbppbpbpb')),
}
type SmallThing = { body?: Small; face?: Small }
/** Wings at its sides, spelled out as the left one is, in halves of a pixel: there is only room for 3 between it and its laptop. */
const wings = (...rows: readonly string[]): Small => {
  const [left, right] = [picture(...rows), picture(...rows.map(row => [...row].reverse().join('')))]

  return (x, top) =>
    onMini(x, top, () => {
      left(-(rows[0]?.length ?? 0), 0)
      right(24, 0)
    })
}
/** Something in the middle of its face, by its left eye. */
const nose = (...rows: readonly string[]): Small => {
  const draw = picture(...rows)

  return (eye, y) => draw(eye + 4 - (rows[0]?.length ?? 0) / 2, y + 1)
}
const SMALL_ACCESSORIES: Readonly<Record<string, SmallThing>> = {
  wings: { body: wings('ww...', 'wwww.', 'wwwww', '.wwww', '.wwww', '..www') },
  bat: { body: wings('v.....', 'vv..vv', 'vvvvvv', 'vvvvvv', 'vvvvvv', 'v.vv.v', '..v..v') },
  redNose: { face: nose('rr', 'rr') },
}

// ---- Wearing it ----

/** Something of this name, if there is any: what was kept or sent may come from another version. */
const find = <T,>(list: Readonly<Record<string, T>>, key: string | undefined): T | undefined => (key !== undefined && Object.hasOwn(list, key) ? list[key] : undefined)
/** What a mini wears for a look, or nothing at all if there is nothing in it. */
export const worn = (look: Look = {}): Worn | undefined => {
  const [hatOf, smallHat] = [find(HATS, look.hat), find(SMALL_HATS, look.hat)]
  const [clothesOf, smallClothes] = [find(CLOTHES, look.clothes), find(SMALL_CLOTHES, look.clothes)]
  const [thing, smallThing] = [find(ACCESSORIES, look.accessory), find(SMALL_ACCESSORIES, look.accessory)]
  if ([hatOf, smallHat, clothesOf, smallClothes, thing, smallThing].every(one => one === undefined)) return undefined
  const arm = clothesOf?.arm ?? find(SMALL_SLEEVES, look.clothes)
  const line = lineAround(look.accessory, look.clothes, look.hat)

  return {
    arm: (x, y, isRight) => onMini(isRight ? x - 0.5 : x - 1, y, () => arm?.(0, 0, isRight)),
    side: (x, from, shoulder, isRight) => {
      if (arm === undefined || from >= shoulder) return
      // The color most of it has, and the thin edge of white on the outside.
      const [, , , , color = LINE] = drawnBy(() => arm(0, 0, isRight)).findLast(([, , w, h]) => w === 3 && h >= 3) ?? []
      const long = shoulder - from
      put(x, from, 1, long, color === PAPER ? LINE : color)
      if (color === PAPER) put(isRight ? x : x + 0.5, from - 0.5, 0.5, long + 0.5, PAPER)
    },
    body: (x, top, hem) => {
      const tall = (hem - top) * 2
      // It may be a picture on his screen, and he has a neck of his own.
      const { isTied = false } = dressed
      dressed.isTied = thing?.isTied === true
      if (smallClothes !== undefined) within(x, top, x + 12, hem, () => smallClothes(x, top))
      else onMini(x, top, () => clothesOf?.body(0, 0, tall))
      dressed.isTied = isTied
      if (smallThing !== undefined) smallThing.body?.(x, top)
      else onMini(x, top, () => lined(() => thing?.body?.(0, 0, tall), line))
      if (smallHat !== undefined) smallHat(x, top)
      else onMini(x, top, () => hatOf?.draw(0, 0, 0))
      onMini(x, top, () => thing?.over?.(0, 0, 8))
    },
    face: (eye, y) => {
      if (smallThing !== undefined) smallThing.face?.(eye, y)
      else onMini(eye, y, () => lined(() => thing?.face?.(0, 0, 14), line))
    },
  }
}
/** The little hat of one with nothing on, in the color of its bar. */
export const ownHat = (x: number, top: number, color: string): void => {
  r(x + 4, top - 4, 4, 2, color)
  r(x + 2, top - 2, 8, 2, color)
}

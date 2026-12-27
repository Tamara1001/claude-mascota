import { arrive } from './arrivals'
import type { Act, Cut, Look, ScreenAct } from '../../types'
import { callDrops, compacting, gaveOut, goesOff, goodnight, leftOn, nightcap, NOTICED, ROUND, signal, signalRest, TRY, trying } from './cases'
import type { LeftOn, Press } from './cases'
import { isIn } from './idles'
import { IDLES } from './pasatiempos'
import { attends, flying, heldPage, hisFace, holdsAt, isHolding, stage } from './mail'
import type { Known, Plane, Reading, Show, Staged } from './mail'
import { ownHat, worn } from './minis'
import { BLUE, body, CLAY, clicked, dressed, ease, eyes, GOLD, GRAY, GREEN, HAND, hand, HEIGHT, HELPER_WIDTH, INK, INSET, keys, LEFT, legs, LINE, MINT, paint, PALE, PAPER, pick, put, r, RED, stamp, stub, times, WIDTH, within } from './pixels'
import type { Look as Eyes, Part } from './pixels'
import { PAGE } from './tintes'
import { dress, sew } from './wardrobe'

export { COMPUTERS, HEIGHT, HELPER_WIDTH, MOST_HELPERS, PER_COLUMN, PER_ROW, WIDTH } from './pixels'
export type { Part } from './pixels'
export type Scene = Act | 'sleep'

// ---- What the screens show ----

type Screen = (x: number, y: number, w: number, h: number, t: number, crew: Crew, pause?: number) => void

const rowsIn = (h: number): number => Math.floor((h - 1) / 4)

const BLACK = '#0c0c0c'
const TERM_GREEN = '#5fd38a'
const TERM_GRAY = '#8b9691'
/** How long each word is, line by line. */
type Lines = readonly [readonly number[], ...(readonly number[])[]]
const COMMANDS: Lines = [[3, 4, 6], [4, 2, 7], [3, 3, 3, 5], [5, 8]]
const OUTPUT: Lines = [[4, 7, 3, 6], [2, 5, 9, 4], [6, 3, 5], [3, 8, 2, 7], [5, 4, 4, 8], [2, 11, 3], [7, 5, 6]]

/** A line of words, cut where the room ends; the first in its own color. Answers where the next would start. */
const words = (x: number, y: number, room: number, lengths: readonly number[], first: string, rest: string): number => {
  let at = 0
  lengths.forEach((length, i) => {
    if (at < room) r(x + at, y, Math.min(length, room - at), 2, i === 0 ? first : rest)
    at += length + 1
  })

  return x + Math.max(0, Math.min(at, room))
}
/** The `>` a command is typed after. */
const prompt = (x: number, y: number): void => {
  r(x, y - 1, 1, 1, TERM_GREEN)
  r(x + 1, y, 1, 1, TERM_GREEN)
  r(x, y + 1, 1, 1, TERM_GREEN)
}

/** One line of a batch that he presses into one, at the very top: a command, and what it printed. */
const batchLine = (n: number, line: number, x: number, room: number): void => {
  if (line > 0) return void words(x, 0, room, pick(OUTPUT, n * 3 + line), line === 3 ? TERM_GREEN : (n + line) % 3 === 0 ? GOLD : TERM_GRAY, TERM_GRAY)
  prompt(x, 1)
  words(x + 4, 0, room - 4, pick(COMMANDS, n), PAPER, PAPER)
}

/**
 * An agent at work beside him: its number, how long it has been there, where it stands, and how long ago it finished,
 * or how it was `cut` short instead.
 * On the move, `drop` is how far down it is behind the message box and `stride` which feet are up. `reads` is there while
 * it has a message, which comes before anything else. `look` is which of the five looks it goes by, and `wears` what it has on.
 */
export type Helper = { look?: number; wears?: Look; id: number; age: number; place: number; leaving?: number; cut?: Cut; isHidden?: boolean; drop?: number; stride?: number; isBlinking?: boolean; reads?: Reading }
const HATS = [GOLD, GREEN, BLUE, RED, '#ee8fb4', MINT, '#a89af0', PALE] as const
const hatOf = (id: number): string => pick(HATS, id)
/** What an agent is told by: its color, and what its mini has on. */
const knownBy = ({ helpers }: Crew, id: number): Known => ({ color: hatOf(id), worn: worn(helpers.find(one => one.id === id)?.wears) })
/** Whether its work has already come to nothing. When several do at once, some only get to it a moment later. */
const isCut = ({ cut, leaving = -1, reads }: Helper): boolean => cut !== undefined && leaving >= 0 && reads === undefined

/** Whether a waiting cursor is showing. */
const isLit = (t: number): boolean => t % 10 < 6

/**
 * A page of lines that never ends. `first` is the line at its top, and `short` how many pixels it still has to scroll
 * to get there, so it moves on to the next lines instead of starting over.
 */
const page = (x: number, y: number, w: number, rows: number, first: number, short: number, line: (i: number, top: number) => void): void =>
  within(x, y + 1, x + w, y + 1 + rows * 4, () =>
    times(rows + 1, j => {
      const i = first - Math.ceil(short / 4) + j
      line(i, y + 2 + (i - first) * 4 + short)
    }))
/** One look of a line giving way to the next, from left to right. `by` is how far across that has got, from 0 to 1. */
const sweep = (x: number, y: number, w: number, by: number, before: () => void, after: () => void): void => {
  const edge = x + Math.round(w * Math.max(0, Math.min(1, by)))
  within(x, y, edge, y + 4, after)
  within(edge, y, x + w, y + 4, before)
}

const SCREENS: Record<ScreenAct, Screen> = {
  /** A terminal: a command is typed at the prompt, then its output prints line by line. */
  command(x, y, w, h, t, _, pause) {
    r(x, y, w, h, BLACK)
    const rows = rowsIn(h)
    const p = t % 60
    const isTyping = p < 32
    // Each round adds five lines: the command, then four of output once Enter is pressed.
    const last = Math.floor(t / 60) * 5 + (isTyping ? 1 : 1 + Math.min(4, Math.floor((p - 32) / 4))) + 40

    times(rows, j => {
      const i = last - rows + j
      const top = y + 2 + j * 4
      const room = w - 4

      if (i % 5 !== 0) return words(x + 2, top, room, pick(OUTPUT, i), i % 5 === 4 ? TERM_GREEN : i % 3 === 0 ? GOLD : TERM_GRAY, TERM_GRAY)
      const isNow = i === last - 1
      const typed = isNow && isTyping ? Math.floor(p * 0.75) : room - 4
      prompt(x + 2, top)
      const end = words(x + 6, top, Math.min(room - 7, typed), pick(COMMANDS, i / 5), PAPER, PAPER)
      if (isNow && (pause === undefined ? p < 26 || p % 6 < 3 : isLit(pause))) r(typed > 0 ? end + 1 : end, top - 1, 2, 3, TERM_GREEN)
    })
  },
  /** A page filling with lines of writing. */
  reply(x, y, w, h, t, _, pause) {
    r(x, y, w, h, PAGE)
    const rows = rowsIn(h)
    const p = t % 12
    const last = Math.floor(t / 12) + 1 + rows * 5

    times(rows, j => {
      const i = last - rows + j
      const isNow = j === rows - 1
      const length = pick([0.5, 1, 0.9, 1, 0.6], i) * (w - 5)
      const typed = isNow ? Math.min(length, ((p + 1) * length) / 9) : length
      r(x + 2, y + 2 + j * 4, typed, 2, i % 5 === 0 ? CLAY : LINE)
      if (isNow && (pause === undefined || isLit(pause))) r(x + 3 + typed, y + 2 + j * 4, 1, 2, PAPER)
    })
  },
  /** An editor: one line is struck out and a new one typed in its place, then the next, on down an endless file. */
  code(x, y, w, h, t, _, pause) {
    r(x, y, w, h, '#26343c')
    const rows = rowsIn(h)
    const edits = Math.max(1, rows - 2)
    const round = Math.floor(t / 56)
    const p = t % 56
    // Once he has changed a line in every row, the file scrolls on to the next few.
    const first = round - (round % edits)
    const short = round > 0 && round === first ? Math.round(edits * 4 * Math.max(0, 1 - p / 5)) : 0

    page(x, y, w, rows, first, short, (i, top) => {
      const indent = pick([0, 3, 3, 6, 6, 3, 0, 3], i)
      const length = (w - 5 - indent) * pick([0.6, 0.8, 0.5, 0.75, 0.9, 0.6, 0.4, 0.8], i)
      const plain = (long: number): void => {
        r(x + 2 + indent, top, long * 0.35, 2, pick([BLUE, GOLD, MINT], i))
        r(x + 3 + indent + long * 0.35, top, long * 0.6, 2, PALE)
      }
      const marked = (long: number, back: string, ink: string): void => {
        r(x + 1, top - 1, w - 2, 4, back)
        r(x + 2 + indent, top, long, 2, ink)
      }
      const change = (by: number, before: () => void, after: () => void): void => sweep(x + 1, top - 1, w - 2, by, before, after)
      // A changed line keeps the length it was given.
      const rewritten = (): void => plain((length * 1.1 - 1) / 0.95)
      const struck = (): void => marked(length * Math.min(1, (23 - p) / 7), '#5a2a2e', '#e0676f')
      const typed = Math.max(0, Math.min(length * 1.1, (p - 23) * 1.2))

      if (i > round + 1 || i < 1) return plain(length)
      if (i <= round) return rewritten()
      if (p < 23) return change((p - 4) / 3, () => plain(length), struck)
      change(p < 50 ? (p - 22) / 3 : (55 - p) / 3, p < 50 ? struck : rewritten, () => marked(typed, '#1f4a3a', MINT))
      if (pause === undefined ? p < 46 : isLit(pause)) r(x + 3 + indent + typed, top, 1, 2, PAPER)
    })
  },
  /** A page being read, one highlighted line at a time. From its last line it scrolls on, until that line is the first. */
  read(x, y, w, h, t) {
    r(x, y, w, h, PAGE)
    const rows = rowsIn(h)
    const most = Math.max(1, rows - 1)
    const now = Math.floor(t / 7)
    const first = now - (now % most)
    const short = now > 0 && now === first ? Math.round(most * 4 * (1 - (t % 7) / 6)) : 0

    page(x, y, w, rows, first, short, (i, top) => {
      if (i === now) r(x + 1, top - 1, w - 2, 4, GOLD)
      r(x + 2, top, pick([0.9, 1, 0.7, 0.95, 0.5, 1, 0.8], i) * (w - 5), 2, i === now ? INK : LINE)
    })
  },
  /** A browser: an address bar, then a page that loads, and scrolls on to more that loads. */
  web(x, y, w, h, t) {
    const p = t % 60
    const round = Math.floor(t / 60)
    const rows = rowsIn(h - 14)
    const tall = h - 5
    const short = round > 0 ? Math.round(tall * Math.max(0, 1 - p / 9)) : 0
    const part = (top: number, n: number, loaded: number): void => {
      // Its picture comes down the first time, and after that rides in with the scrolling.
      within(x, top, x + w, top + 6 + (n > 0 ? 7 : Math.max(0, Math.min(7, (loaded - 8) * 2.4))), () => {
        r(x + 2, top + 6, w - 4, 7, BLUE)
        r(x + 4, top + 9, 6, 4, GREEN)
        r(x + w - 8, top + 7, 3, 3, GOLD)
      })
      times(rows, j => {
        if (loaded > 14 + j * 5) r(x + 2, top + 15 + j * 4, pick([1, 0.8, 0.95, 0.6], j + n) * (w - 5), 2, LINE)
      })
    }
    r(x, y, w, h, PAGE)
    within(x, y + 5, x + w, y + h, () => {
      if (short > 0) part(y + short - tall, round - 1, 60)
      part(y + short, round, p)
    })
    r(x, y, w, 4, PALE)
    r(x + 2, y + 1, w - 4, 2, PAPER)
    if (p < 30) r(x, y + 4, (w * p) / 30, 1, CLAY)
  },
  /** A bar for every agent, those with no room beside him too. In a very narrow window, a call with up to two instead. */
  team(x, y, w, h, t, crew) {
    const { helpers, room } = crew
    if (helpers.length === 0) return blank(x, y, w, h, t)
    r(x, y, w, h, INK)

    if (room > 0) {
      // One column of bars while they fit, then two, then three.
      const most = Math.floor((h - 1) / 4)
      const across = Math.min(3, Math.ceil(helpers.length / most))
      const down = Math.min(most, Math.ceil(helpers.length / across))
      const gap = Math.min(8, Math.floor((h - 1) / down))
      const thick = gap > 5 ? 3 : 2
      const wide = Math.floor((w - 3) / across)
      const first = y + Math.floor((h - down * gap + gap - thick) / 2)

      return helpers.slice(0, across * down).forEach((helper, i) => {
        const left = x + 2 + Math.floor(i / down) * wide
        const top = first + (i % down) * gap
        // The hat's color starts each bar, unless there are too many to leave room for it.
        const from = across === 1 ? 5 : across === 2 ? 3 : 0
        const long = wide - from - 1
        // It only fills when that helper has really finished.
        const soFar = Math.min(0.92, 1 - 1 / (1 + helper.age / 300))
        const filled = helper.cut === undefined ? soFar + (1 - soFar) * ease(helper.leaving ?? 0, 0, 5) : soFar
        const ink = isCut(helper) ? GRAY : hatOf(helper.id)
        if (from > 0) r(left, top, from - 2 + (across === 2 ? 1 : 0), thick, ink)
        r(left + from, top, long, thick, '#3a4742')
        r(left + from, top, Math.max(1, filled * long), thick, ink)
      })
    }
    const calls = helpers.slice(0, 2)
    const tile = Math.floor((w - 1 - calls.length) / calls.length)
    calls.forEach((helper, i) => {
      const { id, isBlinking } = helper
      const left = x + 1 + i * (tile + 1)
      if (isCut(helper)) return callDrops(left, y + 1, tile, h - 2, helper.cut === 'failed')
      const middle = left + Math.floor(tile / 2)
      // They keep their own rhythm: one rests while the other types.
      const p = t + i * 13
      const tap = p % 26 < 19 ? Math.floor(p / 2) % 2 : -1
      const top = y + Math.floor(h / 2) - 4 + (tap === 1 ? 1 : 0)
      const desk = y + Math.floor(h / 2) + 2
      const { color, worn: on } = knownBy(crew, id)
      r(left, y + 1, tile, h - 2, '#33443c')
      r(middle - 6, top, 12, desk + 5 - top, CLAY)
      if (on === undefined) ownHat(middle - 6, top, color)
      within(left, y + 1, left + tile, desk + 5, () => on?.body(middle - 6, top, desk + 5))
      on?.face(middle - 4, top + 2)
      if (isBlinking === true) {
        r(middle - 4, top + 3, 2, 1, INK)
        r(middle + 2, top + 3, 2, 1, INK)
      } else {
        r(middle - 4, top + 2, 1, 2, INK)
        r(middle + 3, top + 2, 1, 2, INK)
      }
      r(middle - 5, desk, 10, 5, PALE)
      r(middle - 1, desk + 2, 2, 1, CLAY)
      r(middle - 7, desk + 5, 14, 1, GRAY)
      r(middle - 7, desk + (tap === 0 ? 3 : 2), 2, 2, HAND)
      r(middle + 5, desk + (tap === 1 ? 3 : 2), 2, 2, HAND)
    })
  },
  stuck: signal,
}

/** What a screen was last showing, and how far along it was. */
export type Shown = { act: ScreenAct; t: number }
/**
 * Where each screen can stop with nothing left half done, from `t` on: a command that has answered, a line written to its
 * end, a new line of code in, a page that is not scrolling or loading. He gets there before he does something else, and
 * carries on from there.
 */
const RESTS: Record<ScreenAct, (t: number) => number> = {
  command: t => Math.ceil(t / 60) * 60,
  reply: t => Math.max(t, t - (t % 12) + 8),
  code: t => Math.max(t, t - (t % 56) + 46) + (t % 56 > 52 ? 102 - (t % 56) : 0),
  read: t => t - (t % 7) + 6,
  web: t => Math.max(t, t - (t % 60) + 30),
  team: t => t,
  stuck: signalRest,
}
export const restOf = ({ act, t }: Shown): number => RESTS[act](t)
/** Before anything has been written: a prompt waiting. */
const blank = (x: number, y: number, w: number, h: number, t: number): void => {
  r(x, y, w, h, BLACK)
  prompt(x + 2, y + 2)
  if (t % 10 < 5) r(x + 6, y + 1, 2, 3, TERM_GREEN)
}

// ---- Clawd ----

/**
 * How he sits at a computer: typing, only scrolling, trying to get through, or still while he thinks. `beat` is how far
 * along his hands are, which waits while they are still. `aside` turns his eyes to his helpers, and `ex` to his screen.
 * With `isPressing` he presses one last key. For a message `ey` moves his eyes as well, `lift` is how high his left arm is,
 * and `low` how far below the keys each hand has gone, the left one first.
 */
type Hands = 'type' | 'scroll' | 'try'
type Pose = { t: number; beat: number; aside: boolean; isThinking?: boolean; isPressing?: boolean; ex?: number | undefined; ey?: number; look?: Eyes | undefined; lift?: number; low?: readonly [number, number]; hands: Hands | 'still'; screen: (x: number, y: number, w: number, h: number) => void }

/** Which stub is down: 0 the left, 1 the right, -1 neither. */
const tapOf = ({ hands, beat, isPressing }: Pose): number => {
  if (hands === 'still') return isPressing === true ? 1 : -1
  if (hands === 'try') return beat % TRY < 3 ? 1 : -1
  if (hands === 'scroll') return beat % 14 < 2 ? 1 : -1

  return beat % 30 < 24 ? Math.floor(beat / 2) % 2 : -1
}
/** The computer he is too small for, so he hops between two keys: for how long, and how long until he starts again. */
export const HOPPER = 1
const HOPS = { type: [48, 60], scroll: [16, 64], try: [16, TRY] } as const
/** Whether that hop starts from the right-hand key. He hops there and back, and rests on the left one. */
export const isFromRight = (beat: number): boolean => Math.floor(beat / 8) % 2 === 1
const handsFor = (scene: Scene): Hands => (scene === 'command' || scene === 'reply' || scene === 'code' ? 'type' : scene === 'stuck' ? 'try' : 'scroll')
/**
 * Where his hands go on from if they stop now: up off the keys, or, for the hopper, on the key he is standing on.
 * `undefined` while a key is still down or he is in the air.
 */
export const handsRest = (scene: Scene, computer: number, beat: number): number | undefined => {
  const hands = handsFor(scene)
  if (computer !== HOPPER && hands === 'try') return beat % TRY < 3 ? undefined : 0
  if (computer !== HOPPER) return hands === 'type' ? (beat % 30 < 24 && beat % 2 === 1 ? undefined : 0) : beat % 14 === 1 ? undefined : 0
  const [lasts, again] = HOPS[hands]
  const p = beat % again
  if (p >= lasts) return 0
  if (p % 8 > 0 && p % 8 < 6) return undefined

  return isFromRight(p + 2) ? 8 : 0
}
/** His eyes at a computer. They lift toward the bubble while he thinks. */
const watch = (left: number, y: number, pose: Pose): void => 
  eyes(left + paint.lean + (pose.aside ? -3 : (pose.ex ?? 0)), y + (pose.ey ?? 0) - (pose.isThinking === true ? 1 : 0), pose.look ?? 'open')
/** Where his thought rises from: near the middle of his head, or beside a hat that is in the way there. */
const risesFrom = (x: number): number => {
  const { hat } = dressed
  let at = x + 22
  while (hat !== undefined && (hat.over(at - hat.x - 1, at - hat.x + 3) > 2 || hat.over(at - hat.x + 1, at - hat.x + 6) > 5)) at -= 1

  return at
}
/**
 * His thought, just above a head whose top is at `y`: always there, its dots coming and going one by one. `size` is how
 * much of it is there, from 0 to 1, while it comes up from his head or goes back.
 */
const thought = (x: number, y: number, t: number, size: number): void => {
  const top = y - 20
  if (size > 0.45) {
    const across = Math.round(12 * ease(size, 0, 1)) * 2
    const tall = Math.round(10 * ease(size, 0, 1))
    const left = x + 6 + Math.round((24 - across) * 0.6)
    r(left, top + 11 - tall, across, tall - 2, PALE)
    r(left + 2, top + 10 - tall, across - 4, tall, PALE)
  }
  const from = risesFrom(x)
  if (size > 0.3) r(from + 2, top + 12, 3, 3, PALE)
  if (size > 0) r(from, top + 16, 2, 2, PALE)
  if (size >= 1) times(pick([1, 2, 3, 2], Math.floor(t / 8)), i => r(x + 11 + i * 5, top + 4, 3, 3, INK))
}

// ---- The five computers ----

const monitor = (pose: Pose): void => {
  r(61, 33, 6, 12, GRAY)
  r(46, 4, 36, 30, GRAY)
  pose.screen(48, 6, 32, 26)
  r(53, 44, 22, 4, PALE)
}

/**
 * Claude's spark for the back of his laptop. The real one has twelve thin, uneven stems; at nine dots across there is
 * only room for nine with gaps between them, so these are drawn one dot thick around a small middle.
 */
const SPARK = [
  '..#...#..',
  '...#.#...',
  '#..#.#.#.',
  '.######..',
  '...######',
  '######...',
  '..#.#.#..',
  '.#..#..#.',
  '....#....',
] as const

const AT_COMPUTER: readonly [Draw, ...Draw[]] = [
  // Right up against a laptop, one stub on the keys.
  pose => {
    const down = tapOf(pose) === 1 ? 1 : 0
    const { lift = 0, low } = pose
    r(46, 12, 36, 30, GRAY)
    pose.screen(48, 14, 32, 25)
    r(40, 41, 44, 4, PALE)
    r(40, 45, 44, 3, GRAY)
    keys(43, 42, 10, 4)
    legs(12, 44)
    stub(8, 35 + down - lift)
    stub(35, 35 + down, true)
    body(12, 27 + down, 17 - down)
    hand(39, (down ? 38 : 35) + (low?.[1] ?? 0))
    watch(19, 31 + down, pose)
  },
  // Too small to reach, so he hops from key to key.
  pose => {
    const [lasts, again] = pose.hands === 'still' ? [0, Infinity] : HOPS[pose.hands]
    const beat = pose.beat % again
    const isHopping = beat < lasts
    const u = isHopping ? (beat % 8) / 8 : 0
    const isLeft = isFromRight(beat) && (isHopping || pose.hands === 'still')
    const height = u < 0.75 ? Math.round(Math.sin((u / 0.75) * Math.PI) * 5) : 0
    const across = 8 * Math.min(1, u / 0.75)
    const x = isLeft ? 14 - across : 6 + across
    const lift = height > 0 ? 2 : 0
    // The screen stands on a foot of its own, clear of the keyboard.
    r(44, 6, 38, 34, GRAY)
    pose.screen(46, 8, 34, 28)
    r(60, 40, 6, 5, GRAY)
    r(53, 45, 20, 3, PALE)
    r(2, 40, 39, 4, PALE)
    r(2, 44, 39, 4, GRAY)
    keys(5, 41, 9, 4)
    if (u >= 0.75) r((isLeft ? 6 : 14) + 2, 40, 20, 2, GOLD)
    legs(x, 36 - height)
    stub(x - 4, 28 - height - lift - (pose.lift ?? 0))
    stub(x + 23, 28 - height - lift, true)
    body(x, 20 - height)
    watch(x + 7, 24 - height, pose)
  },
  // Behind a keyboard, both stubs going, glancing across at the monitor.
  pose => {
    const tap = tapOf(pose)
    const down = tap === 1 ? 1 : 0
    const { lift = 0, low } = pose
    monitor(pose)
    stub(8, 32 + down - lift)
    stub(35, 32 + down, true)
    body(12, 23 + down, 20)
    watch(19, 27 + down, pose)
    r(4, 42, 40, 4, PALE)
    r(4, 46, 40, 2, GRAY)
    keys(7, 43, 9, 4)
    hand(8 - lift / 3, (tap === 0 ? 39 : 36) - lift * 2 + (low?.[0] ?? 0))
    hand(36, (tap === 1 ? 39 : 36) + (low?.[1] ?? 0))
  },
  // Sitting on the floor with just his toes out, the keyboard pulled in close.
  pose => {
    const down = tapOf(pose) === 1 ? 1 : 0
    monitor(pose)
    stub(6, 36 + down - (pose.lift ?? 0))
    stub(33, 36 + down, true)
    body(10, 28 + down, 18 - down)
    r(12, 46, 5, 2, HAND)
    r(27, 46, 5, 2, HAND)
    watch(17, 32 + down, pose)
    r(34, 44, 16, 4, PALE)
    keys(36, 45, 5, 3)
    hand(36, (down ? 40 : 37) + (pose.low?.[1] ?? 0))
  },
  // Facing out behind a laptop, his work in a window beside him.
  pose => {
    const tap = tapOf(pose)
    const down = tap === 1 ? 1 : 0
    const { lift = 0, low } = pose
    const look = pose.hands === 'still' || pose.hands === 'try' ? 0 : pick([0, 1, 1, 0], Math.floor(pose.t / 9))
    r(42, 2, 40, 30, GRAY)
    r(42, 2, 40, 4, PALE)
    r(44, 3, 2, 2, RED)
    r(47, 3, 2, 2, GOLD)
    r(50, 3, 2, 2, GREEN)
    pose.screen(44, 6, 36, 24)
    paint.lid = 32
    body(10, 20 + down, 14)
    delete paint.lid
    watch(15 + look, 24 + down, pose)
    r(6, 32, 32, 14, PALE)
    put(20, 36, 4.5, 5.5, CLAY)
    put(19.5, 36.5, 5.5, 4.5, CLAY)
    stamp(20, 36.5, SPARK, { '#': PAPER })
    r(2, 45, 40, 3, GRAY)
    hand(2 + lift * 0.8, (tap === 0 ? 38 : 41) - lift * 2.6 + (low?.[0] ?? 0))
    hand(38, (tap === 1 ? 38 : 41) + (low?.[1] ?? 0))
  },
]
type Draw = (pose: Pose) => void
/** Where the top of his head is at each computer, for his thought to sit above. */
const HEADS: readonly [number, ...number[]] = [27, 20, 23, 28, 20]

// ---- Everything else he does ----

/** How long a happy jump lasts, in tenths of a second. */
export const JUMP = 13
/** When its sparks fly, from and to. */
export const SPARKS = [3, 11] as const
/** A happy jump: a crouch, a small hop, a landing, then a smaller one. `up` is how high, `squash` how much he gives. */
const jumpAt = (t: number, high: number): { up: number; squash: number } => {
  const arc = (from: number, to: number): number => (t <= from || t >= to ? 0 : (t - from) / (to - from))
  const hop = (p: number): number => 4 * p * (1 - p)
  const give = (p: number): number => Math.sin(p * Math.PI)

  return {
    up: high * (hop(arc(1.5, 7)) + 0.5 * hop(arc(8, 11.7))),
    squash: high * (0.22 * give(arc(0, 1.5)) + 0.22 * give(arc(7, 8)) + 0.15 * give(arc(11.7, JUMP))),
  }
}

const stand = (look: Eyes, glance = 0, arms = 0, squash = 0): void => {
  legs(12, 44)
  stub(8, 36 - arms + squash)
  stub(35, 36 - arms + squash, true)
  body(12, 28 + squash, 16 - squash)
  eyes(16 + glance, 32 + squash, look, 14)
}
/** A letter drifting up, which comes in a row at a time and goes the same way: all its rows but those before `first` and after `last`. */
const letterZ = (x: number, y: number, isBig: boolean, first: number, last: number): void => {
  const rows = isBig ? ['####', '..#.', '.#..', '####'] : ['###', '.#.', '###']
  rows.forEach((row, j) => {
    if (j < first || j > last) return
    const from = row.indexOf('#')
    r(x + from * 2, y + j * 2, (row.lastIndexOf('#') - from + 1) * 2, 2, LINE)
  })
}

// ---- The helpers ----

/** What a helper's little screen shows: a terminal, a page or some code, 14 by 11. */
const littleScreen = (x: number, y: number, kind: number, t: number): void => {
  r(x, y, 14, 11, kind === 0 ? BLACK : kind === 1 ? PAGE : '#26343c')
  const last = Math.floor(t / 14)

  times(4, j => {
    const i = last + j
    const isPrompt = kind === 0 && i % 3 === 0
    const indent = isPrompt ? 2 : kind === 2 ? pick([0, 2, 2, 4, 2], i) : 0
    const whole = Math.min(12 - indent, pick([9, 6, 11, 4, 8, 10, 5], i))
    const typed = j === 3 ? Math.min(whole, (t % 14) * 1.1) : whole
    const color = kind === 0 ? TERM_GREEN : kind === 1 ? (i % 4 === 0 ? CLAY : LINE) : pick([BLUE, PALE, GOLD, MINT, PALE], i)
    if (isPrompt) r(x + 1, y + 1 + j * 2.5, 1, 1, GOLD)
    r(x + 1 + indent, y + 1 + j * 2.5, typed, 1, color)
  })
}
/**
 * One helper, half his size, right up against a little laptop. With nothing on it has a hat in the color of its bar. Once
 * it is dressed, its laptop has that color instead, whatever it wears.
 */
const helperAt = (left: number, helper: Helper, { color, worn: on }: Known): void => {
  const { id, age, cut, drop: down = 0, stride = 0, isBlinking, reads } = helper
  const leaving = cut === undefined && reads === undefined ? helper.leaving : undefined
  const { ey, isNodding } = reads === undefined ? { ey: 0, isNodding: false } : attends(reads)
  const holds = reads !== undefined && isHolding(reads)
  paint.origin = left + INSET
  paint.drop = down
  if (isCut(helper)) return gaveOut(helper.leaving ?? 0, cut === 'failed', color, isBlinking === true, on)
  // Each keeps its own rhythm.
  const t = age + id * 13
  const isDone = leaving !== undefined
  const isDown = !isDone && reads === undefined && t % 26 < 19 && Math.floor(t / 2) % 2 === 1
  const { up, squash } = jumpAt(leaving ?? 0, 4)
  const give = Math.round(squash)
  const top = 37 + (isDown || isNodding ? 1 : 0) + give
  r(17, 32, 16, 13, on === undefined ? GRAY : color)
  littleScreen(18, 33, id % 3, t)
  if (reads?.how === 'face') hisFace(18, 33, reads)
  if (holds) heldPage(reads)
  r(14, 45, 20, 2, PALE)
  r(14, 47, 20, 1, GRAY)
  // Three tiny sparks off the top of its hop, gone almost at once.
  if (isDone && leaving >= SPARKS[0] && leaving < SPARKS[1] - 1) {
    const u = (leaving - SPARKS[0]) / (SPARKS[1] - 1 - SPARKS[0])
    const spread = 1 - (1 - u) ** 2
    const size = u > 0.6 ? 0.5 : 1
    ;([[-6, -4], [0, -7], [6, -4]] as const).forEach(([dx, dy]) => put(7 + Math.round(dx * spread * 2) / 2, 30 + Math.round(dy * spread * 2) / 2, size, size, GOLD))
  }
  // Only the helper jumps, not its laptop.
  paint.drop = down - up
  ;[2, 4, 9, 11].forEach((q, i) => r(q, 45, 1, 3 - (stride > 0 && i % 2 === stride - 1 ? 1 : 0), CLAY))
  /** Draws something, and answers which pieces that took. */
  const pieces = (draw: () => void): number[] => {
    const { length } = paint.parts
    draw()
    return paint.parts.slice(length).map((_, i) => length + i)
  }
  const [leftAt, rightAt] = [top + (isDone ? 2 : 4), top + (isDone || holds ? 2 : 4)]
  r(0, leftAt, 2, 2, CLAY)
  on?.arm(0, leftAt, false)
  const arm = pieces(() => {
    r(12, rightAt, 2, 2, CLAY)
    on?.arm(13, rightAt, true)
  })
  on?.side(0, leftAt + 2, top + 5, false)
  on?.side(13, rightAt + 2, top + 5, true)
  r(1, top, 12, 46 - top, CLAY)
  if (on === undefined) ownHat(1, top, color)
  else on.body(1, top, 46)
  const grip = Math.round(isDown ? 43 : holds ? holdsAt(reads) : 41)
  const hold = pieces(() => {
    if (isDone) return
    r(13, grip, 2, 2, HAND)
    on?.arm(13, grip, true)
  })
  Object.assign(clicked, { arm: [...arm, ...hold], sew: (by: number) => on?.side(13, rightAt + 2 - by, top + 5, true), face: on?.face })
  if (clicked.mini?.(id) === true) return
  on?.face(4, top + 2 + (isDone || isNodding ? 0 : ey))
  ;[4, 11].forEach(q => {
    if (isDone) {
      r(q - 1, top + 3, 1, 1, INK)
      r(q, top + 2, 1, 1, INK)
      r(q + 1, top + 3, 1, 1, INK)
    } else if (isBlinking === true || isNodding) r(q - 1, top + 3, 2, 1, INK)
    else r(q, top + 2 + ey, 1, 2, INK)
  })
}
export const isScreenAct = (scene: Scene): scene is ScreenAct => Object.hasOwn(SCREENS, scene)

/** Which way he is passing the time, how far into it he is, in tenths of a second, and how much he is still at it, from 1 to 0. */
export type Idle = { which: number; t: number; into?: number }
/** Every agent at work, and how many of them there is room for beside him. */
export type Crew = { helpers: readonly Helper[]; room: number }
const ALONE: Crew = { helpers: [], room: 0 }

/** Where he is between one thing and the next. Left out, he is right in the middle of the one he is at. */
export type Between = {
  /** How far along his hands are, and whether they have stopped. */
  beat?: number
  isResting?: boolean
  /** What his screen held before, and how much of it the new one has come down over, from 0 to 1. */
  cover?: { from: Shown | undefined; by: number } | undefined
  /** How much there is of what hangs over his head, his thought or his snores, from 0 to 1. */
  aloft?: number
  /** How far he is on his way out of a scene, how far his screen has gone off, and how far his nightcap and cocoa have come, from 0 to 1. */
  leaving?: number
  off?: number
  cap?: number
  cocoa?: number
  /** The little terminal beside him, and the laptop he presses batches on. */
  leftOn?: LeftOn | undefined
  press?: Press | undefined
  /** The message he is at, which plays over it all, and the planes in the air. */
  show?: Show | undefined
  planes?: readonly Plane[]
  /** What he has on. */
  outfit?: Look
  /** How he is turning up, and how many frames into it he is. */
  arriving?: { which: number; t: number } | undefined
}

/**
 * One frame of a scene, `t` tenths of a second in, at one of the five computers.
 * `down` is how far he has slipped behind the message box, on his way to another seat.
 * `shown` is what the screen holds: how far its own work has got, or the last work, which he thinks over.
 */
export const frame = (scene: Scene, t: number, computer: number, shown?: Shown, crew: Crew = ALONE, down = 0, idle?: Idle, isBlinking = false, between: Between = {}): Part[] => {
  paint.isBlinking = isBlinking
  paint.parts = []
  const { helpers, room } = crew
  const { cover, aloft = 1, isResting = false, leaving = 0, off = 0, cap = 1, cocoa = 1, show, planes = [] } = between
  const his = room * HELPER_WIDTH
  helpers.filter(({ place, isHidden }) => place <= room - 1 && isHidden !== true).forEach(helper => helperAt(his - (helper.place + 1) * HELPER_WIDTH, helper, knownBy(crew, helper.id)))
  paint.origin = his + LEFT
  paint.drop = down
  dress(between.outfit, between.cap)
  /** A screen he is only looking at: at rest, with a cursor waiting. */
  const resting = (x: number, y: number, w: number, h: number, what: Shown | undefined): void =>
    what === undefined ? blank(x, y, w, h, t) : SCREENS[what.act](x, y, w, h, restOf(what), crew, t)
  const covering = (now: Pose['screen']): Pose['screen'] => (x, y, w, h) => {
    if (cover === undefined) now(x, y, w, h)
    else {
      const edge = y + Math.round(h * cover.by)
      within(x, edge, x + w, y + h, () => resting(x, y, w, h, cover.from))
      within(x, y, x + w, edge, () => now(x, y, w, h))
    }
    // A message comes down over his work, and his work over it again.
    if (show !== undefined && staged?.screen !== undefined) {
      const edge = y + Math.round(h * (show.isOver === true ? 1 - show.over : show.over))
      within(x, show.isOver === true ? edge : y, x + w, show.isOver === true ? y + h : edge, staged.screen)
    }
    if (off > 0) goesOff(x, y, w, h, off)
  }

  const hisBeat = show?.keys ?? between.beat
  const staged = show && stage(show, computer, computer === HOPPER && isFromRight(hisBeat ?? 0), id => knownBy(crew, id))
  /** While he is at a message he has eyes and hands for nothing else. */
  const attending = ({ ex, ey, isAside: aside, look, lift, low }: Staged): Partial<Pose> => ({ ex, ey, aside, look, lift, low, hands: show?.keys === undefined ? 'still' : 'type' })

  // He glances across when the work of one beside him comes to nothing.
  const isCalled = helpers.some(helper => isCut(helper) && helper.place <= room - 1 && helper.isHidden !== true && isIn(helper.leaving ?? 0, ...NOTICED))

  const thoughtAt = (beat: number, at: number, size: number): void => thought(computer === HOPPER && isFromRight(beat) ? 8 : 0, pick(HEADS, computer), at, size)

  if (scene === 'think' || scene === 'pause' || scene === 'lost') {
    const beat = hisBeat ?? 0
    pick(AT_COMPUTER, computer)({
      t,
      beat,
      hands: 'still',
      aside: isCalled,
      isPressing: off > 0 && off < 0.4,
      isThinking: scene === 'think',
      screen: covering((x, y, w, h) => resting(x, y, w, h, shown)),
      ...(staged && attending(staged)),
    })
    if (scene === 'think') thoughtAt(beat, t, aloft)
  } else if (isScreenAct(scene)) {
    const tries = scene === 'stuck' ? trying(t, shown?.t ?? t, leaving) : undefined
    paint.lean = tries?.lean ?? 0
    paint.shrug = tries?.shrug ?? 0
    pick(AT_COMPUTER, computer)({
      t,
      beat: hisBeat ?? t,
      hands: isResting ? 'still' : handsFor(scene),
      isPressing: off > 0 && off < 0.4,
      ex: tries?.ex,
      look: tries?.look,
      aside: isCalled || (scene === 'team' && room > 0 && helpers.length > 0 && t % 70 > 44),
      screen: covering((x, y, w, h) => SCREENS[scene](x, y, w, h, shown?.t ?? t, crew)),
      ...(staged && attending(staged)),
    })
    paint.lean = 0
    paint.shrug = 0
  } else if (scene === 'ponder') {
    // On his feet with no computer yet, looking up at the thought and now and then away.
    legs(12, 44)
    stub(8, 36)
    stub(35, 36, true)
    body(12, 28)
    eyes(16 + (t % 60 < 34 ? 2 : -1), 31, 'open', 14)
    thought(0, 28, t, aloft)
  } else if (scene === 'done') {
    const { up, squash } = jumpAt(t, 7)
    // A few small sparks off the top of the first hop, gone in under a second.
    if (t >= SPARKS[0] && t < SPARKS[1]) {
      const u = (t - SPARKS[0]) / (SPARKS[1] - SPARKS[0])
      const spread = 1 - (1 - u) ** 2
      const sparks = [[-20, -8, GOLD], [-11, -15, GREEN], [0, -18, PALE], [11, -15, RED], [20, -8, GOLD]] as const
      sparks.forEach(([dx, dy, color]) => r(23 + dx * spread, 28 + dy * spread, u > 0.7 ? 1 : 2, u > 0.7 ? 1 : 2, color))
    }
    paint.drop = down - up
    stand(t < 23 ? 'happy' : 'open', 0, Math.min(4, up), Math.round(squash))
  } else if (scene === 'sleep') {
    const breath = t % 30 < 15 ? 0 : 1
    legs(12, 44)
    stub(8, 36)
    stub(35, 36, true)
    body(12, 28 + breath, 16 - breath)
    eyes(16, 32 + breath, 'shut', 14)
    nightcap(28 + breath, between.cap ?? 0)
    ;[0, 20, 40].forEach(offset => {
      const u = (t + offset) % 60
      const rows = u < 18 ? 3 : 4
      // None of them was on its way before he fell asleep, and they are gone before he is up.
      if (u < 46 && u <= t) letterZ(42 + u * 0.46, 20 - u * 0.42, u >= 18, rows - Math.min(46 - u, Math.ceil(rows * aloft)), u)
    })
  } else if (scene === 'spent') goodnight(t, cap, cocoa, leaving)
  else if (between.arriving !== undefined) arrive(between.arriving.which, between.arriving.t)
  else if (scene === 'compact') compacting(between.press ?? { n: Math.floor(t / ROUND), p: t % ROUND, up: 1, sat: 1 }, batchLine, isCalled)
  else {
    // Standing about, or passing the time with one of his idles.
    const passing = idle === undefined ? undefined : IDLES[idle.which]
    // He looks across at a helper whose work comes to nothing, and at the command he left running once it is over.
    const { over, how } = between.leftOn ?? {}
    const isGlad = over !== undefined && over > 5 && how === 'completed'
    if (passing === undefined || idle === undefined) stand(isGlad ? 'happy' : 'open', isCalled ? -3 : isGlad ? 1 : over !== undefined ? 3 : 0)
    else {
      paint.into = idle.into ?? 1
      passing.draw(idle.t)
      paint.into = 1
    }
  }
  // Over a letter that takes him long.
  if (staged?.thought !== undefined) thoughtAt(hisBeat ?? 0, staged.thought.t, staged.thought.size)
  sew()
  if (between.leftOn !== undefined) leftOn(between.leftOn)
  staged?.front?.()
  if (planes.length > 0) {
    paint.origin = paint.drop = 0
    within(0, 0, his + WIDTH, HEIGHT, () => planes.forEach(plane => flying(plane, plane.place ?? helpers.find(({ id }) => id === plane.to)?.place ?? 0, room)))
  }

  return paint.parts
}

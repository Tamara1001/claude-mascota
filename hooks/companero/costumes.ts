import { BLUE, CLAY, drawnBy, dressed, edge, GOLD, GRAY, GREEN, INK, isBack, LINE, MINT, paint, PALE, PAPER, put, r, RED, thin, times, within } from './pixels'
import type { View } from './pixels'

/**
 * Costumes for him to pick from, in the three slots of his wardrobe: H1, C1 and A1 are the first in each. Everything is
 * made of a few flat colors and is told by its outline, since one of his pixels is hardly more than one on the screen.
 */

/** Every color there is, by the letter it has in a picture. */
const INKS: Readonly<Record<string, string>> = {
  r: RED,
  R: '#9c2430',
  a: '#f58a2c',
  A: '#d96a1c',
  o: GOLD,
  O: '#d9982b',
  Y: '#f9d74c',
  h: '#efd291',
  t: '#cfa468',
  T: '#8f5d3b',
  d: '#6b4430',
  g: GREEN,
  G: '#62b96c',
  m: MINT,
  q: '#2f9c9c',
  b: BLUE,
  u: '#3f70b8',
  n: '#3f4c6b',
  N: '#56658a',
  v: '#8763c4',
  V: '#6a48a3',
  c: '#ee8fb4',
  C: '#c9527f',
  k: '#4d5162',
  K: '#6d7286',
  i: INK,
  w: PAPER,
  W: PAPER,
  p: PALE,
  l: LINE,
  y: GRAY,
  L: '#c3dc35',
  e: '#e8505a',
  f: '#45b4e0',
  x: CLAY,
}
const ink = (letter: string): string => INKS[letter] ?? INK

type Picture = (x: number, y: number) => void
/**
 * A little picture spelled out in rows, a letter for each of his pixels and `.` for none. The same run in one row after
 * another is one piece, and whatever is white (`w`) gets its thin edge first, which the rest then covers.
 */
export const picture = (...rows: readonly string[]): Picture => {
  const pieces: { x: number; y: number; w: number; h: number; letter: string }[] = []
  rows.forEach((row, y) => {
    for (const run of row.matchAll(/([^.])\1*/g)) {
      const [{ length: w }, letter = 'i'] = run
      const above = pieces.find(one => one.x === run.index && one.w === w && one.letter === letter && one.y + one.h === y)
      if (above === undefined) pieces.push({ x: run.index, y, w, h: 1, letter })
      else above.h += 1
    }
  })

  return (left, top) => {
    const x = Math.round(left)
    const y = Math.round(top)
    pieces.forEach(one => one.letter === 'w' && edge(x + one.x, y + one.y, one.w, one.h))
    pieces.forEach(one => put(x + one.x, y + one.y, one.w, one.h, ink(one.letter)))
  }
}
/** A picture for his wardrobe, at most 10 by 7 and in the middle of that. */
const small = (rows: readonly string[]): Picture => {
  const draw = picture(...rows)

  return (x, y) => draw(x + Math.floor((10 - (rows[0]?.length ?? 0)) / 2), y + Math.floor((7 - rows.length) / 2))
}

// ---- Hats ----

const isRows = (back: object): back is readonly string[] => Array.isArray(back)
/** `view` is what it leaves of his face for his eyes to go about in, as in `pixels.ts`, and `isSealed` if nothing gets out of it. */
type Hat = { name: string; draw: (x: number, y: number, away: number) => void; icon: Picture; view?: View; isSealed?: boolean }
type Fit = {
  /** The same from behind, or which letters in it are another one there. */
  back?: readonly string[] | Readonly<Record<string, string>>
  view?: View
  isSealed?: boolean
}
/**
 * A hat, `left` pixels in from his side. Its last `low` rows are on his forehead or down his sides, and are gone first as
 * it goes down behind his head.
 */
const hat = (name: string, left: number, low: number, rows: readonly string[], icon: readonly string[], { back, ...fit }: Fit = {}): Hat => {
  const front = picture(...rows)
  const behind = back === undefined ? front : picture(...(isRows(back) ? back : rows.map(row => [...row].map(letter => back[letter] ?? letter).join(''))))

  return {
    name,
    icon: small(icon),
    ...fit,
    draw: (x, y, away) =>
      within(x - 20, -100, x + 44, y + 1 + Math.round((low - 1) * Math.max(0, 1 - away * 3)), () =>
        (isBack() ? behind : front)(x + left, y + low - rows.length + Math.round(rows.length * away)),
      ),
  }
}

export const HATS: Record<string, Hat> = {
  chef: hat(
    'Chef’s hat',
    4,
    1,
    [
      '....wwwwwwww....',
      '..wwwwwwwwwwww..',
      '.wwwwwwwwwwwwww.',
      '.wwwwwwwwwwwwww.',
      '.wwwwwwwwwwwwww.',
      '..wwwwwwwwwwww..',
      '...wwlwwwwlww...',
      '...wwlwwwwlww...',
      '...pppppppppp...',
      '...pppppppppp...',
    ],
    ['.wwwwwwww.', 'wwwwwwwwww', 'wwwwwwwwww', '.wwwwwwww.', '..wwwwww..', '..yyyyyy..'],
  ),
  hard: hat(
    'Hard hat',
    2,
    1,
    [
      '.......YYYYYY.......',
      '....YYYOYYYYOYYY....',
      '...YYYYOYYYYOYYYY...',
      '..YYYYYOYYYYOYYYYY..',
      '..YYYYYOYYYYOYYYYY..',
      '..YYYYYOYYYYOYYYYY..',
      'OOOOOOOOOOOOOOOOOOOO',
      'OOOOOOOOOOOOOOOOOOOO',
    ],
    ['...YYYY...', '.YYOYYOYY.', '.YYOYYOYY.', 'YYYOYYOYYY', 'OOOOOOOOOO'],
  ),
  cowboy: hat(
    'Cowboy hat',
    1,
    1,
    [
      '......TTT....TTT......',
      '......TTTTTTTTTT......',
      '......TTTTTTTTTT......',
      '......TTTTTTTTTT......',
      'TT....hhhhhhhhhh....TT',
      'TTT...TTTTTTTTTT...TTT',
      '.TTTTTTTTTTTTTTTTTTTT.',
      '...TTTTTTTTTTTTTTTT...',
    ],
    ['...TTTT...', '...TTTT...', '...hhhh...', 'T..TTTT..T', 'TTTTTTTTTT', '.TTTTTTTT.'],
  ),
  wizard: hat(
    'Wizard’s hat',
    2,
    1,
    [
      '............vvvv....',
      '..........vvvv......',
      '.........vvvvv......',
      '........vvvvvvv.....',
      '........vvvvovv.....',
      '.......vvvvooovv....',
      '.......vvvvvovvv....',
      '......vvvvvvvvvvv...',
      '......ooooooooooo...',
      'vvvvvvvvvvvvvvvvvvvv',
      '.vvvvvvvvvvvvvvvvvv.',
    ],
    ['......vv..', '....vvv...', '....vvvv..', '...vvovv..', '...vvvvvv.', '...oooooo.', 'vvvvvvvvvv'],
  ),
  space: hat(
    'Space helmet',
    -3,
    10,
    [
      '.......wwwwwwwwwwwwwwww.......',
      '.....wwwwwwwwwwwwwwwwwwww.....',
      '....wwwwwwwwwwwwwwwwwwwwww....',
      '...wwwwwwwwwwwwwwwwwwwwwwww...',
      '..wwwwwwwwwwwwwwwwwwwwwwwwww..',
      '..wwwyyyyyyyyyyyyyyyyyyyywww..',
      '..wwy....................yww..',
      '..wwy....................yww..',
      'rrwwy....................ywwrr',
      'rrwwy....................ywwrr',
      'rrwwy....................ywwrr',
      'rrwwy....................ywwrr',
      '..wwy....................yww..',
      '..wwy....................yww..',
      '..wwwyyyyyyyyyyyyyyyyyyyywww..',
    ],
    ['.wwwwwwww.', 'wwwwwwwwww', 'wwyyyyyyww', 'wyxxxxxxyw', 'wyxxxxxxyw', 'wwyyyyyyww'],
    {
      view: [2, 22, 9, 1],
      isSealed: true,
      back: [
        '.......wwwwwwwwwwwwwwww.......',
        '.....wwwwwwwwwwwwwwwwwwww.....',
        '....wwwwwwwwwwwwwwwwwwwwww....',
        '...wwwwwwwwwwwwwwwwwwwwwwww...',
        ...Array<string>(4).fill('..wwwwwwwwwwwwwwwwwwwwwwwwww..'),
        ...Array<string>(4).fill('rrwwwwwwwwwwwwwwwwwwwwwwwwwwrr'),
        ...Array<string>(3).fill('..wwwwwwwwwwwwwwwwwwwwwwwwww..'),
      ],
    },
  ),
  crown: hat(
    'Crown',
    5,
    1,
    ['oo....oo....oo', 'oo...oooo...oo', 'ooo.oooooo.ooo', 'oooooooooooooo', 'oorroobboorroo', 'oorroobboorroo', 'OOOOOOOOOOOOOO'],
    ['o...oo...o', 'oo.oooo.oo', 'oooooooooo', 'orrobborro', 'oooooooooo', 'OOOOOOOOOO'],
  ),
  graduate: hat(
    'Graduation cap',
    1,
    1,
    [
      '.........KKKK.........',
      '.....KKKKKKKKKKKK.....',
      '.KKKKKKKKKooooooooooK.',
      '.....KKKKKKKKKKKK..o..',
      '......kkkkkkkkkk...o..',
      '......kkkkkkkkkk..ooo.',
      '......kkkkkkkkkk..ooo.',
      '......kkkkkkkkkk..ooo.',
    ],
    ['....KK....', '.KKKKKKKK.', 'KKKKooooKo', '.KKKKKKKKo', '..kkkkkk.o', '..kkkkkk.o'],
  ),
  headband: hat(
    'Headband',
    0,
    7,
    [
      '..............................',
      'rrrrrrrrrrrrrrrrrrrrrrrr......',
      'rrrrrrrrrrrrrrrrrrrrrrrrRRR...',
      '........................RRRRR.',
      '.........................rrrRR',
      '..........................rrr.',
      '...........................rr.',
    ],
    ['rrrrrrr...', 'rrrrrrrRR.', '.......RRR', '........rr', '.........r'],
    { view: [0, 24, Infinity, 3] },
  ),
  antennae: hat(
    'Antennae',
    4,
    1,
    [
      'ooo..........ooo',
      'ooo..........ooo',
      'ooo..........ooo',
      '..k..........k..',
      '..kk........kk..',
      '...k........k...',
      '...kk......kk...',
      '.kkkkkkkkkkkkkk.',
    ],
    ['oo......oo', 'oo......oo', '.k......k.', '.kk....kk.', '..k....k..', '..kkkkkk..'],
  ),
  bow: hat(
    'Big bow',
    4,
    1,
    [
      'rrr..........rrr',
      'rrrrr......rrrrr',
      'rrrrrrRRRRrrrrrr',
      'rRRrrrRRRRrrrRRr',
      'rrrrrrRRRRrrrrrr',
      'rrrrr......rrrrr',
      'rrr..rr..rr..rrr',
      '....rrr..rrr....',
    ],
    ['rr......rr', 'rrrr..rrrr', 'rrrrRRrrrr', 'rrrrRRrrrr', 'rrrr..rrrr', 'rr.r..r.rr'],
  ),
  top: hat(
    'Top hat',
    4,
    1,
    [
      '...kkkkkkkkkk...',
      '...kkkkkkkkkk...',
      '...kkkkkkkkkk...',
      '...kkkkkkkkkk...',
      '...kkkkkkkkkk...',
      '...rrrrrrrrrr...',
      '...rrrrrrrrrr...',
      'kkkkkkkkkkkkkkkk',
      'kkkkkkkkkkkkkkkk',
    ],
    ['..kkkkkk..', '..kkkkkk..', '..kkkkkk..', '..rrrrrr..', '..kkkkkk..', 'kkkkkkkkkk'],
  ),
  bowler: hat(
    'Bowler hat',
    3,
    1,
    [
      '......dddddd......',
      '....dddddddddd....',
      '...dddddddddddd...',
      '...dddddddddddd...',
      '...dddddddddddd...',
      '...TTTTTTTTTTTT...',
      'dd.dddddddddddd.dd',
      '.dddddddddddddddd.',
    ],
    ['...dddd...', '..dddddd..', '.dddddddd.', '.TTTTTTTT.', 'dddddddddd'],
  ),
  straw: hat(
    'Straw hat',
    -1,
    1,
    [
      '........hhhhhhhhhh........',
      '.......hhhhhhhhhhhh.......',
      '.......hhhhhhhhhhhh.......',
      '.......rrrrrrrrrrrr.......',
      '.......rrrrrrrrrrrr.......',
      'hhhhhhhhhhhhhhhhhhhhhhhhhh',
      '.tttttttttttttttttttttttt.',
    ],
    ['...hhhh...', '..hhhhhh..', '..rrrrrr..', 'hhhhhhhhhh', '.tttttttt.'],
  ),
  frog: hat(
    'Frog hood',
    -1,
    10,
    [
      '..GGGGGG..........GGGGGG..',
      '.GGwwwwGG........GGwwwwGG.',
      '.GGwiiwGG........GGwiiwGG.',
      '.GGwiiwGG........GGwiiwGG.',
      '.GGGGGGGGGGGGGGGGGGGGGGGG.',
      'GGGGGGGGGGGGGGGGGGGGGGGGGG',
      'GGGGGGGGGGGGGGGGGGGGGGGGGG',
      ...Array<string>(9).fill('GG......................GG'),
    ],
    ['GGGG..GGGG', 'GWWG..GWWG', 'GWiG..GiWG', 'GGGGGGGGGG', 'GGGGGGGGGG', 'GG......GG'],
    {
      view: [1, 23, Infinity],
      back: ['..GGGGGG..........GGGGGG..', ...Array<string>(3).fill('.GGGGGGGG........GGGGGGGG.'), '.GGGGGGGGGGGGGGGGGGGGGGGG.', ...Array<string>(11).fill('GGGGGGGGGGGGGGGGGGGGGGGGGG')],
    },
  ),
  duck: hat(
    'Rubber duck',
    6,
    1,
    [
      '...YYYY.......',
      '..YYYYYY......',
      '..YiYYYY......',
      'aaYYYYYY......',
      'aaYYYYYY....Y.',
      '...YYYYYYYYYY.',
      '..YYYYYYYYYYY.',
      '..YYYOOOYYYYY.',
      '..YYYYYYYYYY..',
      '...YYYYYYYY...',
    ],
    ['..YYY.....', '.YiYY.....', 'aaYYY...Y.', '..YYYYYYY.', '.YYYOOYYY.', '.YYYYYYYY.', '..YYYYYY..'],
  ),
  beret: hat(
    'Beret',
    2,
    1,
    [
      '........RR..........',
      '....rrrrrrrrrr......',
      '..rrrrrrrrrrrrrr....',
      'rrrrrrrrrrrrrrrrrr..',
      'rrrrrrrrrrrrrrrrrrr.',
      '.rrrrrrrrrrrrrrrrrr.',
      '....RRRRRRRRRRRRR...',
    ],
    ['....RR....', '..rrrrrr..', 'rrrrrrrrr.', 'rrrrrrrrrr', '.rrrrrrrrr', '..RRRRRR..'],
  ),
  pumpkin: hat(
    'Pumpkin',
    3,
    1,
    [
      '.........gg.......',
      '........gg........',
      '....aaaaaaaaaa....',
      '..aaaaaaaaaaaaaa..',
      '.aaakkaaaaaakkaaa.',
      '.aakkkkaaaakkkkaa.',
      '.aaaaaaaaaaaaaaaa.',
      '.aakakkakkakkakaa.',
      '..aakkkkkkkkkkaa..',
      '...aaaaaaaaaaaa...',
    ],
    ['.....gg...', '..aaaaaa..', '.akkaakka.', 'aaaaaaaaaa', 'aakkkkkkaa', '.aaaaaaaa.'],
    { back: { k: 'a' } },
  ),
  antlers: hat(
    'Reindeer antlers',
    1,
    1,
    [
      '.TT...TT......TT...TT.',
      '.TT...TT......TT...TT.',
      '.TT..TTT......TTT..TT.',
      '.TTTTTT........TTTTTT.',
      '..TTTT..........TTTT..',
      '....TT..........TT....',
      '....TTT........TTT....',
      '...rrrrrrrrrrrrrrrr...',
    ],
    ['T..T..T..T', 'TT.T..T.TT', '.TTT..TTT.', '..TT..TT..', '..T....T..', '.rrrrrrrr.'],
  ),
  tree: hat(
    'Christmas tree',
    6,
    1,
    [
      '.....oo.....',
      '....oooo....',
      '.....gg.....',
      '....gggg....',
      '...grrggg...',
      '...grrggg...',
      '....gggg....',
      '..gggggoog..',
      '..rrgggoogg.',
      '.grrggggggg.',
      'gggggggggggg',
    ],
    ['....oo....', '....gg....', '...grgg...', '....gg....', '..ggggog..', '...gggg...', '.grgggggg.'],
  ),
  beanie: hat(
    'Beanie',
    4,
    1,
    [
      '.......ww.......',
      '......wwww......',
      '......wwww......',
      '...mmmmmmmmmm...',
      '..mmmmmmmmmmmm..',
      '.mmmmmmmmmmmmmm.',
      '.mmmmmmmmmmmmmm.',
      'gggggggggggggggg',
      'gggggggggggggggg',
    ],
    ['....ww....', '....ww....', '..mmmmmm..', '.mmmmmmmm.', '.mmmmmmmm.', '.gggggggg.'],
  ),
  cap: hat(
    'Cap',
    2,
    1,
    [
      '........uu..........',
      '.....uuuuuuuu.......',
      '...uuuuuuuuuuuu.....',
      '..uuuuuuuuuWWWWu....',
      '..uuuuuuuuuWWWWu....',
      '..uuuuuuuuuuuuuu....',
      '..uuuuuurrrrrrrrrrr.',
      '.........rrrrrrrrrrr',
    ],
    ['...uuuu...', '.uuuuuu...', 'uuuuuuuu..', 'uuuuuuuu..', 'uuuurrrrrr'],
    { back: { W: 'u' } },
  ),
  flower: hat(
    'Flower',
    13,
    1,
    ['..cc.cc..', '.ccccccc.', '.ccooocc.', '..coooc..', '.ccooocc.', '.ccccccc.', 'GGcc.ccGG', '.GGG.GGG.'],
    ['..cc.cc..', '.ccccccc.', '.ccooocc.', '..coooc..', '.ccooocc.', '.ccccccc.', 'GGcc.ccGG'],
  ),
  sprout: hat(
    'Sprout',
    6,
    1,
    ['.GGG....GGG.', 'GGGGG..GGGGG', '.GGGGggGGGG.', '...GGggGG...', '.....gg.....', '.....gg.....', '.....gg.....'],
    ['.GG....GG.', 'GGGG..GGGG', '.GGGggGGG.', '....gg....', '....gg....', '....gg....'],
  ),
  bulb: hat(
    'Bright idea',
    7,
    1,
    ['...YYYY...', '.YYYYYYYY.', '.YwYYYYYY.', 'YYwYYYYYYY', 'YYYOYYOYYY', '.YYYOOYYY.', '..YYOOYY..', '...yyyy...', '...llll...', '...yyyy...'],
    ['..YYYY..', '.YWYYYY.', '.YWYYYY.', '.YYOOYY.', '..YYYY..', '...yy...', '...kk...'],
  ),
  mushroom: hat(
    'Mushroom',
    -2,
    1,
    [
      '........rrrrrrrrrrrr........',
      '.....rrrrrwwwwrrrrrrrrr.....',
      '...rrrrrrwwwwwwrrrrwwrrrr...',
      '..rrwwrrrwwwwwwrrrwwwwrrrr..',
      '.rrwwwwrrrwwwwrrrrwwwwrrrrr.',
      '.rrwwwwrrrrrrrrrrrrwwrrwwrr.',
      'rrrrwwrrrrrrrrrrrrrrrrrwwrrr',
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      '.hhhhhhhhhhhhhhhhhhhhhhhhhh.',
    ],
    ['...rrrr...', '.rrWWrrrr.', 'rrrWWrrWWr', 'rWWrrrrWWr', 'rrrrrrrrrr', '.hhhhhhhh.'],
  ),
  pirate: hat(
    'Pirate hat',
    1,
    1,
    [
      '.......kkkkkkkk.......',
      '....kkkkkkkkkkkkkk....',
      '...kkkkkwwwwwwkkkkk...',
      '..kkkkkkwkwwkwkkkkkk..',
      '.kkkkkkkwwwwwwkkkkkkk.',
      'kkkkkkkkkwwwwkkkkkkkkk',
      'kkkkkkkkkkkkkkkkkkkkkk',
      'oooooooooooooooooooooo',
    ],
    ['...kkkk...', '.kkWWWWkk.', 'kkkWiiWkkk', 'kkkkWWkkkk', 'kkkkkkkkkk', 'oooooooooo'],
    { back: { w: 'k' } },
  ),
  viking: hat(
    'Viking helmet',
    -1,
    1,
    [
      'ww......................ww',
      'ww........yyooyy........ww',
      'www.....yyyyooyyyy.....www',
      'wwww...yyyyyooyyyyy...wwww',
      '.wwwwwyyyyyyooyyyyyywwwww.',
      '..wwwwyyyyyyooyyyyyywwww..',
      '......yyyyyyooyyyyyy......',
      '.....oooooooooooooooo.....',
      '.....oooooooooooooooo.....',
    ],
    ['w........w', 'w..yooy..w', 'wwyyooyyww', '.wyyooyyw.', '..yyooyy..', '.oooooooo.'],
  ),
  party: hat(
    'Party hat',
    7,
    1,
    ['....bb....', '....bb....', '....cc....', '...cccc...', '...oooo...', '..cccccc..', '..cccccc..', '.oooooooo.', '.cccccccc.', 'cccccccccc'],
    ['....bb....', '....cc....', '...cccc...', '...oooo...', '..cccccc..', '..oooooo..', '.cccccccc.'],
  ),
  propeller: hat(
    'Propeller cap',
    4,
    1,
    [
      'rrrrrrr..rrrrrrr',
      'rrrrrrrkkrrrrrrr',
      '.......kk.......',
      '....bbooooGG....',
      '...bbbooooGGG...',
      '..bbbbooooGGGG..',
      '..bbbbooooGGGG..',
      '.rrrrrrrrrrrrrr.',
    ],
    ['rrrr..rrrr', '....kk....', '...booG...', '..bbooGG..', '.bbbooGGG.', '.rrrrrrrr.'],
  ),
  headphones: hat(
    'Headphones',
    -3,
    8,
    [
      '......kkkkkkkkkkkkkkkkkk......',
      '....kkkkkkkkkkkkkkkkkkkkkk....',
      '...kkk..................kkk...',
      '..kk......................kk..',
      '..kk......................kk..',
      '..kk......................kk..',
      'rrrr......................rrrr',
      'rrrr......................rrrr',
      'rrrr......................rrrr',
      'rrrr......................rrrr',
      'rrrr......................rrrr',
      'rrrr......................rrrr',
    ],
    ['..kkkkkk..', '.kk....kk.', '.k......k.', 'rr......rr', 'rr......rr', 'rr......rr'],
    { view: [1, 23, Infinity] },
  ),
  halo: hat(
    'Halo',
    4,
    -2,
    ['...oooooooooo...', '.ooo........ooo.', '.ooo........ooo.', '...oooooooooo...'],
    ['.oooooooo.', 'oo......oo', 'oo......oo', '.oooooooo.'],
  ),
  bunny: hat(
    'Bunny ears',
    3,
    1,
    [
      '..www.............',
      '.wwwww............',
      '.wcccw....wwwwww..',
      '.wcccw...wwwwwwww.',
      '.wcccw...wcccwwww.',
      '.wcccw...wcccw.ww.',
      '.wcccw...wcccw....',
      '.wcccw...wcccw....',
      '.wcccw...wcccw....',
      '.wwwww...wwwww....',
    ],
    ['.www..www.', '.wcw..wcw.', '.wcw..wcw.', '.wcw..wcw.', '.wcw..wcw.', '.www..www.'],
    { back: { c: 'w' } },
  ),
  cat: hat(
    'Cat ears',
    1,
    1,
    [
      '...k..............k...',
      '..kkk............kkk..',
      '..kck............kck..',
      '.kkckk..........kkckk.',
      '.kccck..........kccck.',
      'kkccckk........kkccckk',
      'kkkkkkkkkkkkkkkkkkkkkk',
    ],
    ['.k......k.', 'kkk....kkk', 'kck....kck', 'kck....kck', 'kkkkkkkkkk'],
    { back: { c: 'k' } },
  ),
  egg: hat(
    'Fried egg',
    1,
    3,
    [
      '.......oooooo.........',
      '......oowooooo........',
      '....wwoooooooowww.....',
      '..wwwwwwwwwwwwwwwwww..',
      'wwwwwwwwwwwwwwwwwwwwww',
      '.wwwwwwwwwwwwwwwwwwww.',
      '.www..wwww.....www....',
      '.......ww.............',
    ],
    ['....oo....', '...oooo...', '.wwoooowww', 'wwwwwwwwww', '.wwwwwwww.', '..ww..ww..'],
    { view: [0, 24, Infinity, 3] },
  ),
  books: hat(
    'Stack of books',
    3,
    1,
    [
      '....rrrrrrrrrrrr..',
      '....rwwwwwwwwwww..',
      '....rrrrrrrrrrrr..',
      '.uuuuuuuuuuuuuu...',
      '.wwwwwwwwwwwwwu...',
      '.uuuuuuuuuuuuuu...',
      'gggggggggggggggggg',
      'gwwwwwwwwwwwwwwwww',
      'gggggggggggggggggg',
    ],
    ['..rrrrrrr.', '..rwwwwww.', '.uuuuuuuu.', '.wwwwwwwu.', 'gggggggggg', 'gwwwwwwwww', 'gggggggggg'],
  ),
  cone: hat(
    'Traffic cone',
    4,
    1,
    [
      '.......aa.......',
      '......aaaa......',
      '......aaaa......',
      '......wwww......',
      '.....wwwwww.....',
      '.....aaaaaa.....',
      '....aaaaaaaa....',
      '....wwwwwwww....',
      '...aaaaaaaaaa...',
      '..aaaaaaaaaaaa..',
      'AAAAAAAAAAAAAAAA',
    ],
    ['....aa....', '....ww....', '...wwww...', '...aaaa...', '..wwwwww..', '..aaaaaa..', '.AAAAAAAA.'],
  ),
  umbrella: hat(
    'Umbrella hat',
    -2,
    1,
    [
      '..........rwwrrwwr..........',
      '.......rrrwwwrrwwwrrr.......',
      '.....rrrrwwwwrrwwwwrrrr.....',
      '...rrrrrwwwwrrrrwwwwrrrrr...',
      '..rrrrrrwwwwrrrrwwwwrrrrrr..',
      '..rr..rr.ww.rrrr.ww.rr..rr..',
      '.............KK.............',
      '.............KK.............',
      '..........KKKKKKKK..........',
    ],
    ['...rwwr...', '.rrwwwwrr.', 'rrwwrrwwrr', 'rrwwrrwwrr', '....KK....', '....KK....'],
  ),
  sailor: hat(
    'Sailor’s cap',
    4,
    1,
    [
      '.......rr.......',
      '......rrrr......',
      '.wwwwwwwwwwwwww.',
      'wwwwwwwwwwwwwwww',
      'wwwwwwwwwwwwwwww',
      '.nnnnnnnnnnnnnn.',
      '.nnnnnnnnnnnnnn.',
    ],
    ['....rr....', '....rr....', '.wwwwwwww.', 'wwwwwwwwww', 'wwwwwwwwww', '.nnnnnnnn.'],
  ),
  headscarf: hat(
    'Headscarf',
    0,
    2,
    [
      '....rrrrrrrrrrrrrrrr.........',
      '..rrrrrrrrrrrrrrrrrrrr.......',
      '.rrrwwrrrrwwrrrrwwrrrrr..RRR.',
      '.rrrwwrrrrwwrrrrwwrrrrr.RRRR.',
      'rrrrrrrrrrrrrrrrrrrrrrrrRR...',
      'rrrrrrrrrrrrrrrrrrrrrrrrRRRR.',
      '.........................RRRR',
    ],
    ['..rrrrr...', '.rrrrrrr..', 'rrWrrWrrRR', 'rrrrrrrrR.', 'rrrrrrrrRR'],
  ),
  nurse: hat(
    'Nurse’s cap',
    4,
    1,
    [
      '..wwwwwwwwwwww..',
      '.wwwwwwwwwwwwww.',
      '.wwwwrrwwrrwwww.',
      '.wwwwrrrrrrwwww.',
      '.wwwwwrrrrwwwww.',
      '.wwwwwwrrwwwwww.',
      '..wwwwwwwwwwww..',
    ],
    ['.wwwwwwww.', 'wwwrwwrwww', 'wwwrrrrwww', 'wwwwrrwwww', '.wwwwwwww.'],
    { back: { r: 'w' } },
  ),
  mirror: hat(
    'Doctor’s mirror',
    0,
    4,
    [
      '........pppppppp........',
      '.......pppppppppp.......',
      '.......pppyyyyppp.......',
      '.......pppyWWyppp.......',
      'kkkkkkkpppyWWypppkkkkkkk',
      'kkkkkkkpppyyyypppkkkkkkk',
      '.......pppppppppp.......',
    ],
    ['...wwww...', '..wwwwww..', '..wwyyww..', 'kkwwyywwkk', '..wwwwww..', '...wwww...'],
    { view: [0, 24, Infinity, 4], back: [...Array<string>(4).fill('.'.repeat(24)), ...Array<string>(2).fill('k'.repeat(24)), '.'.repeat(24)] },
  ),
  jester: hat(
    'Jester’s hat',
    -3,
    3,
    [
      '......vvvvvv....LLLLLL......',
      '....vvvvvvvvv..LLLLLLLLL....',
      '..vvvvvvvvvvv..LLLLLLLLLLL..',
      '.vvvv..vvvvvvvLLLLLLL..LLLL.',
      '.vvv...vvvvvvvLLLLLLL...LLL.',
      '.vvv...oooooooooooooo...LLL.',
      'oooo....................oooo',
      'oooo....................oooo',
    ].map(row => `.${row}.`),
    ['..vvvLLL..', '.vvvvLLLL.', 'vv.vvLL.LL', 'v..vvLL..L', 'o..oooo..o'],
    { view: [2, 22, Infinity] },
  ),
  elf: hat(
    'Elf’s hat',
    4,
    1,
    [
      '...........oo...',
      '........GG.oo...',
      '......GGGGGG....',
      '.....GGGGGGG....',
      '....GGGGGGGG....',
      '...GGGGGGGGGG...',
      '..GGGGGGGGGGGG..',
      '.rrrrrrrrrrrrrr.',
      '.rrrrrrrrrrrrrr.',
    ],
    ['......oo', '...GG.oo', '..GGGG..', '..GGGGG.', '.GGGGGG.', 'rrrrrrrr'],
  ),
  sheep: hat(
    'Sheep’s wool',
    -3,
    4,
    [
      '.......wwwwww....wwwwww.......',
      '.....wwwwwwwwwwwwwwwwwwww.....',
      '....wwwwwwwwwwwwwwwwwwwwww....',
      '...wwwwwwwwwwwwwwwwwwwwwwww...',
      '...wwwwwwwwwwwwwwwwwwwwwwww...',
      'kkkkwwwwwwwwwwwwwwwwwwwwwwkkkk',
      'kkkk.wwww..wwwwwwww..wwww.kkkk',
      '.kk........................kk.',
    ],
    ['..ww..ww..', '.wwwwwwww.', '.wwwwwwww.', 'kwwwwwwwwk', 'k.xixxix.k', '..xixxix..'],
    { view: [0, 24, Infinity, 4] },
  ),
  cow: hat(
    'Cow’s horns',
    -3,
    5,
    [
      '....hh..................hh....',
      '....hhh................hhh....',
      '.....hhh..............hhh.....',
      '......hhhhkkkkkkkkkkhhhh......',
      '.......kkkkkkkkkkkkkkkk.......',
      'kkkk....kkkkkkkkkkkkkk....kkkk',
      'kkkkk....................kkkkk',
      '.kkk......................kkk.',
    ],
    ['h........h', 'hh......hh', '.hhkkkkhh.', 'k..kkkk..k', 'kk.xxxx.kk'],
    { view: [2, 22, Infinity, 3] },
  ),
  pig: hat(
    'Pig’s ears',
    0,
    2,
    [
      '.cccc..............cccc.',
      'cccccc............cccccc',
      'cCCCccc..........cccCCCc',
      'ccCCcccc........ccccCCcc',
      '.cCCccccccccccccccccCCc.',
      '.ccccc............ccccc.',
    ],
    ['cc......cc', 'ccc....ccc', 'cCcccccCcc', '.cxxxxxxc.'],
    { back: { C: 'c' } },
  ),
  hen: hat(
    'Hen’s comb',
    6,
    1,
    [
      '.....rr.....',
      '.rr.rrrr.rr.',
      'rrrrrrrrrrrr',
      'rrrrrrrrrrrr',
      'rrrrrrrrrrrr',
      '.rrrrrrrrrr.',
    ],
    ['...rr...', 'r.rrrr.r', 'rrrrrrrr', 'rrrrrrrr', '.rrrrrr.'],
  ),
  shell: hat(
    'Eggshell',
    2,
    3,
    [
      '......wwwwwwww......',
      '....wwwwwwwwwwww....',
      '..wwwwwwwwwwwwwwww..',
      '.wwwwwwwwwwwwwwwwww.',
      'wwwwwwwwwwwwwwwwwwww',
      'wwwwwwwwwwwwwwwwwwww',
      'wwwwwwwwwwwwwwwwwwww',
      'www..wwww..wwww..www',
      '.w....ww....ww....w.',
    ],
    ['...wwww...', '.wwwwwwww.', 'wwwwwwwwww', 'wwwwwwwwww', 'w.ww..ww.w'],
    { view: [0, 24, Infinity, 4] },
  ),
  ball: hat(
    'Football',
    6,
    1,
    [
      '...wwwwww...',
      '..wwwkkwww..',
      '.wwwkkkkwww.',
      'wwwwkkkkwwww',
      'wkwwwkkwwwkw',
      'wkkwwwwwwkkw',
      'wkkwwwwwwkkw',
      '.wwwwkkwwww.',
      '..wwkkkkww..',
      '...wkkkkw...',
    ],
    ['..wwww..', '.wwkkww.', 'wwwkkwww', 'kwwwwwwk', '.wwkkww.', '..wkkw..'],
  ),
  clapper: hat(
    'Clapperboard',
    3,
    1,
    [
      '............WWkkWW',
      '.......kkWWkkWWk..',
      '..kWWkkWWkkWWk....',
      '.kkWWkkWWk........',
      '.WWkkWWkkWWkkWWkk.',
      '.kkkkkkkkkkkkkkkk.',
      '.kkWWWWWWkkWWWWkk.',
      '.kkkkkkkkkkkkkkkk.',
      '.kkWWWWkkkkWWWWkk.',
      '.kkkkkkkkkkkkkkkk.',
    ],
    ['......kWWk', '..kWWkkWW.', 'kWWkkW....', 'kkWWkkWWkk', 'kkkkkkkkkk', 'kWWWWkWWWk', 'kkkkkkkkkk'],
  ),
}

// ---- Clothes ----

/** `view` is there if his eyes have more room above it, or less, than above a collar. */
type Clothes = { name: string; body: (x: number, y: number, h: number) => void; arm?: (x: number, y: number, isRight: boolean) => void; icon: Picture; view?: View }
/** How far under the top of his head clothes begin. His eyes stay clear of them. */
const COLLAR = 10
/**
 * Clothes in one color, with whatever `front` draws on them. It gets where his left side is, which goes round with him as
 * he turns, and out of sight as he has his back to us, and where the collar is.
 */
const clothes = (
  name: string,
  icon: readonly string[],
  letter: string,
  front: (at: number, top: number, hem: number) => void,
  arm?: Clothes['arm'],
): Clothes => ({
  name,
  icon: small(icon),
  ...(arm && { arm }),
  body: (x, y, h) =>
    within(x, y + COLLAR, x + 24, y + h, () => {
      if (letter === 'w') r(x, y + COLLAR, 24, 20, LINE)
      if (letter === 'w') put(x + thin(), y + COLLAR, 24 - 2 * thin(), h - COLLAR - thin(), PAPER)
      else if (letter !== '') r(x, y + COLLAR, 24, 20, ink(letter))
      front(x + paint.turned, y + COLLAR, y + h)
    }),
})
/** What is all around something goes round with him, and comes in from the other side. */
const allRound = (at: number, spots: readonly (readonly [number, number])[], draw: (x: number, down: number, i: number) => void): void =>
  [-24, 0, 24].forEach(by => spots.forEach(([x, down], i) => draw(at + by + x, down, i)))
/** A whole sleeve, up to his hand, with a cuff of another color if it has one. */
export const sleeve =
  (letter: string, cuff = letter): Clothes['arm'] =>
  (x, y, isRight) => {
    const from = isRight ? x : x + 2
    if (letter === 'w') r(from, y, 3, 4, LINE)
    put(from, letter === 'w' ? y + thin() : y, 3, letter === 'w' ? 4 - 2 * thin() : 4, ink(letter))
    if (cuff !== letter) r(x + 2, y, 1, 4, ink(cuff))
  }
/** The opening at the neck: `rows` rows, the first `wide` wide and each two less, in the middle of him. */
const vee = (at: number, top: number, wide: number, rows: number, letter: string, lapel = ''): void =>
  times(rows, i => {
    const [x, w] = [at + 12 - wide / 2 + i, wide - i * 2]
    if (lapel !== '') r(x - 2, top + i, w + 4, 1, ink(lapel))
    if (w > 0) r(x, top + i, w, 1, ink(letter))
  })
/** A cape's two sides, wider the lower they are, behind whatever he wears in front. */
const flare = (x: number, y: number, h: number, color: string, trim = color): void =>
  within(x - 3, y + COLLAR + 2, x + 27, y + h + 2, () =>
    times(3, i => {
      ;[x - 1 - i, x + 22 + i].forEach(left => {
        r(left, y + 12 + i * 2, 3, 20, color)
        r(left, y + h + 1, 3, 1, trim)
      })
    }),
  )

const BOW = picture('rrr..rrr', 'rrrRRrrr', 'rrr..rrr')
const STRINGS = picture('WW.WW', '.WWW.', 'WW.WW')
const TEN = picture('W.WWW', 'W.W.W', 'W.W.W', 'W.WWW')
const STAR = picture('..o..', 'ooooo', '.ooo.', '.o.o.')

/** Something he is inside of: wider than he is, from `left` pixels out to each side. */
const around = (x: number, y: number, h: number, out: number, draw: (hem: number) => void): void =>
  within(x - out, y + COLLAR, x + 24 + out, y + h + 1, () => draw(y + h))
/** The top of a sheet with somebody under it. */
const GHOST = picture('.......wwwwwwwwwwwwww.......', '....wwwwwwwwwwwwwwwwwwww....', '..wwwwwwwwwwwwwwwwwwwwwwww..', '.wwwwwwwwwwwwwwwwwwwwwwwwww.', ...Array<string>(6).fill('.wwwwwwwwwwwwwwwwwwwwwwwwww.'))
/** An animal he is all inside of, with his face out of it: its fur or its feathers, and its belly. */
const HOOD: View = [3, 21, 9, 3]
const hooded = (x: number, y: number, h: number, letter: string, belly: string): void => {
  r(x + 3, y - 1, 18, 1, ink(letter))
  r(x, y, 24, isBack() ? h : 3, ink(letter))
  // A mini looks at its laptop, and its face is a little to that side.
  const aside = paint.fit === undefined ? 0 : 1
  r(x, y + 3, 3 + aside, h - 3, ink(letter))
  r(x + 21 + aside, y + 3, 3 - aside, h - 3, ink(letter))
  r(x, y + COLLAR - 1, 24, h - COLLAR + 1, ink(letter))
  within(x, y, x + 24, y + h, () => {
    r(x + 6 + paint.turned, y + COLLAR + 1, 12, 20, ink(belly))
    r(x + 4 + paint.turned, y + COLLAR + 2, 16, 20, ink(belly))
  })
}

export const CLOTHES: Record<string, Clothes> = {
  chef: clothes(
    'Chef’s jacket',
    ['wwwppppwww', 'wwwwwwwwww', 'wwwkwwkwww', 'wwwwwwwwww', 'wwwkwwkwww', 'wwwwwwwwww'],
    'w',
    (at, top) => {
      r(at + 6, top, 12, 1, PALE)
      times(4, i => {
        r(at + 8, top + 2 + i * 2, 1, 1, ink('k'))
        r(at + 15, top + 2 + i * 2, 1, 1, ink('k'))
      })
      put(at + 17.5, top + 1, 0.5, 16, LINE)
    },
    sleeve('w'),
  ),
  hivis: clothes('Hi-vis vest', ['LyLxxxxLyL', 'LyLLkkLLyL', 'yyyyyyyyyy', 'yyyyyyyyyy', 'LyLLkkLLyL', 'LyLLkkLLyL'], '', (at, top) => {
    r(at - 24, top, 72, 20, ink('L'))
    ;[4, 18].forEach(x => r(at + x, top, 2, 20, GRAY))
    r(at - 24, top + 3, 72, 2, GRAY)
    r(at + 8, top, 8, 1, CLAY)
    r(at + 11.5, top + 1, 1, 20, ink('k'))
  }),
  sheriff: clothes(
    'Sheriff',
    ['TTTxxxxTTT', 'TTThhhhToT', 'TTThhhhooo', 'TTThhhhToT', 'TTThhhhTTT', 'TTThhhhTTT'],
    'T',
    (at, top) => {
      r(at + 8, top, 8, 20, ink('h'))
      r(at + 10, top, 4, 1, CLAY)
      r(at + 7, top, 1, 20, ink('d'))
      r(at + 16, top, 1, 20, ink('d'))
      STAR(at + 18, top + 1)
    },
    sleeve('h'),
  ),
  wizard: clothes(
    'Wizard’s robe',
    ['vvoxxxxovv', 'vvvoxxovvv', 'vYvvoovvvv', 'vvvvoovvYv', 'vvYvoovvvv', 'vvvvoovvvv'],
    'v',
    (at, top) => {
      vee(at, top, 8, 3, 'x', 'o')
      r(at + 11, top + 4, 2, 14, GOLD)
      allRound(at, [[3, 2], [19, 3], [6, 5]], (x, down) => r(x, top + down, 1, 1, ink('Y')))
    },
    sleeve('v', 'o'),
  ),
  space: clothes(
    'Space suit',
    ['yyyyyyyyyy', 'wwwwwwwwww', 'wyyyyyyyyw', 'wyryoybbyw', 'wyyyyyyyyw', 'wwwwwwwwww'],
    'w',
    (at, top) => {
      r(at - 24, top, 72, 1, GRAY)
      r(at + 6, top + 2, 12, 4, GRAY)
      r(at + 7, top + 3, 2, 2, RED)
      r(at + 10, top + 3, 2, 2, GOLD)
      r(at + 13, top + 3, 4, 2, BLUE)
    },
    sleeve('w', 'b'),
  ),
  robe: {
    name: 'Royal robe',
    icon: small(['.wkwwwwkw.', '.wwkwwkww.', '.rrroorrr.', 'rrrroorrrr', 'rrrroorrrr', 'wwwwwwwwww']),
    arm: sleeve('r', 'w'),
    body: (x, y, h) => {
      const at = x + paint.turned
      flare(x, y, h, RED, PAPER)
      within(x, y + COLLAR, x + 24, y + h, () => {
        r(x, y + 10, 24, 20, RED)
        r(at + 11, y + 12, 2, 20, GOLD)
      })
      r(x, y + 10, 24, 2, PAPER)
      ;[2, 7, 16, 21].forEach((spot, i) => within(x, y, x + 24, y + 30, () => r(at + spot, y + 10 + (i % 2), 1, 1, ink('k'))))
    },
  },
  gown: clothes(
    'Graduation gown',
    ['kkokxxkokk', 'kkookkookk', 'kkookkookk', 'kkookkookk', 'kkookkookk', 'kkkkkkkkkk'],
    'k',
    (at, top) => {
      vee(at, top, 6, 3, 'x')
      times(6, i => {
        r(at + 5 + Math.min(i, 3), top + i, 3, 1, GOLD)
        r(at + 16 - Math.min(i, 3), top + i, 3, 1, GOLD)
      })
      r(at + 8, top + 6, 3, 10, GOLD)
      r(at + 13, top + 6, 3, 10, GOLD)
    },
    sleeve('k'),
  ),
  karate: clothes(
    'Karate suit',
    ['wwlxxxxlww', 'wwwlxxlwww', 'wwwwllwwww', 'kkkkkkkkkk', 'wwwkwwkwww', 'wwwkwwkwww'],
    'w',
    (at, top) => {
      vee(at, top, 6, 3, 'x', 'l')
      r(at - 24, top + 3, 72, 2, ink('k'))
      r(at + 9, top + 5, 2, 3, ink('k'))
      r(at + 13, top + 5, 2, 3, ink('k'))
    },
    sleeve('w'),
  ),
  bee: clothes('Bee', ['oooooooooo', 'oooooooooo', 'dddddddddd', 'dddddddddd', 'oooooooooo', 'oooooooooo', 'dddddddddd'], 'o', (at, top) =>
    times(4, i => r(at - 24, top + 1 + i * 4, 72, 2, ink('d'))),
  ),
  gift: {
    name: 'Present',
    icon: small(['mmmmrrmmmm', 'mmmmrrmmmm', 'rrrrrrrrrr', 'rrrrrrrrrr', 'mmmmrrmmmm', 'mmmmrrmmmm']),
    body: (x, y, h) =>
      around(x, y, h, 1, hem => {
        r(x - 1, y + 10, 26, hem - y - 9, MINT)
        r(x + 10, y + 10, 4, 20, RED)
        r(x - 1, y + 13, 26, 2, RED)
      }),
  },
  tuxedo: clothes(
    'Tuxedo',
    ['kkrrWWrrkk', 'kkrrRRrrkk', 'kkrrWWrrkk', 'kkKWWWWKkk', 'kkKWiiWKkk', 'kkKWWWWKkk'],
    'k',
    (at, top) => {
      r(at + 7, top, 10, 20, ink('K'))
      r(at + 8, top, 8, 20, PAPER)
      if (dressed.isTied !== true) BOW(at + 8, top)
      ;[4, 6, 8].forEach(down => r(at + 11.5, top + down, 1, 1, INK))
    },
    sleeve('k', 'w'),
  ),
  waistcoat: clothes(
    'Waistcoat and tie',
    ['TdWWggWWdT', 'TTdWggWdTT', 'TTTdggdTTT', 'TTTTggTTTT', 'TTTTooTTTT', 'TTTTTTTTTT'],
    'T',
    (at, top) => {
      vee(at, top, 8, 4, 'W', 'd')
      if (dressed.isTied !== true) {
        r(at + 11, top, 2, 5, GREEN)
        r(at + 10, top + 5, 4, 1, GREEN)
      }
      ;[7, 9].forEach(down => r(at + 11, top + down, 2, 1, GOLD))
      ;[3, 17].forEach(x => r(at + x, top + 4, 4, 1, ink('d')))
    },
    sleeve('w'),
  ),
  hawaii: clothes(
    'Holiday shirt',
    ['qWqxxxxqqq', 'WWWqxxqqoq', 'qWqqqqqooo', 'qqqoqqqqoq', 'qqoooqqWqq', 'qqqoqqWWWq', 'qqqqqqqWqq'],
    'q',
    (at, top) => {
      vee(at, top, 8, 3, 'x')
      allRound(at, [[2, 1], [19, 0], [15, 3], [6, 4], [21, 5], [12, 7]], (x, down, i) => {
        const color = i % 2 === 0 ? PAPER : GOLD
        r(x, top + down, 3, 1, color)
        r(x + 1, top + down - 1, 1, 3, color)
      })
    },
    sleeve('q'),
  ),
  raincoat: clothes(
    'Raincoat',
    ['YOOxxxxOOY', 'YYOOOOOOYY', 'YYYYOOYYYY', 'YYYYOOYYYY', 'YOOYOOYOOY', 'YYYYOOYYYY'],
    'Y',
    (at, top) => {
      r(at + 4, top, 16, 2, ink('O'))
      r(at + 9, top, 6, 1, CLAY)
      r(at + 11, top + 2, 2, 14, ink('O'))
      r(at + 2, top + 5, 6, 1, ink('O'))
      r(at + 16, top + 5, 6, 1, ink('O'))
    },
    sleeve('Y', 'O'),
  ),
  bathrobe: clothes(
    'Bathrobe',
    ['bbWxxxxWbb', 'bbbWxxWbbb', 'bbbbWWbbbb', 'WWWWWWWWWW', 'bbbbWWbbbb', 'bbbbbWbbbb'],
    'b',
    (at, top) => {
      vee(at, top, 6, 4, 'x', 'w')
      r(at - 24, top + 4, 72, 1, PAPER)
      r(at + 10, top + 4, 4, 2, PAPER)
      r(at + 13, top + 5, 1, 3, PAPER)
    },
    sleeve('b', 'w'),
  ),
  breton: clothes(
    'Striped jumper',
    ['wwwwwwwwww', 'nnnnnnnnnn', 'wwwwwwwwww', 'nnnnnnnnnn', 'wwwwwwwwww', 'nnnnnnnnnn', 'wwwwwwwwww'],
    'w',
    (at, top) => times(5, i => r(at - 24, top + 1 + i * 2, 72, 1, ink('n'))),
    (x, y, isRight) => {
      sleeve('w')?.(x, y, isRight)
      r(isRight ? x : x + 2, y + 1, 3, 1, ink('n'))
      r(isRight ? x : x + 2, y + 3, 3, 1, ink('n'))
    },
  ),
  skeleton: clothes(
    'Skeleton',
    ['kkkkWWkkkk', 'kWWWWWWWWk', 'kkkkWWkkkk', 'kWWWWWWWWk', 'kkkkWWkkkk', 'kkWWWWWWkk'],
    'k',
    (at, top) => {
      r(at + 11, top, 2, 20, PAPER)
      ;[16, 14, 10].forEach((w, i) => r(at + 12 - w / 2, top + 1 + i * 2, w, 1, PAPER))
      r(at + 7, top + 8, 10, 2, PAPER)
    },
    (x, y, isRight) => {
      sleeve('k')?.(x, y, isRight)
      r(isRight ? x : x + 2, y + 1.5, 3, 1, PAPER)
    },
  ),
  christmas: clothes(
    'Christmas jumper',
    ['rrrrrrrrrr', 'WWrrrWWrrr', 'rrWWWrrWWW', 'rrrrrrrrrr', 'gggggggggg', 'rWWrrrWWrr'],
    'r',
    (at, top) => {
      times(12, i => r(at - 24 + i * 6, top + 2, 3, 1, PAPER))
      times(12, i => r(at - 21 + i * 6, top + 3, 3, 1, PAPER))
      r(at - 24, top + 5, 72, 2, GREEN)
      times(12, i => r(at - 23 + i * 6, top + 8, 2, 1, PAPER))
    },
    sleeve('r', 'g'),
  ),
  santa: clothes(
    'Santa suit',
    ['rrWWWWWWrr', 'rrrrWWrrrr', 'kkkooookkk', 'kkkooookkk', 'rrrrWWrrrr', 'rrrrWWrrrr'],
    'r',
    (at, top) => {
      r(at + 10, top, 4, 20, PAPER)
      r(at + 6, top, 12, 1, PAPER)
      r(at - 24, top + 3, 72, 2, ink('k'))
      r(at + 9, top + 3, 6, 2, GOLD)
    },
    sleeve('r', 'w'),
  ),
  hoodie: clothes(
    'Hoodie',
    ['vVVxxxxVVv', 'vvVWVVWVvv', 'vvvWvvWvvv', 'vvvvvvvvvv', 'vvVVVVVVvv', 'vVVVVVVVVv'],
    'v',
    (at, top) => {
      r(at + 4, top, 16, 2, ink('V'))
      r(at + 8, top, 8, 1, CLAY)
      r(at + 9, top + 1, 1, 3, PAPER)
      r(at + 14, top + 1, 1, 3, PAPER)
      r(at + 6, top + 5, 12, 9, ink('V'))
    },
    sleeve('v'),
  ),
  varsity: clothes(
    'Varsity jacket',
    ['rrrWWWWrrr', 'rrrrWWrooo', 'rrrrWWrorr', 'rrrrWWrorr', 'rrrrWWrooo', 'rrrrWWrrrr'],
    'r',
    (at, top) => {
      r(at + 6, top, 12, 1, PAPER)
      r(at + 11, top + 1, 2, 20, PAPER)
      picture('oooo', 'oo..', 'oo..', 'oooo')(at + 16, top + 2)
    },
    sleeve('w', 'r'),
  ),
  heart: clothes(
    'Heart T-shirt',
    ['wwwxxxxwww', 'wwrrwwrrww', 'wwrrrrrrww', 'wwrrrrrrww', 'wwwrrrrwww', 'wwwwrrwwww', 'wwwwwwwwww'],
    'w',
    (at, top) => {
      r(at + 8, top, 8, 1, CLAY)
      picture('.rr.rr.', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...')(at + 8.5, top + 1)
    },
    sleeve('w'),
  ),
  strawberry: clothes('Strawberry', ['GGGGGGGGGG', 'rGGrGGrGGr', 'rrrrrrrrrr', 'rYrrrYrrYr', 'rrrYrrrYrr', 'rrrrrrrrrr', 'rrYrrrYrrr'], 'r', (at, top) => {
    r(at - 24, top, 72, 1, ink('G'))
    times(12, i => r(at - 24 + i * 6, top + 1, 4, 1, ink('G')))
    times(12, i => r(at - 23 + i * 6, top + 2, 2, 1, ink('G')))
    allRound(at, [[4, 4], [10, 3], [16, 4], [21, 3], [7, 6], [13, 6], [19, 6]], (x, down) => r(x, top + down, 1, 1, ink('Y')))
  }),
  lab: clothes(
    'Lab coat',
    ['wwqqqqqqww', 'wwwqqqqwww', 'wwwwqqwwww', 'wwwwlwwrww', 'wwwwlwpppw', 'wwwwlwwwww'],
    'w',
    (at, top, hem) => {
      vee(at, top, 8, 4, 'q', 'l')
      vee(at, top, 8, 4, 'q')
      times(4, i => r(at + 6 + i, top + i, 1, 1, PALE))
      put(at + 11.5, top + 4, 1, hem - top - 4, LINE)
      r(at + 17, top + 3, 4, 2, PALE)
      r(at + 18, top + 2, 1, 2, RED)
    },
    sleeve('w'),
  ),
  scrubs: clothes(
    'Scrubs',
    ['mmgxxxxgmm', 'mmmgxxgmmm', 'mmmmggmmmm', 'mmmmmmmmmm', 'mmmmmmgggm', 'mmmmmmmmmm'],
    'm',
    (at, top) => {
      vee(at, top, 8, 4, 'x', 'g')
      r(at + 17, top + 3, 4, 4, GREEN)
      r(at + 17, top + 4, 4, 3, MINT)
    },
    sleeve('m'),
  ),
  dungarees: clothes('Dungarees', ['.uu....uu.', '.uo....ou.', '.uuuuuuuu.', '.uubbbbuu.', 'uuubbbbuuu', 'uuuuuuuuuu', 'uuuuuuuuuu'], '', (at, top, hem) => {
    // The straps are the same from behind, without the bib. However squashed he is, there is a waist.
    const x = at - paint.turned
    r(x + 4, top, 3, 4, ink('u'))
    r(x + 17, top, 3, 4, ink('u'))
    r(at + 4, top + 2, 16, 14, ink('u'))
    r(x, Math.min(top + 4, hem - 1), 24, 14, ink('u'))
    r(at + 5, top + 2, 1, 1, GOLD)
    r(at + 18, top + 2, 1, 1, GOLD)
    r(at + 9, top + 3, 6, 3, ink('b'))
  }),
  apron: clothes('Striped apron', ['.u......u.', 'uuwwuuwwuu', 'uuwwuuwwuu', 'uuwwuuwwuu', 'uuwwuuwwuu', 'uuwwuuwwuu', 'uuwwuuwwuu'], '', (at, top, hem) => {
    r(at + 6, top, 1, 3, PAPER)
    r(at + 17, top, 1, 3, PAPER)
    // It is tied behind him.
    const x = at - paint.turned
    r(x, Math.min(top + 4, hem - 1), 24, 1, PAPER)
    if (isBack()) STRINGS(x + 9.5, top + 3)
    times(7, i => r(at + 5 + i * 2, top + 1, 2, 20, i % 2 === 0 ? ink('u') : PAPER))
  }),
  football: clothes(
    'Football shirt',
    ['uuWxxxxWuu', 'uuuuuuuuuu', 'uuWuWWWuuu', 'uuWuWuWuuu', 'uuWuWuWuuu', 'uuWuWWWuuu', 'uuuuuuuuuu'],
    'u',
    (at, top) => {
      r(at + 7, top, 10, 1, PAPER)
      r(at + 9, top, 6, 1, CLAY)
      TEN(at + 9, top + 2)
    },
    sleeve('u', 'w'),
  ),
  hero: {
    name: 'Superhero',
    icon: small(['.rrrrrrrr.', 'rrbbbbbbrr', 'rrbboobbrr', 'rrboooobrr', 'rrboooobrr', 'rrbobbobrr', 'rrbbbbbbrr']),
    arm: sleeve('b'),
    body: (x, y, h) => {
      flare(x, y, h, RED)
      within(x, y + COLLAR, x + 24, y + h, () => {
        r(x, y + 10, 24, 20, RED)
        // From behind there is only his cape.
        if (isBack()) return
        r(x + 2, y + 11, 20, 20, BLUE)
        STAR(x + paint.turned + 9.5, y + 12)
      })
    },
  },
  pyjamas: clothes(
    'Pyjamas',
    ['bWbWxxWbWb', 'bWbbuubbWb', 'bWbbbbbbWb', 'bWbbuubbWb', 'bWbbbbbbWb', 'bWbbuubbWb'],
    'b',
    (at, top) => {
      times(24, i => put(at - 24 + i * 3, top, 1, 20, ink('p')))
      vee(at, top, 6, 2, 'x', 'w')
      r(at + 11, top + 3, 2, 1, PAPER)
      r(at + 11, top + 5, 2, 1, PAPER)
    },
    sleeve('b', 'w'),
  ),
  melon: clothes('Watermelon', ['rrrrrrrrrr', 'rirrrirrir', 'rrrrrrrrrr', 'rrrirrrirr', 'rrrrrrrrrr', 'WWWWWWWWWW', 'gggggggggg'], 'r', (at, top, hem) => {
    allRound(at, [[3, 1], [9, 2], [15, 1], [20, 2], [6, 4], [12, 5], [18, 4]], (x, down) => r(x, top + down, 1, 1, INK))
    r(at - 24, hem - 2, 72, 1, PAPER)
    r(at - 24, hem - 1, 72, 1, GREEN)
  }),
  box: {
    name: 'Cardboard box',
    icon: small(['hhhhhhhhhh', 'tttthhtttt', 'tttthhtttt', 'tttthhtttt', 'tttthhtttt', 'tttthhtttt']),
    body: (x, y, h) =>
      around(x, y, h, 2, hem => {
        r(x - 2, y + 10, 28, hem - y - 9, ink('t'))
        r(x - 2, y + 10, 28, 1, ink('h'))
        r(x + 10, y + 10, 4, 20, ink('h'))
      }),
  },
  ring: {
    name: 'Rubber ring',
    icon: small(['..rrwwrr..', '.rrrwwrrr.', 'rr......rr', 'ww......ww', 'rr......rr', '.rrrwwrrr.', '..rrwwrr..']),
    view: [0, 24, 11],
    body: (x, y) => {
      // Behind his laptop it is up just far enough to see.
      const top = Math.min(y + 12, (paint.lid ?? Infinity) - 2)
      times(5, i => {
        const left = x - 3 + i * 6
        if (i % 2 === 1) edge(left, top, 6, 5)
        r(left, top, 6, 5, i % 2 === 0 ? RED : PAPER)
      })
    },
  },
  snowman: {
    name: 'Snowman',
    icon: small(['.wwwwwwww.', 'wwwwkkwwww', 'wwwwwwwwww', 'wwwwkkwwww', 'wwwwwwwwww', 'wwwwkkwwww', '.wwwwwwww.']),
    arm: sleeve('w'),
    body: (x, y, h) => {
      const at = x + paint.turned
      r(x - 1, y + 11, 26, h - 11, LINE)
      r(x, y + 10, 24, h - 10, LINE)
      put(x + thin(), y + 10, 24 - 2 * thin(), h - 10 - thin(), PAPER)
      put(x - 1 + thin(), y + 11 + thin(), 26 - 2 * thin(), h - 12 - thin() * 2, PAPER)
      within(x, y + 10, x + 24, y + h, () => [1, 4, 7].forEach(down => r(at + 11, y + 10 + down, 2, 2, ink('k'))))
    },
  },
  ghost: {
    name: 'Ghost',
    icon: small(['..wwwwww..', '.wwwwwwww.', '.wwiwwiww.', '.wwiwwiww.', '.wwwwwwww.', '.wwwwwwww.', '.w.ww.ww..']),
    view: [0, 24, Infinity],
    body: (x, y, h) => {
      GHOST(x - 2, y - 3)
      const hem = y + h
      edge(x - 1, y + 10, 26, h - 9)
      r(x - 1, y + 5, 26, h - 4, PAPER)
      ;[0, 9, 18].forEach(from => {
        edge(x - 1 + from, hem, 7, 3)
        r(x - 1 + from, hem - 1, 7, 4, PAPER)
      })
    },
  },
  penguin: {
    name: 'Penguin',
    icon: small(['.kkkkkkkk.', 'kkxxkkxxkk', 'kkxixxixkk', 'kkkxxxxkkk', 'kkwwwwwwkk', 'kwwwwwwwwk', 'kwwwwwwwwk']),
    arm: sleeve('k'),
    view: HOOD,
    body: (x, y, h) => hooded(x, y, h, 'k', 'w'),
  },
  duckling: {
    name: 'Duck suit',
    icon: small(['....YY....', '.YYYYYYYY.', 'YYxxxxxxYY', 'YYxixxixYY', 'YYxxaaxxYY', 'YYYYYYYYYY', 'OYYYYYYYYO']),
    arm: sleeve('Y', 'O'),
    view: HOOD,
    body: (x, y, h) => hooded(x, y, h, 'Y', 'h'),
  },
  cow: clothes('Cow', ['wwwwwwwwkk', 'wkkwwwwwkk', 'kkkkwwwwww', 'wkkwwwkkww', 'wwwwwkkkkw', 'wwwwwwkkww'], 'w', (at, top) => {
    allRound(at, [[0, 0]], x => {
      r(x + 1, top + 1, 6, 4, ink('k'))
      r(x + 2, top, 4, 6, ink('k'))
      r(x + 13, top + 3, 7, 3, ink('k'))
      r(x + 14, top + 2, 4, 5, ink('k'))
      r(x + 20, top, 4, 2, ink('k'))
    })
  }, sleeve('w')),
  fleece: {
    name: 'Fleece',
    icon: small(['.www..www.', 'wwwwwwwwww', 'wwlwwwwlww', 'wwwwlwwwww', 'wwwwwwwlww', 'wwwwwwwwww', '.www..www.']),
    body: (x, y, h) =>
      around(x, y, h, 3, hem => {
        const tall = hem - y - 10
        const puffs = [
          [-2, 0, 28, tall - 2],
          [-3, 2, 30, tall - 5],
          [0, 2, 6, tall - 2],
          [9, 2, 6, tall - 2],
          [18, 2, 6, tall - 2],
        ] as const
        puffs.forEach(([left, top, w, high]) => edge(x + left, y + 10 + top, w, high))
        puffs.forEach(([left, top, w, high]) => put(x + left, y + 10 + top, w, high, PAPER))
        ;[[3, 2], [15, 1], [9, 4], [20, 4]].forEach(([left = 0, top = 0]) => r(x + left + paint.turned, y + 10 + top, 3, 1, LINE))
      }),
  },
}

// ---- Accessories ----

/**
 * `over` goes in front of his hat as well. `floor` is the top of what it can stand on: his arm, or his laptop. `mouth` is how
 * far under the top of his head his mouth is with it, if that isn't up above it, and `isOnMouth` for what is right where it is.
 * `isTied` is something around his neck.
 */
type Accessory = {
  name: string
  body?: (x: number, y: number, h: number) => void
  face?: (left: number, y: number, gap: number) => void
  over?: (x: number, y: number, floor: number) => void
  icon: Picture
  view?: View
  mouth?: number
  isOnMouth?: boolean
  isSealed?: boolean
  isTied?: boolean
}
/** Around his neck, just above where his clothes begin. */
const NECK = { view: [0, 24, 9], isTied: true } as const
/** What hangs down his front goes round one side of him as he turns. */
const onFront = (x: number, draw: (x: number) => void): void => {
  if (isBack()) return
  if (paint.turned === 0) draw(x)
  else within(x, -100, x + 24, 100, () => draw(x + paint.turned))
}
const RING = ['..####..', '.#....#.', '#......#', '#......#', '#......#', '#......#', '.#....#.', '..####..']
const ringOf = (letter: string, glass = '.'): Picture =>
  picture(
    ...RING.map((row, j) => row.replace(/(?<=#)\.+(?=#)/g, inside => (j === 0 || j === 7 ? inside : glass.repeat(inside.length))).replaceAll('#', letter)),
  )

const GOLD_RING = ringOf('o')
const PLAIN_RING = ringOf('k')
const GLASS_RING = ringOf('o', 'p')
const SPECS = ringOf('k', 'w')
/** The middle of his face. */
const nose = (left: number, gap: number): number => Math.round(left) + gap / 2 + 1

const MOUSTACHE = picture('..ddd..ddd..', '.dddddddddd.', 'dddddddddddd', 'ddd..dd..ddd')
const NOSE = picture('.rr.', 'rrrr', 'rrrr', '.rr.')
const HEART = picture('.ccc..ccc.', 'cccccccccc', 'cccccccccc', 'cccccccccc', '.cccccccc.', '..cccccc..', '...cccc...', '....cc....')
const BOW_TIE = picture('uuu......uuu', 'uuuuunnuuuuu', 'uuuuunnuuuuu', 'uuuuunnuuuuu', 'uuu......uuu')
const MEDAL = picture('uuu....uuu', '.uuu..uuu.', '..uuuuuu..', '..oooooo..', '.ooOOOOoo.', '.oOoooOoo.', '.ooOOOOoo.', '..oooooo..')
const BADGE = picture('gg......gg', '.gg....gg.', '..gggggg..', 'wwwwwwwwww', 'wuuwllllww', 'wuuwwwwwww', 'wuuwlllwww', 'wwwwwwwwww')
const KNOT = picture('....rrrr....', '...rrRRrr...', '..rrrRRrrr..', '.rrrr..rrrr.', '.rrr....rrr.', '..r......r..')
const TIE = picture('.uuuu.', '.uuuu.', '..uu..', '.uuuu.', '.bbbb.', 'uuuuuu', 'bbbbbb', 'uuuuuu', '.uuuu.', '..uu..')
const BELL = picture('.oo.', 'oooo', 'oiio', '.oo.')
const BEARD = picture(
  'ww....................ww',
  'ww......wwwwwwww......ww',
  'wwwwwwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwwwwwww',
  '.wwwwwwwwwwwwwwwwwwwwww.',
  '..wwwwwwwwwwwwwwwwwwww..',
  '....wwwwwwwwwwwwwwww....',
  '......wwwwwwwwwwww......',
  '.........wwwwww.........',
)
const PENCIL = picture('ccpYYYYYYYhk', 'ccpYYYYYYYhk')
const PATCH = picture('iiiiiiii', 'iiiiiiii', 'iiiiiiii', 'iiiiiiii', '.iiiiii.', '..iiii..')
const BIRD = picture('.bbb...', 'bibbb..', 'aabbbb.', '.bwbbbb', '.wwbbbb', '..wbb.b')
const STETHOSCOPE = picture('kk..........kk', 'kk..........kk', '.kk........kk.', '..kk......kk..', '...kkkkkkkk...', '......kk......', '......kk......', '.....pppp.....', '.....pppp.....')
const SNOUT = picture('..cccccc..', '.cccccccc.', 'ccCCccCCcc', 'ccCCccCCcc', '.cccccccc.', '..cccccc..')
const BEAK = picture('...aaaa...', '.aaaaaaaa.', 'aaaaaaaaaa', 'AAAAAAAAAA', '.AAAAAAAA.')
/** The same on either side of him, spelled out as it is on the left, `across` wide and from `up` rows under the top of his head. */
const pair = (across: number, up: number, ...rows: readonly string[]): ((x: number, y: number) => void) => {
  const [left, right] = [picture(...rows), picture(...rows.map(row => [...row].reverse().join('')))]

  return (x, y) => {
    left(x - across, y + up)
    right(x + 24, y + up)
  }
}
const WINGS = pair(9, 1, '.www.....', 'wwwww....', 'wwwwwww..', '.wwwwwwww', '.wwwwwwww', '...wwwwww', '....wwwww')
const BAT_WINGS = pair(9, 1, 'v........', 'vv.....vv', 'vvvv.vvvv', 'vvvvvvvvv', '.vvvvvvvv', '.vv.vv.vv', '.v...v..v')

export const ACCESSORIES: Record<string, Accessory> = {
  monocleChain: {
    name: 'Monocle on a chain',
    icon: small(['..oooo....', '.o....o...', '.o....o...', '.o....o...', '..ooooo...', '......o...', '.......o..']),
    face: (left, y, gap) => {
      const x = left + gap
      times(4, i => r(x + 4, y + 6 + i * 1.5, 1, 1, GOLD))
      GOLD_RING(x - 3, y - 2)
    },
  },
  monoclePlain: {
    name: 'Plain monocle',
    icon: small(['..kkkk..', '.k....k.', 'k......k', 'k......k', 'k......k', '.k....k.', '..kkkk..']),
    face: (left, y, gap) => PLAIN_RING(left + gap - 3, y - 2),
  },
  monocleGlass: {
    name: 'Monocle with glass',
    icon: small(['..oooo..', '.obbWbo.', 'obbbWbbo', 'obbbbbbo', 'obbbbbbo', '.obbbbo.', '..oooo..']),
    face: (left, y, gap) => {
      GLASS_RING(left + gap - 3, y - 2)
      r(left + gap + 2, y - 1, 1, 2, PAPER)
    },
  },
  glasses: {
    name: 'Round glasses',
    icon: small(['.kk....kk.', 'kWWk..kWWk', 'kWWkkkkWWk', 'kWWk..kWWk', '.kk....kk.']),
    face: (left, y, gap) => {
      r(left + 4, y + 1, gap - 6, 1, ink('k'))
      SPECS(left - 3, y - 2)
      SPECS(left + gap - 3, y - 2)
    },
  },
  shades: {
    name: 'Sunglasses',
    icon: small(['kkkkkkkkkk', 'kKkk..kKkk', 'kkkk..kkkk', '.kk....kk.']),
    face: (left, y, gap) => {
      r(left - 4, y - 1, gap + 10, 1, ink('k'))
      ;[left, left + gap].forEach(x => {
        r(x - 3, y - 1, 8, 5, ink('k'))
        r(x - 2, y + 4, 6, 1, ink('k'))
        r(x - 2, y, 1, 2, ink('K'))
      })
    },
  },
  cinema: {
    name: '3D glasses',
    icon: small(['wwwwwwwwww', 'weewwwwffw', 'weew..wffw', 'weew..wffw', 'wwww..wwww']),
    face: (left, y, gap) => {
      r(left - 4, y - 2, gap + 10, 3, PAPER)
      ;[left, left + gap].forEach((x, i) => {
        r(x - 4, y - 2, 10, 8, PAPER)
        r(x - 3, y - 1, 8, 6, i === 0 ? ink('e') : ink('f'))
      })
    },
  },
  hearts: {
    name: 'Heart glasses',
    icon: small(['cc.cccc.cc', 'cccccccccc', 'cccccccccc', '.ccc..ccc.', '..c....c..']),
    face: (left, y, gap) => {
      r(left + 4, y, gap - 6, 1, ink('c'))
      HEART(left - 4, y - 2)
      HEART(left + gap - 4, y - 2)
    },
  },
  patch: {
    name: 'Eyepatch',
    icon: small(['........ii', '......ii..', 'iiiiii....', 'iiiiii....', 'iiiiii....', '.iiii.....']),
    body: (x, y) => times(6, i => r(x + i * 4, y + 6 - i, 4, 1, INK)),
    face: (left, y) => PATCH(left - 3, y - 1),
  },
  mask: {
    name: 'Hero mask',
    icon: small(['rr......rr', 'rrrrrrrrrr', 'rrirrrrirr', 'rrirrrrirr', '.rrr..rrr.']),
    face: (left, y, gap) => {
      r(left - 3, y - 1, gap + 8, 4, RED)
      ;[left, left + gap].forEach(x => r(x - 3, y - 1, 8, 6, RED))
      r(left - 4, y - 2, 4, 3, RED)
      r(left + gap + 2, y - 2, 4, 3, RED)
    },
  },
  snorkel: {
    name: 'Snorkel',
    icon: small(['.........a', 'kkkkkkk..a', 'kbbbbbk..a', 'kbbbbbk..a', 'kbbbbbk..a', 'kkkkkkk..a', '......aaaa']),
    face: (left, y, gap) => {
      r(left + gap + 7, y - 9, 2, 16, ink('a'))
      r(left + gap + 3, y + 6, 6, 2, ink('a'))
      r(left - 4, y - 2, gap + 10, 8, ink('k'))
      r(left - 3, y - 1, gap + 8, 6, ink('b'))
    },
  },
  moustache: {
    name: 'Moustache',
    icon: small(['.ddd..ddd.', 'dddddddddd', 'dddddddddd', 'dd..dd..dd']),
    isOnMouth: true,
    face: (left, y, gap) => MOUSTACHE(nose(left, gap) - 6, y + 4),
  },
  beard: {
    name: 'White beard',
    icon: small(['w........w', 'w..wwww..w', 'wwwwwwwwww', 'wwwwwwwwww', '.wwwwwwww.', '..wwwwww..', '....ww....']),
    view: [2, 22, 8],
    mouth: 14,
    body: (x, y) => onFront(x, at => BEARD(at, y + 6)),
  },
  redNose: {
    name: 'Red nose',
    icon: small(['.rrrr.', 'rccrrr', 'rcrrrr', 'rrrrrr', 'rrrrrr', '.rrrr.']),
    isOnMouth: true,
    face: (left, y, gap) => {
      NOSE(nose(left, gap) - 2, y + 3)
      put(nose(left, gap) - 1, y + 4, 1, 1, ink('c'))
    },
  },
  cheeks: {
    name: 'Rosy cheeks',
    icon: small(['xxxxxxxxxx', 'xxixxxxixx', 'xxixxxxixx', 'cccxxxxccc', 'cccxxxxccc', 'xxxxxxxxxx']),
    face: (left, y, gap) => [left - 3, left + gap + 1].forEach(x => r(x, y + 5, 4, 2, ink('c'))),
  },
  whiskers: {
    name: 'Whiskers',
    icon: small(['xxxxxxxxxx', 'xxixxxxixx', 'xxixxxxixx', 'iiixccxiii', 'xxxxxxxxxx', 'iiixxxxiii', 'xxxxxxxxxx']),
    isOnMouth: true,
    face: (left, y, gap) => {
      const at = nose(left, gap)
      r(at - 1.5, y + 4, 3, 2, ink('c'))
      ;[5, 7].forEach((down, i) => {
        r(left - 3 - i, y + down, 5, 1, INK)
        r(left + gap + i, y + down, 5, 1, INK)
      })
    },
  },
  surgical: {
    name: 'Face mask',
    icon: small(['W.bbbbbb.W', '.WbbbbbbW.', '..bWWWWb..', '..bbbbbb..', '..bWWWWb..', '.WbbbbbbW.', 'W.bbbbbb.W']),
    view: [0, 24, 8],
    isSealed: true,
    body: (x, y) => {
      r(x, y + 8, 24, 1, PAPER)
      r(x, y + 12, 24, 1, PAPER)
    },
    face: (left, y, gap) => {
      const at = nose(left, gap)
      r(at - 7, y + 4.5, 14, 6, ink('b'))
      put(at - 5, y + 6.5, 10, 0.5, PAPER)
      put(at - 5, y + 8.5, 10, 0.5, PAPER)
    },
  },
  pencil: {
    name: 'Pencil behind his ear',
    icon: small(['cclYYYYYhk', 'cclYYYYYhk', 'cclYYYYYhk']),
    view: [0, 24, Infinity, 3],
    over: (x, y) => PENCIL(x + 16, y + 1),
  },
  scarf: {
    name: 'Scarf',
    icon: small(['rrhhrrhhrr', 'rrhhrrhhrr', 'rrhhrrhhrr', '.....rrr..', '.....hhh..', '.....rrr..', '.....hhh..']),
    ...NECK,
    body: (x, y) => {
      onFront(x, at => times(3, i => r(at + 15, y + 12 + i * 2, 5, 2, i % 2 === 0 ? RED : ink('h'))))
      times(5, i => r(x - 1 + i * 6, y + 9, i === 4 ? 2 : 6, 3, i % 2 === 0 ? RED : ink('h')))
    },
  },
  bowTie: {
    name: 'Bow tie',
    icon: small(['uu......uu', 'uuuunnuuuu', 'uuuunnuuuu', 'uuuunnuuuu', 'uu......uu']),
    ...NECK,
    body: (x, y) => onFront(x, at => BOW_TIE(at + 6, y + 9)),
  },
  tie: { name: 'Tie', icon: small(['.uuuu.', '..uu..', '.bbbb.', '.uuuu.', '.bbbb.', '.uuuu.', '..uu..']), ...NECK, body: (x, y) => onFront(x, at => TIE(at + 9, y + 9)) },
  bandana: {
    name: 'Neckerchief',
    icon: small(['rrrrrrrrrr', 'rrrrrrrrrr', '...rRRr...', '..rrRRrr..', '.rrr..rrr.', '.rr....rr.']),
    ...NECK,
    body: (x, y) => {
      r(x, y + 9, 24, 2, RED)
      onFront(x, at => KNOT(at + 6, y + 10))
    },
  },
  medal: {
    name: 'Gold medal',
    icon: small(['.uu....uu.', '..uu..uu..', '...uoou...', '..oOOOOo..', '..oOooOo..', '..oOOOOo..', '...oooo...']),
    ...NECK,
    body: (x, y) => onFront(x, at => MEDAL(at + 7, y + 9)),
  },
  badge: {
    name: 'Work badge',
    icon: small(['.gg....gg.', '..gg..gg..', '.wwwwwwww.', '.wuuwllww.', '.wuuwwwww.', '.wuuwllww.', '.wwwwwwww.']),
    ...NECK,
    body: (x, y) => onFront(x, at => BADGE(at + 7, y + 9)),
  },
  bell: {
    name: 'Collar with a bell',
    icon: small(['rrrrrrrrrr', 'rrrrrrrrrr', '...oooo...', '..oooooo..', '..ooiioo..', '...oooo...']),
    ...NECK,
    body: (x, y) => {
      r(x, y + 9, 24, 2, RED)
      onFront(x, at => BELL(at + 10, y + 10))
    },
  },
  bird: {
    name: 'Little bird',
    icon: small(['..bbb...', '.bibbb..', 'aabbbbb.', '.bWbbbbb', '.WWbbbbb', '..WWbb.b', '...a.a..']),
    view: [2, 24, Infinity],
    over: (x, _, floor) => BIRD(x - 5, floor - 6),
  },
  wings: { name: 'Angel wings', icon: small(['w........w', 'www....www', 'wwww..wwww', '.www..www.', '..ww..ww..']), body: WINGS },
  bat: { name: 'Bat wings', icon: small(['v........v', 'vvv.vv.vvv', 'vvvvvvvvvv', '.vvvvvvvv.', '.v.vvvv.v.', '....vv....']), body: BAT_WINGS },
  stethoscope: {
    name: 'Stethoscope',
    icon: small(['k........k', 'kk......kk', '.kk....kk.', '..kkkkkk..', '....kk....', '....pppp..', '....pppp..']),
    view: [0, 24, 9],
    body: (x, y) => onFront(x, at => STETHOSCOPE(at + 5, y + 9)),
  },
  snout: {
    name: 'Pig’s snout',
    icon: small(['.cccccccc.', 'cccccccccc', 'ccCCccCCcc', 'ccCCccCCcc', 'cccccccccc', '.cccccccc.']),
    isOnMouth: true,
    face: (left, y, gap) => SNOUT(nose(left, gap) - 5, y + 3),
  },
  beak: {
    name: 'Beak',
    icon: small(['...aaaa...', '.aaaaaaaa.', 'aaaaaaaaaa', 'AAAAAAAAAA', '.AAAAAAAA.', '...AAAA...']),
    isOnMouth: true,
    face: (left, y, gap) => BEAK(nose(left, gap) - 5, y + 3),
  },
}

// ---- One thing on another ----

const REDS = ['robe', 'gift', 'christmas', 'santa', 'varsity', 'strawberry', 'melon', 'hero']
const YELLOWS = ['bee', 'raincoat', 'duckling']
const BLUES = ['dungarees', 'apron', 'football']
const DARKS = ['suit', 'gown', 'tuxedo', 'skeleton', 'penguin']
const [DARK_RED, DARK_BLUE, DARK_GOLD] = ['#7a1a26', '#26344f', '#8f5d3b'] as const
/** What melts into which clothes, and under which hats, and the color of the thin line around it then. */
const LINED: Readonly<Record<string, readonly (readonly [color: string, on: readonly string[], under?: readonly string[]])[]>> = {
  bandana: [[DARK_RED, REDS]],
  bell: [[DARK_RED, REDS]],
  scarf: [[DARK_RED, REDS]],
  mask: [[DARK_RED, [], ['headband', 'headscarf']]],
  medal: [[DARK_GOLD, YELLOWS], [DARK_BLUE, BLUES]],
  bowTie: [[DARK_BLUE, BLUES]],
  tie: [[DARK_BLUE, BLUES]],
  shades: [[INK, ['penguin']]],
  cinema: [[LINE, ['ghost'], ['space', 'egg', 'shell', 'sheep']]],
  stethoscope: [[PALE, DARKS]],
  monocleChain: [[DARK_GOLD, ['duckling']]],
  monocleGlass: [[DARK_GOLD, ['duckling']]],
}
/** The color of the line around an accessory, if it needs one with these clothes and this hat. */
export const lineAround = (accessory = '', clothes = '', hat = ''): string | undefined =>
  (Object.hasOwn(LINED, accessory) ? LINED[accessory] : undefined)?.find(([, on, under = []]) => on.includes(clothes) || under.includes(hat))?.[0]
/** Draws something with a thin line around it, or without. */
export const lined = (draw: () => void, color: string | undefined): void => {
  if (color === undefined) return draw()
  const pieces = drawnBy(draw)
  const by = thin()
  pieces.forEach(([x, y, w, h]) => put(x - by, y - by, w + by * 2, h + by * 2, color))
  pieces.forEach(([x, y, w, h, its]) => put(x, y, w, h, its))
}

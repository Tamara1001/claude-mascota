import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Change, Everyone, Unkept } from '../../types'
import { everyoneFrom, favouritesFrom, isSameEveryone, NOBODY } from './wardrobe'

export { everyoneFrom, isSameEveryone } from './wardrobe'

/**
 * What everyone wears, and the favourites: the only things kept from one session to the next. A session has them in
 * `$.state`, for the drawing and for the window they are picked in, and all sessions share them in `$.store`, which may be
 * slow, or out of order. Nothing waits for it, and what it can't take goes on counting here until it can.
 */

/** Until it has been looked up here, there is nothing. */
export const closet = atom({ plugin: 'mascota', key: 'outfit' } as const, null as Everyone | null)
export const favourites = atom({ plugin: 'mascota', key: 'favourites' } as const, [] as readonly Everyone[])
/** Held by the engine as well, so that a reload loses nothing. */
const unkeptThere = atom({ plugin: 'mascota', key: 'unkept' } as const, null as Unkept | null)
const WORN = 'outfit'
const SAVED = 'favourites'

let unkept: Unkept = { changes: [] }
/** What was last picked here, and the favourites as the store last had them. */
let picked = NOBODY
let known: readonly Everyone[] | undefined
/** How many times anything was picked here, and the favourites changed here or in the store: what was looked up before that is old. */
let picks = 0
let turns = 0

const changed = (list: readonly Everyone[], { is, everyone }: Change): readonly Everyone[] => {
  const others = list.filter(one => !isSameEveryone(one, everyone))

  return favouritesFrom(is === 'saved' ? [everyone, ...others] : others)
}
const isSameList = (one: readonly Everyone[], other: readonly Everyone[]): boolean =>
  one.length === other.length && one.every((everyone, i) => isSameEveryone(everyone, other[i] ?? NOBODY))
/** The favourites as they are here, with what the store doesn't have yet. */
async function showFavourites($: EngineInterface): Promise<void> {
  const now = await read($, favourites)
  known ??= favouritesFrom(now)
  const list = unkept.changes.reduce(changed, known)
  // Read as it is written, so whichever write lands last holds the latest.
  if (!isSameList(now, list)) await update($, favourites, () => unkept.changes.reduce(changed, known ?? list))
}

/** Tries at writing the favourites while other sessions do the same. */
const TRIES = 20
let isPutting = false
/** Puts away for all sessions what isn't yet, one thing at a time. If it can't, the next message tries again. */
async function putAway($: EngineInterface): Promise<void> {
  if (isPutting || (unkept.worn === undefined && unkept.changes.length === 0)) return
  isPutting = true
  try {
    for (let tries = 0; unkept.worn !== undefined || unkept.changes.length > 0; ) {
      const { worn, changes } = unkept
      if (worn !== undefined) {
        await $.store.set(WORN, worn)
        if (unkept.worn === worn) unkept = { changes: unkept.changes }
        continue
      }
      // Changed as it is now, and only written if it still is: another session may have saved one of its own.
      const { value, version } = await $.store.get(SAVED, { isVersioned: true })
      const next = changes.reduce(changed, favouritesFrom(value))
      const { isSet } = await $.store.set(SAVED, next, { ifVersion: version })
      if (!isSet && ++tries < TRIES) continue
      if (!isSet) return
      turns += 1
      known = next
      unkept = { ...unkept, changes: unkept.changes.slice(changes.length) }
    }
  } finally {
    isPutting = false
    await update($, unkeptThere, () => unkept).catch(() => undefined)
    await showFavourites($).catch(() => undefined)
  }
}

/** Has everyone wear this from now on: here at once, and in the other sessions from their next message. */
export async function wearOn($: EngineInterface, everyone: Everyone): Promise<void> {
  if (Object(everyone) !== everyone) return
  picks += 1
  picked = everyoneFrom(everyone)
  unkept = { ...unkept, worn: picked }
  await Promise.all([update($, closet, () => picked), update($, unkeptThere, () => unkept)]).catch(() => undefined)
  void putAway($).catch(() => undefined)
}
async function changeFavourites($: EngineInterface, is: Change['is'], given: Everyone): Promise<void> {
  const everyone = everyoneFrom(given)
  if (isSameEveryone(everyone, NOBODY)) return
  turns += 1
  unkept = { ...unkept, changes: [...unkept.changes, { is, everyone }] }
  await showFavourites($).catch(() => undefined)
  await update($, unkeptThere, () => unkept).catch(() => undefined)
  void putAway($).catch(() => undefined)
}
/** Puts what everyone wears first among the favourites. The same is never there twice, and the oldest goes once there are too many. */
export async function saveLook($: EngineInterface, everyone: Everyone): Promise<void> {
  await changeFavourites($, 'saved', everyone)
}
/** Takes it out of the favourites. */
export async function forgetLook($: EngineInterface, everyone: Everyone): Promise<void> {
  await changeFavourites($, 'forgotten', everyone)
}

/** What was last picked, in this session or another, unless the store can't say. */
async function lookUp($: EngineInterface): Promise<Everyone | undefined> {
  if (unkept.worn !== undefined) return picked
  try {
    return everyoneFrom(await $.store.get(WORN))
  } catch {
    return undefined
  }
}
async function lookUpFavourites($: EngineInterface): Promise<readonly Everyone[] | undefined> {
  try {
    return favouritesFrom(await $.store.get(SAVED))
  } catch {
    return undefined
  }
}
/** What to draw everyone in. */
export async function wornNow($: EngineInterface): Promise<Everyone> {
  return (await read($, closet)) ?? (await lookUp($)) ?? NOBODY
}

/** Takes over what was last picked and saved, in this session or another. If there is no telling, it stays as it is. */
export async function lookAgain($: EngineInterface): Promise<void> {
  void putAway($).catch(() => undefined)
  const before = [picks, turns]
  const [worn, saved] = await Promise.all([lookUp($), lookUpFavourites($)])
  // Something picked meanwhile is newer than what was looked up.
  if (saved !== undefined && turns === before[1]) known = saved
  await showFavourites($).catch(() => undefined)
  const now = await read($, closet)
  const next = worn ?? now ?? NOBODY
  if (now === null || !isSameEveryone(everyoneFrom(now), next)) await update($, closet, latest => (picks === before[0] ? next : latest))
}
/** The same after a reload: what was picked just before it may not have been put away yet. */
export async function lookAfterReload($: EngineInterface): Promise<void> {
  const left = await read($, unkeptThere).catch(() => null)
  if (left !== null && picks === 0 && turns === 0) {
    const changes = left.changes.map(({ is, everyone }) => ({ is, everyone: everyoneFrom(everyone) }))
    if (left.worn !== undefined) picked = everyoneFrom(left.worn)
    unkept = { ...(left.worn !== undefined && { worn: picked }), changes }
  }
  await lookAgain($)
}

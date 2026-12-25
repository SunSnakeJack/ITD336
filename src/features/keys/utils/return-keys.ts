import type { MyKeyRequest } from '../key.types'

export type ReturnTarget = { id: string; startsAt: string; endsAt: string }
export type ReturnPlan = { targets: ReturnTarget[]; later: ReturnTarget[] }
export type ReturnResult = { done: ReturnTarget[]; failed: ReturnTarget[]; error?: string }

const HELD = ['APPROVED', 'IN_USE']
const byStart = (a: ReturnTarget, b: ReturnTarget) => Date.parse(a.startsAt) - Date.parse(b.startsAt)
const slim = ({ id, startsAt, endsAt }: ReturnTarget) => ({ id, startsAt, endsAt })

/** One return closes every request of this room that has started; later ones are kept. */
export function planReturn(clicked: ReturnTarget & { roomCode: string }, mine: MyKeyRequest[], now: number): ReturnPlan {
  const room = mine.filter(item => item.roomCode === clicked.roomCode && HELD.includes(item.status))
  const targets = room.filter(item => item.canReturn && Date.parse(item.startsAt) <= now)
  // The request the viewer pressed is always part of the return; the server has the last word.
  const all = targets.some(item => item.id === clicked.id) ? targets : [...targets, clicked]
  return {
    targets: all.map(slim).sort(byStart),
    later: room.filter(item => Date.parse(item.startsAt) > now && item.id !== clicked.id).map(slim).sort(byStart),
  }
}

/** Returns one request at a time, so a failure never hides what was already closed. */
export async function returnEach(targets: ReturnTarget[], send: (id: string) => Promise<unknown>): Promise<ReturnResult> {
  const result: ReturnResult = { done: [], failed: [] }
  for (const target of targets) {
    try {
      await send(target.id)
      result.done.push(target)
    } catch (error) {
      result.failed.push(target)
      result.error = error instanceof Error ? error.message : String(error)
    }
  }
  return result
}

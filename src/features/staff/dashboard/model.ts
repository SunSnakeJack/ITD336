import { isOverdueKey, staffUsageStatus } from '../reporting/staff-usage.utils'
import type { approvalBoxes } from '../approvals/model'
import type { ApprovalBox } from '../approvals/StaffApprovalsPage'
import type { StaffUsageRow } from '../reporting/staff-usage.types'

export type BlockTone = 'held' | 'late' | 'booked' | 'done' | 'pending'
export interface DayBlock { id: string; roomId: string; label: string; tone: BlockTone; start: number; end: number; lane: number; title: string }

const zone = 'Asia/Bangkok'
const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: zone })
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: zone })
const HIDDEN = ['REJECTED', 'CANCELLED', 'EXPIRED', 'NO_SHOW', 'SUPERSEDED']

export const dayOf = (time: number | string | Date) => dayKey.format(new Date(time))

/** Calendar arithmetic on a yyyy-mm-dd key. */
export const addDays = (day: string, amount: number) => new Date(Date.parse(`${day}T12:00:00Z`) + amount * 86_400_000).toISOString().slice(0, 10)

export interface BoxTarget { blockIds: string[]; day?: string }

/** What each listed row of a box points at on the timeline. The timeline never goes before today, so older days give no `day`. */
export function boxTargets(box: ApprovalBox, data: ReturnType<typeof approvalBoxes>, rows: StaffUsageRow[], now: number) {
  const today = dayOf(now)
  const reachable = (starts: string[]) => starts.map(dayOf).filter(day => day >= today).sort()[0]
  if (box === 'overdue') {
    const late = rows.filter(row => isOverdueKey(row, now))
    return new Map<string, BoxTarget>(data.overdue.map(room => {
      const mine = late.filter(row => row.roomId === room.roomId)
      return [room.roomId, { blockIds: mine.map(row => row.transactionId), day: reachable(mine.map(row => row.startsAt)) }]
    }))
  }
  const items = box === 'keys'
    ? data.keys.map(item => ({ id: item.id, startsAt: item.startsAt }))
    : data[box].map(row => ({ id: row.transactionId, startsAt: row.startsAt }))
  return new Map<string, BoxTarget>(items.map(item => [item.id, { blockIds: [item.id], day: reachable([item.startsAt]) }]))
}

/** Minutes after midnight, Bangkok time. */
export function minutesOfDay(time: number) {
  const [hour, minute] = clock.format(time).split(':').map(Number)
  return hour * 60 + minute
}

function describe(row: StaffUsageRow, now: number): [BlockTone, string] | null {
  const status = staffUsageStatus(row, now)
  if (HIDDEN.includes(status)) return null
  if (row.returnedAt || ['RETURNED', 'RETURNED_LATE', 'COMPLETED'].includes(status)) return ['done', 'คืนแล้ว']
  if (status === 'LATE') return ['late', 'เลยเวลา']
  if (status.startsWith('PENDING')) return ['pending', 'รออนุมัติ']
  if (Date.parse(row.startsAt) > now) return ['booked', 'จองไว้']
  if (row.source === 'BOOKING') return Date.parse(row.endsAt) < now ? ['done', 'สิ้นสุดแล้ว'] : ['held', 'กำลังใช้']
  return ['held', 'ถืออยู่']
}

/** One day's bookings and key use as timeline blocks (today unless `day` is given); overlapping blocks of one room take separate lanes. */
export function dayBlocks(rows: StaffUsageRow[], now: number, day = dayKey.format(now)): DayBlock[] {
  const blocks: DayBlock[] = []
  const lanes = new Map<string, number[]>()
  const todays = rows.filter(row => dayKey.format(new Date(row.startsAt)) === day)
  for (const row of [...todays].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))) {
    const state = describe(row, now)
    if (!state) continue
    const start = minutesOfDay(Date.parse(row.startsAt))
    const end = dayKey.format(new Date(row.endsAt)) === day ? minutesOfDay(Date.parse(row.endsAt)) : 24 * 60
    const ends = lanes.get(row.roomId) ?? []
    let lane = ends.findIndex(value => value <= start)
    if (lane < 0) lane = ends.length
    ends[lane] = end
    lanes.set(row.roomId, ends)
    const [tone, label] = state
    const title = `${row.roomCode} ${clock.format(new Date(row.startsAt))}–${clock.format(new Date(row.endsAt))} ${label} · ${row.userName}`
    blocks.push({ id: row.transactionId, roomId: row.roomId, label, tone, start, end, lane, title })
  }
  return blocks
}

/** 8:00–18:00, widened to whole hours when something today falls outside it. */
export function dayWindow(blocks: DayBlock[]) {
  const first = Math.min(8, ...blocks.map(block => Math.floor(block.start / 60)))
  const last = Math.max(18, ...blocks.map(block => Math.ceil(block.end / 60)))
  return { first, last }
}

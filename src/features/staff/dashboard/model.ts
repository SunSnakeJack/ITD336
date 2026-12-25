import { staffUsageStatus } from '../reporting/staff-usage.utils'
import type { StaffUsageRow } from '../reporting/staff-usage.types'

export type BlockTone = 'held' | 'late' | 'booked' | 'done' | 'pending'
export interface DayBlock { id: string; roomId: string; label: string; tone: BlockTone; start: number; end: number; lane: number; title: string }

const zone = 'Asia/Bangkok'
const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: zone })
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: zone })
const HIDDEN = ['REJECTED', 'CANCELLED', 'EXPIRED', 'NO_SHOW', 'SUPERSEDED']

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

/** Today's bookings and key use as timeline blocks; overlapping blocks of one room take separate lanes. */
export function dayBlocks(rows: StaffUsageRow[], now: number): DayBlock[] {
  const today = dayKey.format(now)
  const blocks: DayBlock[] = []
  const lanes = new Map<string, number[]>()
  const todays = rows.filter(row => dayKey.format(new Date(row.startsAt)) === today)
  for (const row of [...todays].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))) {
    const state = describe(row, now)
    if (!state) continue
    const start = minutesOfDay(Date.parse(row.startsAt))
    const end = dayKey.format(new Date(row.endsAt)) === today ? minutesOfDay(Date.parse(row.endsAt)) : 24 * 60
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

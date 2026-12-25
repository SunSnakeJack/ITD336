import { applyRequestStatuses, isOverdueKey, staffUsageStatus } from '../reporting/staff-usage.utils'
import type { StaffUsageRow } from '../reporting/staff-usage.types'
import type { StaffKeyRequest } from '../staff-key-request.service'

export interface OverdueRoom { roomId: string; roomCode: string; count: number; users: string[]; oldestEndsAt: string }

const PENDING = ['PENDING', 'PENDING_APPROVAL', 'PENDING_STARTED']
const bangkokDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' })

export function approvalBoxes(rows: StaffUsageRow[], requests: StaffKeyRequest[], now: number) {
  const effective = applyRequestStatuses(rows, new Map(requests.map(request => [request.id, request])))
  const keys = requests.filter(({ status }) => status === 'PENDING_APPROVAL' || status === 'PENDING_STARTED')
  const meetings = effective.filter(row => row.source === 'BOOKING' && row.roomCategory === 'MEETING'
    && PENDING.includes(staffUsageStatus(row, now)))
  // There is no hand-over step, so an approved key counts as held from its start time.
  const holding = effective.filter(row => (row.source === 'KEY_REQUEST' || row.source === 'KEY_LOAN') && !row.returnedAt
    && ['APPROVED', 'IN_USE', 'CHECKED_OUT'].includes(staffUsageStatus(row, now))
    && Date.parse(row.startsAt) <= now && Date.parse(row.endsAt) >= now)
  const rooms = new Map<string, OverdueRoom>()
  for (const row of effective.filter(item => isOverdueKey(item, now))) {
    const room = rooms.get(row.roomId) ?? { roomId: row.roomId, roomCode: row.roomCode, count: 0, users: [], oldestEndsAt: row.endsAt }
    room.count += 1
    if (!room.users.includes(row.userName)) room.users.push(row.userName)
    if (Date.parse(row.endsAt) < Date.parse(room.oldestEndsAt)) room.oldestEndsAt = row.endsAt
    rooms.set(row.roomId, room)
  }
  const today = bangkokDay.format(now)
  const returned = effective.filter(row => row.returnedAt && bangkokDay.format(new Date(row.returnedAt)) === today)
  return { keys, meetings, holding, overdue: [...rooms.values()], returned }
}

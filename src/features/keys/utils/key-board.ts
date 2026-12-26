import type { ScheduleRoom } from '../../schedules/schedule.types'
import type { MyKeyRequest, PublicKeyRequestHistoryItem } from '../key.types'
import { bangkokClock, bangkokDateKey } from './key-catalog-time'

export type KeyBoardStatus = 'available' | 'booked' | 'pending' | 'taken' | 'overdue' | 'closed'

export const KEY_BOARD_LABELS: Record<KeyBoardStatus, string> = {
  available: 'อยู่ที่แผง',
  booked: 'มีการจอง',
  pending: 'รออนุมัติ',
  taken: 'ถูกเบิกไป',
  overdue: 'เลยเวลาคืน',
  closed: 'ปิดให้บริการ',
}

export interface KeyBoardInput {
  room: Pick<ScheduleRoom, 'code' | 'active'>
  serviceClosed: boolean
  events: Array<{ startsAt: string; endsAt: string }>
  history: PublicKeyRequestHistoryItem[]
  mine: MyKeyRequest[]
  now: Date
}

export interface KeyBoardState {
  status: KeyBoardStatus
  detail: string
  own?: MyKeyRequest
}

const OPEN = ['APPROVED', 'IN_USE']
const WAITING = ['PENDING_APPROVAL', 'PENDING_STARTED']
const range = (item: { startsAt: string; endsAt: string }) =>
  `${bangkokClock(item.startsAt)}–${bangkokClock(item.endsAt)} น.`

export function keyBoardState({ room, serviceClosed, events, history, mine, now }: KeyBoardInput): KeyBoardState {
  if (!room.active || serviceClosed) return { status: 'closed', detail: 'ไม่เปิดรับคำขอ' }
  const time = now.getTime()
  const today = bangkokDateKey(now)
  const isToday = (value: string) => bangkokDateKey(value) === today
  const started = (item: { startsAt: string }) => Date.parse(item.startsAt) <= time
  const ended = (item: { endsAt: string }) => Date.parse(item.endsAt) <= time

  // The viewer's own request wins, because it decides which actions the row offers.
  const own = mine.filter(item => item.roomCode === room.code
    && (item.canReturn || (item.canCancel && isToday(item.startsAt))))
  const held = own.find(item => item.canReturn && OPEN.includes(item.status))
  if (held) return ended(held)
    ? { status: 'overdue', detail: `คุณ · สิ้นสุด ${bangkokClock(held.endsAt)} น.`, own: held }
    : { status: 'taken', detail: `คุณ ใช้อยู่ ${range(held)}`, own: held }
  const waiting = own.find(item => WAITING.includes(item.status))
  if (waiting) return { status: 'pending', detail: `คุณ รออนุมัติ ${range(waiting)}`, own: waiting }

  const open = history.filter(item => OPEN.includes(item.status))
  const late = open.find(item => ended(item) && isToday(item.endsAt))
  if (late) return { status: 'overdue', detail: `ผู้ใช้อื่น · สิ้นสุด ${bangkokClock(late.endsAt)} น.` }
  const current = open.find(item => started(item) && !ended(item))
  if (current) return { status: 'taken', detail: `ผู้ใช้อื่น ใช้อยู่ ${range(current)}` }

  const upcoming = own.find(item => item.status === 'APPROVED' && !ended(item))
  if (upcoming) return { status: 'booked', detail: `คุณ จองไว้ ${range(upcoming)}`, own: upcoming }
  const next = [...events].filter(item => !ended(item))
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0]
  if (next) return { status: 'booked', detail: `มีการจอง ${range(next)}` }
  return { status: 'available', detail: 'ไม่มีรายการจองวันนี้' }
}

/** Second line of a board row: an idle key also says how long it stays free. */
export function keyBoardDetail({ status, detail, schedule, available }: {
  status: KeyBoardStatus; detail: string; schedule: string; available: string[]
}): string {
  if (schedule !== 'ready' && status !== 'closed') return 'ยังไม่มีข้อมูลตาราง'
  return status === 'available' && available.length ? `ว่างถึง ${available[0].slice(6, 11)} น.` : detail
}

/** An overdue key that still has a free slot later today can be booked for that slot. */
export const offersLaterSlot = ({ status, own, requestPath }: { status: KeyBoardStatus; own?: MyKeyRequest; requestPath?: string }) =>
  status === 'overdue' && !own && Boolean(requestPath)
export const LATE_KEY_WARNING = 'กุญแจยังไม่ถูกคืน อาจรับไม่ได้ตามเวลา'

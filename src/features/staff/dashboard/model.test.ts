import { expect, it } from 'vitest'
import type { StaffUsageRow } from '../reporting/staff-usage.types'
import { approvalBoxes } from '../approvals/model'
import { addDays, boxTargets, dayBlocks, dayWindow } from './model'

const now = Date.parse('2026-12-25T14:30:00+07:00')
const row = (id: string, from: string, to: string, extra: Partial<StaffUsageRow> = {}): StaffUsageRow => ({
  transactionId: id, source: 'KEY_REQUEST', roomId: 'r', roomCode: 'S2407', roomName: 'Lab', roomCategory: 'GENERAL_LAB',
  purpose: '', userName: 'ผู้ใช้', startsAt: `2026-12-25T${from}:00+07:00`, endsAt: `2026-12-25T${to}:00+07:00`,
  returnedAt: null, status: 'APPROVED', ...extra,
})

it('names each block of today by its state and leaves out closed requests', () => {
  const blocks = dayBlocks([
    row('late', '09:00', '10:00'), row('held', '14:00', '16:00'), row('booked', '16:00', '17:00'),
    row('done', '11:00', '12:00', { status: 'RETURNED', returnedAt: '2026-12-25T05:00:00Z' }),
    row('meeting', '13:00', '17:00', { source: 'BOOKING', roomId: 'm', roomCategory: 'MEETING' }),
    row('rejected', '08:00', '09:00', { status: 'REJECTED' }),
    row('yesterday', '08:00', '09:00', { startsAt: '2026-12-24T01:00:00Z', endsAt: '2026-12-24T02:00:00Z' }),
  ], now)
  expect(Object.fromEntries(blocks.map(block => [block.id, block.label]))).toEqual({
    late: 'เลยเวลา', held: 'ถืออยู่', booked: 'จองไว้', done: 'คืนแล้ว', meeting: 'กำลังใช้',
  })
})

it('separates overlapping blocks and widens the hours when needed', () => {
  const blocks = dayBlocks([row('a', '07:30', '10:00'), row('b', '09:00', '19:00')], now)
  expect(blocks.map(block => block.lane)).toEqual([0, 1])
  expect(dayWindow(blocks)).toEqual({ first: 7, last: 19 })
})

it('shows another day on request', () => {
  const tomorrow = row('next', '09:00', '10:00', { startsAt: '2026-12-26T02:00:00Z', endsAt: '2026-12-26T03:00:00Z' })
  expect(dayBlocks([tomorrow], now)).toEqual([])
  expect(dayBlocks([tomorrow], now, addDays('2026-12-25', 1)).map(block => block.label)).toEqual(['จองไว้'])
})

it('points rows at their blocks on their own day, including earlier days', () => {
  const rows = [
    row('today', '09:00', '10:00'),
    row('older', '09:00', '10:00', { roomId: 'e', startsAt: '2026-12-20T02:00:00Z', endsAt: '2026-12-20T05:00:00Z' }),
    row('old', '09:00', '10:00', { roomId: 'e', startsAt: '2026-12-24T02:00:00Z', endsAt: '2026-12-24T05:00:00Z' }),
  ]
  const targets = boxTargets('overdue', approvalBoxes(rows, [], now), rows, now)
  expect(targets.get('r')).toEqual({ blockIds: ['today'], day: '2026-12-25' })
  // The room row reads "ค้างจาก" the oldest due item, so it opens that item's day.
  expect(targets.get('e')).toEqual({ blockIds: ['older', 'old'], day: '2026-12-20' })
  expect(dayBlocks(rows, now, '2026-12-20').map(block => [block.id, block.label])).toEqual([['older', 'เลยเวลา']])
})

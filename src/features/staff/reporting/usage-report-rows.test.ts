import { describe, expect, it } from 'vitest'
import { toUsageReportRows } from './usage-report-rows'
import type { StaffUsageRow } from './staff-usage.types'

const base: StaffUsageRow = {
  transactionId: 't1', source: 'KEY_REQUEST', roomId: 'r', roomCode: 'S2407', roomName: 'S2407', roomCategory: 'GENERAL_LAB',
  purpose: 'สอน', userName: 'ผู้ใช้', startsAt: '2026-11-13T02:00:00Z', endsAt: '2026-11-13T05:00:00Z', returnedAt: '2026-11-13T04:52:00Z', status: 'RETURNED',
}
const now = Date.parse('2026-11-20T00:00:00Z')
const build = (...rows: Partial<StaffUsageRow>[]) =>
  toUsageReportRows(rows.map((patch, index) => ({ ...base, transactionId: `t${index}`, ...patch })), row => row.purpose, now)

describe('toUsageReportRows', () => {
  it('shows the booked time and the real return time', () => {
    const [row] = build({}).rows
    expect(row.cells).toEqual(['1', '13/11/69', 'S2407\nปฏิบัติการทั่วไป', 'สอน', 'ผู้ใช้', '09:00–12:00\nคืน 11:52', 'คืนแล้ว'])
    expect(row.tone).toBe('')
  })
  it('marks late and overdue rows, dates a return on another day, and never invents one for a meeting', () => {
    const { rows, summary } = build(
      { returnedAt: '2026-11-14T01:10:00Z' },
      { returnedAt: null, status: 'APPROVED' },
      { source: 'BOOKING', roomCategory: 'MEETING', returnedAt: null, status: 'COMPLETED' },
      { returnedAt: null, status: 'CANCELLED' },
    )
    expect(rows.map(row => [row.cells[5].split('\n')[1], row.tone])).toEqual([
      ['คืน 14/11 08:10', 'late'], ['คืน ยังไม่คืน', 'overdue'], ['คืน —', ''], ['คืน ยังไม่คืน', ''],
    ])
    expect(summary).toEqual({ total: 4, done: 1, late: 1, overdue: 1, other: 1 })
  })
})

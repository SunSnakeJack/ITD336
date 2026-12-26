import { describe, expect, it } from 'vitest'
import { approvalBoxes } from './model'
import type { StaffUsageRow } from '../reporting/staff-usage.types'
import type { StaffKeyRequest } from '../staff-key-request.service'

const now = Date.parse('2026-11-13T05:00:00Z') // 12:00 in Bangkok
const row = (id: string, patch: Partial<StaffUsageRow>): StaffUsageRow => ({
  transactionId: id, source: 'KEY_REQUEST', roomId: 'r1', roomCode: 'S2407', roomName: 'S2407', roomCategory: 'GENERAL_LAB',
  purpose: 'สอน', userName: 'ผู้ใช้', startsAt: '2026-11-13T02:00:00Z', endsAt: '2026-11-13T08:00:00Z', returnedAt: null, status: 'APPROVED', ...patch,
})
const request = (id: string, status: string) => ({ id, status, startsAt: '2026-11-13T08:00:00Z' }) as StaffKeyRequest

describe('approvalBoxes', () => {
  it('sorts requests and records into the five boxes', () => {
    const boxes = approvalBoxes([
      row('holding', {}),
      row('later', { startsAt: '2026-11-13T07:00:00Z' }),
      row('late1', { endsAt: '2026-11-13T03:00:00Z' }),
      row('late2', { endsAt: '2026-11-13T04:00:00Z' }),
      row('today', { status: 'RETURNED', returnedAt: '2026-11-12T18:00:00Z' }),
      row('yesterday', { status: 'RETURNED', returnedAt: '2026-11-12T10:00:00Z' }),
      row('meeting', { source: 'BOOKING', roomCategory: 'MEETING', status: 'PENDING', startsAt: '2026-11-14T02:00:00Z', endsAt: '2026-11-14T03:00:00Z' }),
    ], [request('k1', 'PENDING_APPROVAL'), request('k2', 'APPROVED')], now)
    expect(boxes.keys.map(item => item.id)).toEqual(['k1'])
    expect(boxes.meetings.map(item => item.transactionId)).toEqual(['meeting'])
    expect(boxes.holding.map(item => item.transactionId)).toEqual(['holding'])
    expect(boxes.overdue).toHaveLength(1)
    expect(boxes.overdue[0]).toMatchObject({ roomId: 'r1', count: 2, oldestEndsAt: '2026-11-13T03:00:00Z' })
    expect(boxes.returned.map(item => item.transactionId)).toEqual(['today'])
  })
})

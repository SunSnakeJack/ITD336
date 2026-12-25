import { describe, expect, it } from 'vitest'
import { canCancelKeyRequest } from './key-request-cancel'

const now = Date.parse('2026-12-25T10:00:00+07:00')
const item = (status: string, startsAt: string, endsAt: string, canCancel = true) =>
  ({ status, startsAt: `2026-12-25T${startsAt}:00+07:00`, endsAt: `2026-12-25T${endsAt}:00+07:00`, canCancel }) as Parameters<typeof canCancelKeyRequest>[0]

describe('canCancelKeyRequest', () => {
  it('allows an approved request before it starts', () => {
    expect(canCancelKeyRequest(item('APPROVED', '11:00', '12:00'), now)).toBe(true)
  })
  it('locks an approved request from its start time until the return time', () => {
    expect(canCancelKeyRequest(item('APPROVED', '10:00', '12:00'), now)).toBe(false)
    expect(canCancelKeyRequest(item('APPROVED', '09:00', '12:00'), now)).toBe(false)
    expect(canCancelKeyRequest(item('IN_USE', '09:00', '12:00'), now)).toBe(false)
  })
  it('keeps a waiting request cancellable while its window is open', () => {
    expect(canCancelKeyRequest(item('PENDING_APPROVAL', '09:00', '12:00'), now)).toBe(true)
  })
  it('refuses ended or server-refused requests', () => {
    expect(canCancelKeyRequest(item('PENDING_APPROVAL', '08:00', '09:00'), now)).toBe(false)
    expect(canCancelKeyRequest(item('APPROVED', '11:00', '12:00', false), now)).toBe(false)
  })
})

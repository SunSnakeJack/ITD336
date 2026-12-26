import { describe, expect, it, vi } from 'vitest'
import type { MyKeyRequest } from '../key.types'
import { planReturn, returnEach } from './return-keys'

const row = (id: string, start: string, patch: Partial<MyKeyRequest> = {}) => ({
  id, roomCode: 'S2407', status: 'APPROVED', canReturn: true,
  startsAt: `2026-12-25T${start}:00+07:00`, endsAt: `2026-12-25T${start}:30+07:00`, ...patch,
}) as MyKeyRequest

describe('planReturn', () => {
  it('closes the started requests of this room and keeps the later one', () => {
    const mine = [row('b', '10:00'), row('a', '09:00'), row('later', '19:00', { canReturn: false }),
      row('other-room', '09:00', { roomCode: 'S2408' }), row('returned', '08:00', { status: 'RETURNED' })]
    const plan = planReturn(row('b', '10:00'), mine, Date.parse('2026-12-25T12:00:00+07:00'))
    expect(plan.targets.map(item => item.id)).toEqual(['a', 'b'])
    expect(plan.later.map(item => item.id)).toEqual(['later'])
  })
})

describe('returnEach', () => {
  it('keeps going after a failure and reports both lists', async () => {
    const send = vi.fn(async (id: string) => { if (id === 'b') throw new Error('คืนไม่ได้') })
    const result = await returnEach([row('a', '09:00'), row('b', '10:00'), row('c', '11:00')], send)
    expect(result.done.map(item => item.id)).toEqual(['a', 'c'])
    expect(result.failed.map(item => item.id)).toEqual(['b'])
    expect(result.error).toBe('คืนไม่ได้')
  })
})

import { describe, expect, it } from 'vitest'
import type { MyKeyRequest } from '../key.types'
import { keyBoardState, type KeyBoardInput } from './key-board'

const at = (time: string) => `2026-11-08T${time}:00+07:00`
const base: KeyBoardInput = {
  room: { code: 'R1', active: true }, serviceClosed: false, events: [], history: [], mine: [],
  now: new Date(at('10:15')),
}
const history = (start: string, end: string, status = 'APPROVED') =>
  [{ id: 'h', requesterName: 'x', startsAt: at(start), endsAt: at(end), status }]
const own = (patch: Partial<MyKeyRequest>) => ({
  id: 'm', roomCode: 'R1', startsAt: at('09:00'), endsAt: at('11:00'), status: 'APPROVED',
  canReturn: false, canCancel: false, ...patch,
}) as MyKeyRequest

describe('key board status', () => {
  it('is closed when the room is inactive or service is closed', () => {
    expect(keyBoardState({ ...base, serviceClosed: true }).status).toBe('closed')
    expect(keyBoardState({ ...base, room: { code: 'R1', active: false } }).status).toBe('closed')
  })
  it('derives other borrowers from the public history', () => {
    expect(keyBoardState({ ...base, history: history('09:00', '11:00') }).status).toBe('taken')
    expect(keyBoardState({ ...base, history: history('08:00', '10:00') }).status).toBe('overdue')
    expect(keyBoardState({ ...base, history: history('08:00', '10:00', 'RETURNED') }).status).toBe('available')
  })
  it('shows upcoming schedule entries as booked', () => {
    expect(keyBoardState({ ...base, events: [{ startsAt: at('13:00'), endsAt: at('14:00') }] }).status).toBe('booked')
  })
  it('prefers the viewer own request and returns it for actions', () => {
    const held = keyBoardState({ ...base, history: history('09:00', '11:00'), mine: [own({ canReturn: true })] })
    expect(held.status).toBe('taken')
    expect(held.own?.id).toBe('m')
    expect(keyBoardState({ ...base, mine: [own({ canReturn: true, endsAt: at('10:00') })] }).status).toBe('overdue')
    expect(keyBoardState({ ...base, mine: [own({ status: 'PENDING_APPROVAL', canCancel: true })] }).status).toBe('pending')
  })
  it('ignores requests for other rooms', () => {
    expect(keyBoardState({ ...base, mine: [own({ roomCode: 'R2', canReturn: true })] }).status).toBe('available')
  })
})

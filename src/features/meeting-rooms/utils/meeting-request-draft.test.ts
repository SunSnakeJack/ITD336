import { beforeEach, expect, it } from 'vitest'
import { readTabState, writeTabState } from '../../../shared/components/useTabDraft'
import { carryMeetingSelection } from './meeting-request-draft'

const key = 'draft:meeting:u1:r1'
beforeEach(() => sessionStorage.clear())

it('replaces a stale slot and keeps the typed purpose', () => {
  writeTabState(key, { selectedDate: '2026-12-23', selectedStart: '09:00', selectedEnd: '10:00', purpose: 'ประชุม', reviewSlot: {} })
  carryMeetingSelection('u1', 'r1', '2026-12-24', '13:00', '14:00')
  expect(readTabState(key)).toEqual({ selectedDate: '2026-12-24', selectedStart: '13:00', selectedEnd: '14:00', purpose: 'ประชุม', reviewSlot: null })
})

it('does not create a draft when none exists', () => {
  carryMeetingSelection('u1', 'r1', '2026-12-24', '13:00', '14:00')
  expect(readTabState(key)).toBeUndefined()
})

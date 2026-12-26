import { readTabState, writeTabState } from '../../../shared/components/useTabDraft'

/** Makes a saved request form follow the slot the user just picked, keeping what they typed. */
export function carryMeetingSelection(scope: string, roomId: string, date: string, start: string, end: string) {
  const key = `draft:meeting:${scope}:${roomId}`
  const draft = readTabState<Record<string, unknown>>(key)
  if (draft) writeTabState(key, { ...draft, selectedDate: date, selectedStart: start, selectedEnd: end, reviewSlot: null })
}

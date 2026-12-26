import type { MyKeyRequest } from '../key.types'

/** Mirrors migration 0125: once an approved window has started the key can only be returned. */
export function canCancelKeyRequest(item: Pick<MyKeyRequest, 'canCancel' | 'status' | 'startsAt' | 'endsAt'>, now = Date.now()) {
  if (!item.canCancel || !(Date.parse(item.endsAt) > now)) return false
  if (item.status === 'PENDING_APPROVAL' || item.status === 'PENDING_STARTED') return true
  return item.status === 'APPROVED' && Date.parse(item.startsAt) > now
}

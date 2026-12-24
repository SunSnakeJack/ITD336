import { ConfirmDialog } from '../../../shared/components/ConfirmDialog'
import { formatDialogRange } from '../../../shared/utils/dialog-range'
import type { KeyAction } from './KeyEntryActions'

export function KeyActionDialog({ action, pending, error, onClose, onConfirm }: {
  action: KeyAction
  pending: boolean
  error?: string
  onClose: () => void
  onConfirm: () => void
}) {
  const returning = action.type === 'return'
  return <ConfirmDialog className="confirm-dialog-simple"
    title={returning ? `ยืนยันการคืนกุญแจ ${action.roomCode}?` : 'ยกเลิกคำขอนี้?'}
    message={returning ? 'เมื่อยืนยันแล้วจะแก้ไขไม่ได้'
      : `ห้อง ${action.roomCode} · ${formatDialogRange(action.startsAt, action.endsAt)} เมื่อยกเลิกแล้วต้องส่งคำขอใหม่`}
    cancelLabel={returning ? 'ยกเลิก' : 'ไม่ยกเลิก'} confirmLabel={returning ? 'ยืนยันคืนกุญแจ' : 'ยืนยันยกเลิก'}
    danger={!returning} pending={pending} error={error} onClose={onClose} onConfirm={onConfirm} />
}

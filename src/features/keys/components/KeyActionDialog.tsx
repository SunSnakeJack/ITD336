import { ConfirmDialog } from '../../../shared/components/ConfirmDialog'
import { formatDialogRange } from '../../../shared/utils/dialog-range'
import type { KeyAction } from './KeyEntryActions'

/** Cancel confirmation; returns have their own dialog. */
export function KeyActionDialog({ action, pending, error, onClose, onConfirm }: {
  action: KeyAction
  pending: boolean
  error?: string
  onClose: () => void
  onConfirm: () => void
}) {
  return <ConfirmDialog className="confirm-dialog-simple" title="ยกเลิกคำขอนี้?"
    message={`ห้อง ${action.roomCode} · ${formatDialogRange(action.startsAt, action.endsAt)} เมื่อยกเลิกแล้วต้องส่งคำขอใหม่`}
    cancelLabel="ไม่ยกเลิก" confirmLabel="ยืนยันยกเลิก" danger pending={pending} error={error}
    onClose={onClose} onConfirm={onConfirm} />
}

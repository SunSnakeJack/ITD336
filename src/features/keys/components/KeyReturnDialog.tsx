import { ConfirmDialog } from '../../../shared/components/ConfirmDialog'
import { formatDialogRange } from '../../../shared/utils/dialog-range'
import { bangkokClock, bangkokDateKey } from '../utils/key-catalog-time'
import type { ReturnPlan, ReturnResult, ReturnTarget } from '../utils/return-keys'

const range = ({ startsAt, endsAt }: ReturnTarget) => bangkokDateKey(startsAt) === bangkokDateKey(new Date())
  ? `${bangkokClock(startsAt)}–${bangkokClock(endsAt)} น.` : formatDialogRange(startsAt, endsAt)

/** Confirms a return (Figma 08A2) and, after a partial failure, retries what is left (08A3). */
export function KeyReturnDialog({ roomCode, plan, result, pending, onClose, onConfirm }: {
  roomCode: string
  plan: ReturnPlan
  result: ReturnResult | null
  pending: boolean
  onClose: () => void
  onConfirm: () => void
}) {
  const total = result ? result.done.length + result.failed.length : plan.targets.length
  if (result && total > 1) return <ConfirmDialog key="partial" className="confirm-dialog-simple"
    title={`คืนได้ ${result.done.length} จาก ${total} รายการ`}
    message={result.done.length ? `คืนแล้ว: ${result.done.map(range).join(', ')}` : 'ยังไม่มีรายการที่คืนสำเร็จ'}
    cancelLabel="ปิด" confirmLabel="ลองอีกครั้ง" pending={pending} error={result.error} onClose={onClose} onConfirm={onConfirm}>
    <p>ยังค้าง: {result.failed.map(range).join(', ')}</p>
    <p>กรุณาลองอีกครั้ง หรือติดต่อเจ้าหน้าที่</p>
  </ConfirmDialog>
  const several = plan.targets.length > 1 || plan.later.length > 0
  return <ConfirmDialog key="confirm" className="confirm-dialog-simple" title={`ยืนยันการคืนกุญแจ ${roomCode}?`}
    message={several ? `จะปิด ${plan.targets.length} รายการที่ถึงเวลาแล้ว` : 'เมื่อยืนยันแล้วจะแก้ไขไม่ได้'}
    cancelLabel="ยกเลิก" confirmLabel="ยืนยันคืนกุญแจ" pending={pending} error={result?.error}
    onClose={onClose} onConfirm={onConfirm}>
    {several && <>
      <ul>{plan.targets.map(target => <li key={target.id}>
        {range(target)}{Date.parse(target.endsAt) <= Date.now() ? ' (ค้างคืน)' : ''}</li>)}</ul>
      {plan.later.length > 0 && <p>รายการ {plan.later.map(range).join(', ')} ยังไม่ถึงเวลา จะคงไว้</p>}
      <p>เมื่อยืนยันแล้วจะแก้ไขไม่ได้</p>
    </>}
  </ConfirmDialog>
}

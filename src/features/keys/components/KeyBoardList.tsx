import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog'
import { GoogleSsoModal } from '../../auth/components/GoogleSsoModal'
import type { KeyBoardEntry } from '../hooks/useKeyBoard'
import { keyLoanKeys } from '../key.queries'
import { cancelMyKeyRequest, returnMyKeyRequest } from '../key.service'
import { KEY_BOARD_LABELS } from '../utils/key-board'

type Action = { type: 'return' | 'cancel'; id: string }

export function KeyBoardList({ entries }: { entries: KeyBoardEntry[] }) {
  const client = useQueryClient()
  const [action, setAction] = useState<Action | null>(null)
  const [loginPath, setLoginPath] = useState<string | null>(null)
  const done = () => { setAction(null); void client.invalidateQueries({ queryKey: keyLoanKeys.all }) }
  const cancel = useMutation({ mutationFn: cancelMyKeyRequest, onSuccess: done })
  const giveBack = useMutation({ mutationFn: returnMyKeyRequest, onSuccess: done })
  const open = (next: Action) => { cancel.reset(); giveBack.reset(); setAction(next) }
  const returning = action?.type === 'return'

  return <div className="key-board-list">
    <h2>สถานะกุญแจวันนี้</h2>
    {entries.length === 0 && <p className="key-board-empty">ไม่มีกุญแจในสถานะนี้</p>}
    <ul>{entries.map(entry => {
      const { room, own } = entry
      const canReturn = Boolean(own?.canReturn) && ['APPROVED', 'IN_USE'].includes(own?.status ?? '')
      const canCancel = Boolean(own?.canCancel) && Date.parse(own?.endsAt ?? '') > Date.now()
      return <li key={room.id} data-status={entry.status}>
        <strong>{room.code}</strong>
        <span className="key-board-detail">{entry.schedule === 'ready' || entry.status === 'closed' ? entry.detail : 'ยังไม่มีข้อมูลตาราง'}</span>
        <span className="key-board-chip">{KEY_BOARD_LABELS[entry.status]}</span>
        <span className="key-board-actions">
          {canCancel && <button type="button" className="key-board-cancel" onClick={() => open({ type: 'cancel', id: own!.id })}>ยกเลิกคำขอ</button>}
          {canReturn && <button type="button" className="primary-action" onClick={() => open({ type: 'return', id: own!.id })}>คืนกุญแจ</button>}
          {!canCancel && !canReturn && (entry.status === 'closed' || !entry.requestPath
            ? <button type="button" className="primary-action" disabled aria-label={`เบิกกุญแจ ${room.code}`}>
              {entry.status === 'closed' ? 'ปิดให้บริการ' : entry.denied ? 'ไม่มีสิทธิ์' : entry.schedule === 'ready' ? 'เต็มแล้ว' : 'เบิก'}
            </button>
            : entry.needsSignIn
              ? <button type="button" className="primary-action" aria-label={`เบิกกุญแจ ${room.code}`} onClick={() => setLoginPath(entry.requestPath!)}>เบิก</button>
              : <Link className="primary-action" aria-label={`เบิกกุญแจ ${room.code}`} to={entry.requestPath}>เบิก</Link>)}
        </span>
      </li>
    })}</ul>
    {loginPath && <GoogleSsoModal returnTo={loginPath} onClose={() => setLoginPath(null)} />}
    {action && <ConfirmDialog
      title={returning ? 'ยืนยันการคืนกุญแจ' : 'ยืนยันการยกเลิกรายการ'}
      message={returning ? 'กรุณายืนยันว่าคุณได้คืนกุญแจให้เจ้าหน้าที่เรียบร้อยแล้ว' : 'รายการที่ยกเลิกแล้วไม่สามารถนำกลับมาใช้งานได้'}
      confirmLabel={returning ? 'ยืนยันการคืนกุญแจ' : 'ยกเลิกรายการ'} danger={!returning}
      pending={cancel.isPending || giveBack.isPending} error={(cancel.error ?? giveBack.error)?.message}
      onClose={() => setAction(null)}
      onConfirm={() => returning ? giveBack.mutate(action.id) : cancel.mutate(action.id)} />}
  </div>
}

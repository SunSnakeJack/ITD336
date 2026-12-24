import { Link } from 'react-router-dom'
import type { KeyBoardEntry } from '../hooks/useKeyBoard'

export type KeyAction = { type: 'return' | 'cancel'; id: string; roomCode: string; startsAt: string; endsAt: string }

export function KeyEntryActions({ entry, onAction, onLogin }: {
  entry: KeyBoardEntry
  onAction: (action: KeyAction) => void
  onLogin: (path: string) => void
}) {
  const { room, own } = entry
  const canReturn = Boolean(own?.canReturn) && ['APPROVED', 'IN_USE'].includes(own?.status ?? '')
  const canCancel = Boolean(own?.canCancel) && Date.parse(own?.endsAt ?? '') > Date.now()
  const label = `เบิกกุญแจ ${room.code}`
  return <>
    {canCancel && <button type="button" className="key-board-cancel" onClick={() => onAction({ type: 'cancel', id: own!.id, roomCode: room.code, startsAt: own!.startsAt, endsAt: own!.endsAt })}>ยกเลิกคำขอ</button>}
    {canReturn && <button type="button" className="primary-action" onClick={() => onAction({ type: 'return', id: own!.id, roomCode: room.code, startsAt: own!.startsAt, endsAt: own!.endsAt })}>คืนกุญแจ</button>}
    {!canCancel && !canReturn && (entry.status === 'closed' || !entry.requestPath
      ? <button type="button" className="primary-action" disabled aria-label={label}>
        {entry.status === 'closed' ? 'ปิดให้บริการ' : entry.denied ? 'ไม่มีสิทธิ์' : entry.schedule === 'ready' ? 'เต็มแล้ว' : 'เบิก'}
      </button>
      : entry.needsSignIn
        ? <button type="button" className="primary-action" aria-label={label} onClick={() => onLogin(entry.requestPath!)}>เบิก</button>
        : <Link className="primary-action" aria-label={label} to={entry.requestPath}>เบิก</Link>)}
  </>
}

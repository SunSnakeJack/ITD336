import { Link } from 'react-router-dom'
import type { ScheduleRoom } from '../../schedules/schedule.types'
import availableKey from '../assets/board-available.svg'
import overdueKey from '../assets/board-overdue.svg'
import takenKey from '../assets/board-taken.svg'
import pendingKey from '../assets/board-pending.svg'
import lockedKey from '../assets/board-locked.svg'
import { KEY_BOARD_LABELS, type KeyBoardStatus } from '../utils/key-board'
import './KeyRoomTagCard.css'

export type KeyTagSchedule = 'loading' | 'error' | 'ready' | 'closed' | 'denied' | 'checking'

interface KeyRoomTagCardProps {
  room: ScheduleRoom
  available: string[]
  schedule: KeyTagSchedule
  status?: KeyBoardStatus
  note?: string
  /** One chip for the viewer's own key, used instead of status + note below desktop width. */
  ownLabel?: string
  dimmed?: boolean
  /** Opens the sheet for a key that is not on the board; keys on the board link to time selection. */
  onOpen?: () => void
}

const art: Record<KeyBoardStatus, string> = {
  available: availableKey, booked: pendingKey, pending: pendingKey,
  taken: takenKey, overdue: overdueKey, closed: lockedKey,
}

export function KeyRoomTagCard({ room, available, schedule, status, note, ownLabel, dimmed, onOpen }: KeyRoomTagCardProps) {
  const disabled = ['closed', 'denied', 'checking'].includes(schedule)
  const boardStatus: KeyBoardStatus = schedule === 'closed' || schedule === 'denied' || !room.active
    ? 'closed' : status ?? 'available'
  const full = room.active && schedule === 'ready' && !available.length && boardStatus === 'available'
  const message = schedule === 'closed' ? 'งดให้บริการวันนี้'
    : schedule === 'denied' ? <>บัญชีนี้ไม่มีสิทธิ์<br />เบิกกุญแจห้องนี้</>
    : schedule === 'checking' ? 'กำลังตรวจสอบสิทธิ์…'
    : !room.active ? 'ไม่พร้อมใช้'
    : schedule === 'loading' ? 'กำลังโหลด…'
    : schedule === 'error' ? 'โหลดตารางไม่สำเร็จ'
    : full ? 'ไม่มีช่วงเวลาว่าง'
    : status ? KEY_BOARD_LABELS[status] : 'มีช่วงเวลาว่าง'
  const content = <>
    <strong>{room.code}</strong>
    <img className="key-tag-icon" src={art[boardStatus]} alt="" />
    <small className={full ? 'key-tag-chip key-tag-unavailable' : 'key-tag-chip'}>{message}</small>
    {ownLabel && <small className="key-tag-chip key-tag-own">{ownLabel}</small>}
    {note && <small className="key-tag-note">{note}</small>}
  </>
  const classes = ['key-tag-room', disabled && 'key-tag-room-closed', dimmed && 'key-tag-room-dimmed',
    note && 'key-tag-room-own'].filter(Boolean).join(' ')
  return <article className={classes} data-status={schedule === 'ready' || boardStatus === 'closed' ? boardStatus : 'unknown'}>
    {onOpen && boardStatus !== 'available' && schedule !== 'denied' && schedule !== 'checking'
      ? <button type="button" className="key-tag-label" aria-haspopup="dialog" aria-label={`ดูรายละเอียด ${room.code}`} onClick={onOpen}>{content}</button>
      : disabled ? <div className="key-tag-label">{content}</div>
      : <Link className="key-tag-label" aria-label={`ดูรายละเอียด ${room.code}`} to={`/keys/rooms/${room.id}`}>{content}</Link>}
  </article>
}

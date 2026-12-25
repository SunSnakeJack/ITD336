import { Link } from 'react-router-dom'
import { notificationHistoryPath, notificationRequestMessage } from '../notification-history'
import type { Notification } from '../notification.types'
import { NotificationIcon } from './NotificationIcon'

const labels: Record<string, string> = { BOOKING_APPROVED: 'อนุมัติการจองแล้ว', BOOKING_REJECTED: 'ไม่อนุมัติการจอง', BOOKING_SUBMITTED: 'ส่งคำขอจองแล้ว', BOOKING_CONFIRMED: 'ยืนยันการจองแล้ว', BOOKING_CANCELLED: 'ยกเลิกการจองแล้ว', BOOKING_SUPERSEDED: 'การจองถูกแทนที่', KEY_REQUEST_SUBMITTED: 'ส่งคำขอเบิกกุญแจแล้ว', KEY_REQUEST_APPROVED: 'อนุมัติคำขอกุญแจแล้ว', KEY_REQUEST_REJECTED: 'ไม่อนุมัติคำขอกุญแจ', KEY_REQUEST_CANCELLED: 'ยกเลิกคำขอกุญแจแล้ว', KEY_REQUEST_IN_USE: 'เริ่มใช้งานกุญแจแล้ว', KEY_REQUEST_RETURNED: 'คืนกุญแจเรียบร้อยแล้ว', KEY_RETURNED: 'บันทึกการคืนกุญแจแล้ว', KEY_RETURN_VERIFIED: 'ตรวจสอบการคืนกุญแจแล้ว', KEY_REQUEST_ENDING_SOON: 'ใกล้ถึงเวลาคืนกุญแจ', KEY_REQUEST_ENDED: 'ถึงเวลาคืนกุญแจแล้ว' }
// The day is already in the group heading, so a row only shows the clock.
const clock = new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Bangkok' })

export function NotificationItem({ item, request, pending, onRead, onNavigate }: {
  item: Notification
  request?: Parameters<typeof notificationRequestMessage>[0]
  pending: boolean
  onRead: () => void
  onNavigate: () => void
}) {
  const path = notificationHistoryPath(item)
  const className = item.read_at ? 'is-read' : 'is-unread'
  const text = request ? notificationRequestMessage(request) : item.message
  const content = <>
    <NotificationIcon type={item.type} />
    <strong className="notification-item-title">
      {!item.read_at && <span className="notification-sr">ยังไม่อ่าน: </span>}{labels[item.type] ?? item.title}
    </strong>
    <small className="notification-item-text" title={text}>{text}</small>
    <time dateTime={item.created_at}>{clock.format(new Date(item.created_at))}</time>
    {!item.read_at && <i className="notification-dot" aria-hidden="true" />}
  </>
  return path
    ? <Link className={className} to={path} onClick={() => { onRead(); onNavigate() }}>{content}</Link>
    : <button type="button" className={className} disabled={pending} onClick={onRead}>{content}</button>
}

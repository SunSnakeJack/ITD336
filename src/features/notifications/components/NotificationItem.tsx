import { Link } from 'react-router-dom'
import { notificationHistoryPath, notificationRequestMessage } from '../notification-history'
import type { Notification } from '../notification.types'
import { NotificationIcon } from './NotificationIcon'

const labels: Record<string, string> = { BOOKING_APPROVED: 'อนุมัติการจองแล้ว', BOOKING_REJECTED: 'ไม่อนุมัติการจอง', BOOKING_SUBMITTED: 'ส่งคำขอจองแล้ว', BOOKING_CONFIRMED: 'ยืนยันการจองแล้ว', BOOKING_CANCELLED: 'ยกเลิกการจองแล้ว', BOOKING_SUPERSEDED: 'การจองถูกแทนที่', KEY_REQUEST_SUBMITTED: 'ส่งคำขอเบิกกุญแจแล้ว', KEY_REQUEST_APPROVED: 'อนุมัติคำขอกุญแจแล้ว', KEY_REQUEST_REJECTED: 'ไม่อนุมัติคำขอกุญแจ', KEY_REQUEST_CANCELLED: 'ยกเลิกคำขอกุญแจแล้ว', KEY_REQUEST_IN_USE: 'เริ่มใช้งานกุญแจแล้ว', KEY_REQUEST_RETURNED: 'คืนกุญแจเรียบร้อยแล้ว', KEY_RETURNED: 'บันทึกการคืนกุญแจแล้ว', KEY_RETURN_VERIFIED: 'ตรวจสอบการคืนกุญแจแล้ว', KEY_REQUEST_ENDING_SOON: 'ใกล้ถึงเวลาคืนกุญแจ', KEY_REQUEST_ENDED: 'ถึงเวลาคืนกุญแจแล้ว' }
const dateTime = new Intl.DateTimeFormat('th-TH', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Bangkok' })

export function NotificationItem({ item, request, pending, onRead, onNavigate }: {
  item: Notification
  request?: Parameters<typeof notificationRequestMessage>[0]
  pending: boolean
  onRead: () => void
  onNavigate: () => void
}) {
  const path = notificationHistoryPath(item)
  const className = item.read_at ? 'is-read' : 'is-unread'
  const content = <>
    <NotificationIcon type={item.type} />
    <span className="notification-item-title">
      <strong>{labels[item.type] ?? item.title}</strong>
      {!item.read_at && <span className="notification-new">ใหม่</span>}
    </span>
    <small>{request ? notificationRequestMessage(request) : item.message}</small>
    <time dateTime={item.created_at}>{dateTime.format(new Date(item.created_at))}</time>
  </>
  return path
    ? <Link className={className} to={path} onClick={() => { onRead(); onNavigate() }}>{content}</Link>
    : <button type="button" className={className} disabled={pending} onClick={onRead}>{content}</button>
}

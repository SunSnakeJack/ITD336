import { Fragment, useEffect, useId, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { myBookingsQuery } from '../../bookings/booking.queries'
import { myKeyRequestsQuery } from '../../keys/key.queries'
import { groupByDay } from '../notification-days'
import { markAllNotificationsRead, markNotificationRead, NOTIFICATION_PAGE_SIZE, notificationKeys, notificationPageQuery, unreadCountQuery, type NotificationFilter } from '../notification.queries'
import { NotificationItem } from './NotificationItem'
import './NotificationBell.css'

export function NotificationBell(){
  const [open,setOpen]=useState(false)
  const [filter, setFilter] = useState<NotificationFilter>('all')
  const [limit, setLimit] = useState(NOTIFICATION_PAGE_SIZE)
  const showTab = (next: NotificationFilter) => { setFilter(next); setLimit(NOTIFICATION_PAGE_SIZE) }
  const bell = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !bell.current?.contains(event.target)) setOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])
  const client=useQueryClient()
  const notifications = useQuery({ ...notificationPageQuery(filter, limit), enabled: open })
  const unread = useQuery(unreadCountQuery())
  const visible = notifications.data?.items ?? []
  const total = notifications.data?.total ?? 0
  const bookings = useQuery({ ...myBookingsQuery(), enabled: open && visible.some(item => item.related_entity_type === 'booking' && item.related_entity_id) })
  const keyRequests = useQuery({ ...myKeyRequestsQuery(), enabled: open && visible.some(item => item.related_entity_type === 'key_request' && item.related_entity_id) })
  const read=useMutation({mutationFn:markNotificationRead,onSuccess:()=>client.invalidateQueries({queryKey:notificationKeys.all})})
  const readAll=useMutation({mutationFn:markAllNotificationsRead,onSuccess:()=>client.invalidateQueries({queryKey:notificationKeys.all})})
  const count = unread.data ?? 0
  return <div className="notification-bell" ref={bell}>
    <button ref={trigger} type="button" aria-haspopup="dialog" aria-controls={open ? panelId : undefined}
      aria-label={`การแจ้งเตือนที่ยังไม่อ่าน ${count} รายการ`} aria-expanded={open} onClick={() => setOpen(value => !value)}>
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M10 4a2 2 0 0 1 4 0m-2 0a5.5 5.5 0 0 0-5.5 5.5v2c0 2.8-1.2 4.1-3 5.5h17c-1.8-1.4-3-2.7-3-5.5v-2A5.5 5.5 0 0 0 12 4z" />
        <path d="M10 19.5a2 2 0 0 0 4 0" />
      </svg>
      {count > 0 && <span className="notification-count" data-testid="notification-count" aria-hidden="true">{count > 99 ? '99+' : count}</span>}
    </button>
    {open && <div id={panelId} className="notification-menu" role="dialog" aria-label="การแจ้งเตือน">
      <header>
        {count > 0 && <button type="button" className="notification-read-all" disabled={readAll.isPending} onClick={() => readAll.mutate()}>อ่านแล้วทั้งหมด</button>}
        <small>{count} รายการที่ยังไม่อ่าน</small>
        <button type="button" className="notification-close" aria-label="ปิดการแจ้งเตือน" onClick={() => { setOpen(false); trigger.current?.focus() }}>×</button>
      </header>
      <div className="notification-tabs" role="group" aria-label="กรองการแจ้งเตือน">
        <button type="button" aria-pressed={filter === 'all'} onClick={() => showTab('all')}>ทั้งหมด</button>
        <button type="button" aria-pressed={filter === 'unread'} onClick={() => showTab('unread')}>ยังไม่อ่าน ({count})</button>
      </div>
      <div className="notification-list">
        {notifications.isPending ? <p>กำลังโหลด…</p>
          : notifications.error || unread.error ? <p className="panel-error">ไม่สามารถโหลดการแจ้งเตือนได้ กรุณาลองใหม่</p>
          : !visible.length ? <p>{filter === 'unread' ? 'ไม่มีการแจ้งเตือนที่ยังไม่อ่าน' : 'ยังไม่มีการแจ้งเตือน'}</p>
          : groupByDay(visible).map(group => <Fragment key={group.label}>
            <h3 className="notification-day">{group.label}</h3>
            {group.items.map(item => <NotificationItem key={item.id} item={item} pending={read.isPending}
              request={(item.related_entity_type === 'booking' ? bookings.data
                : item.related_entity_type === 'key_request' ? keyRequests.data : undefined)
                ?.find(request => request.id === item.related_entity_id)}
              onRead={() => { if (!item.read_at) read.mutate(item.id) }} onNavigate={() => setOpen(false)} />)}
          </Fragment>)}
        {(read.error || readAll.error) && <p className="panel-error">ไม่สามารถบันทึกสถานะว่าอ่านแล้วได้ กรุณาลองใหม่</p>}
      </div>
      {visible.length > 0 && total > visible.length && <footer>
        <button type="button" className="notification-more" disabled={notifications.isFetching} onClick={() => setLimit(value => value + NOTIFICATION_PAGE_SIZE)}>
          โหลดเพิ่มอีก {Math.min(NOTIFICATION_PAGE_SIZE, total - visible.length)} รายการ
        </button>
        <small>แสดง {visible.length} จาก {total} รายการ</small>
      </footer>}
    </div>}
  </div>
}

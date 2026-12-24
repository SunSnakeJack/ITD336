import { useQuery } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { RoomUsageHistory } from '../../schedules/components/RoomUsageHistory'
import { scheduleKeys } from '../../schedules/schedule.queries'
import { getMeetingBookings, type MeetingBookingPeriod } from '../meeting-week.service'
import { meetingEventCategories } from '../utils/meeting-week'
import { bangkokClock } from '../../keys/utils/key-catalog-time'
import { useTabDraft } from '../../../shared/components/useTabDraft'

const shortDate = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' })
const tabs = { upcoming: 'จองล่วงหน้า', history: 'ประวัติการจอง' } as const

export function MeetingBookingList({ roomId, active, viewerId }: { roomId: string; active: boolean; viewerId: string | null }) {
  const id = useId()
  const [{ period }, update] = useTabDraft<{ period: MeetingBookingPeriod }>(
    `meeting-bookings:${viewerId ?? 'guest'}:${roomId}`, { period: 'upcoming' },
  )
  const setPeriod = (value: MeetingBookingPeriod) => update({ period: value })
  const bookings = useQuery({
    queryKey: [...scheduleKeys.publicMeetingBookings(roomId), period, viewerId],
    queryFn: () => getMeetingBookings(roomId, period, viewerId),
    enabled: active,
  })
  const upcoming = period === 'upcoming'
  const suffix = upcoming ? 'ล่วงหน้า' : 'ย้อนหลัง'
  const [open, setOpen] = useState(false)
  const next = [...(bookings.data ?? [])].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))[0]
  const items = (bookings.data ?? []).slice(0, 5).map((item, index) => ({
    id: `${item.starts_at}-${index}`,
    title: [
      item.pending ? 'รออนุมัติ' : '',
      item.requester_name?.trim()
        ? `${item.category === 'TEACHER' ? 'อ. ' : ''}${item.requester_name.trim()}`
        : meetingEventCategories[item.category],
      item.purpose?.trim(),
    ].filter(Boolean).join(' · '),
    startsAt: item.starts_at,
    endsAt: item.ends_at,
  }))

  return <article className="key-time-card key-time-history key-history" data-open={open}>
    <header>
      <div>
        <h2>รายการจองห้องประชุม</h2>
        {upcoming && next && !open && <small>ล่วงหน้า: {shortDate.format(new Date(next.starts_at))} {bangkokClock(next.starts_at)}–{bangkokClock(next.ends_at)} น.</small>}
      </div>
      <button type="button" aria-expanded={open} aria-controls={`${id}-body`}
        aria-label={open ? 'ซ่อนรายการจองห้องประชุม' : 'แสดงรายการจองห้องประชุม'} onClick={() => setOpen(value => !value)}>
        <svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5 6 6.5l5-5" /></svg>
      </button>
    </header>
    <div className="key-time-history-body" id={`${id}-body`}>
    <div role="tablist" className="meeting-schedule-tabs" aria-label="ช่วงเวลาของรายการจอง"
      onKeyDown={event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
        event.preventDefault()
        const next = event.key === 'Home' ? 'upcoming' : event.key === 'End' ? 'history' : upcoming ? 'history' : 'upcoming'
        setPeriod(next)
        event.currentTarget.querySelector<HTMLButtonElement>(`[data-period="${next}"]`)?.focus()
      }}>
      {(['upcoming', 'history'] as const).map(tab => <button key={tab} type="button" role="tab"
        id={`${id}-${tab}`} data-period={tab} aria-selected={period === tab} aria-controls={`${id}-panel`}
        tabIndex={period === tab ? 0 : -1} onClick={() => setPeriod(tab)}>{tabs[tab]}</button>)}
    </div>
    <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${period}`}>
      {bookings.isLoading ? <p className="key-detail-empty" role="status">กำลังโหลดรายการ…</p>
        : bookings.isError ? <p className="key-detail-empty" role="alert">ไม่สามารถโหลดรายการจอง{suffix}ได้</p>
        : items.length ? <RoomUsageHistory items={items} label={`รายการจองห้องประชุม${suffix}`}
          heading="รายการจอง" compact order={upcoming ? 'earliest' : 'latest'}
          scrollKey={`meeting-list:${viewerId ?? 'guest'}:${roomId}:${period}`} />
        : <p className="key-detail-empty">— ยังไม่มีรายการจอง{suffix} —</p>}
    </div>
    </div>
  </article>
}

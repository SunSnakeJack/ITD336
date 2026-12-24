import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState } from 'react'
import { LoadingSpinner } from '../../../shared/components/LoadingSpinner'
import { MeetingDayStrip } from '../../meeting-rooms/components/MeetingDayStrip'
import { meetingBookingPolicyQuery } from '../../meeting-rooms/meeting-booking-policy'
import { meetingStripDays } from '../../meeting-rooms/utils/meeting-strip-days'
import { bangkokDateKey } from '../../keys/utils/key-catalog-time'
import { isSelectableRange } from '../../keys/utils/key-slot-selection'
import { publicRoomsQuery, publicScheduleEventsQuery, scheduleKeys } from '../../schedules/schedule.queries'
import { bookingKeys } from '../booking.queries'
import { createBooking } from '../booking.service'
import type { MyBooking } from '../booking.types'
import { RebookSlots } from './RebookSlots'
import './RebookDialog.css'

const fullDate = new Intl.DateTimeFormat('th-TH', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })

/** Sends a new booking for the same room and purpose; the old booking is left as it is. */
export function RebookDialog({ booking, onClose, onBooked }: {
  booking: MyBooking; onClose: () => void; onBooked: (id: string) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const calendar = useRef<HTMLInputElement>(null)
  const sending = useRef(false)
  const titleId = useId()
  const client = useQueryClient()
  const [chosen, setChosen] = useState<string | null>(null)
  const [range, setRange] = useState<{ start: string | null; end: string | null }>({ start: null, end: null })
  const [dateError, setDateError] = useState('')
  const today = bangkokDateKey(new Date())
  const rooms = useQuery(publicRoomsQuery())
  const room = rooms.data?.find(item => item.id === booking.roomId)
  const policy = useQuery(meetingBookingPolicyQuery())
  const openDates = policy.data?.allowed_dates ?? []
  const date = chosen ?? (openDates.includes(today) ? today : openDates[0] ?? today)
  const events = useQuery(publicScheduleEventsQuery({ roomId: booking.roomId, from: date, to: date }))
  const create = useMutation({
    mutationFn: createBooking,
    onSuccess: async result => {
      await Promise.all([
        client.invalidateQueries({ queryKey: bookingKeys.mine }),
        client.invalidateQueries({ queryKey: scheduleKeys.all }),
      ])
      dialog.current?.close?.()
      onBooked(result.id)
    },
    onError: () => client.invalidateQueries({ queryKey: scheduleKeys.all }),
    onSettled: () => { sending.current = false },
  })

  useEffect(() => {
    const element = dialog.current
    if (!element || element.open) return
    if (element.showModal) element.showModal()
    else element.setAttribute('open', '')
  }, [])
  const close = () => {
    if (create.isPending) return
    dialog.current?.close?.()
    onClose()
  }
  const pick = (next: string) => {
    create.reset()
    setDateError('')
    setChosen(next)
    setRange({ start: null, end: null })
  }
  const index = openDates.indexOf(date)
  const open = openDates.includes(date) && room?.active === true
  const ready = open && events.isSuccess && Boolean(range.start && range.end)
    && isSelectableRange(range.start!, range.end!, [range.start!, range.end!], () => false)
  const submit = () => {
    if (!ready || sending.current) return
    sending.current = true
    create.mutate({
      roomId: booking.roomId, purpose: booking.purpose, requiresKey: booking.requiresKey,
      startsAt: `${date}T${range.start}:00+07:00`, endsAt: `${date}T${range.end}:00+07:00`,
    })
  }

  return <dialog ref={dialog} className="rebook-dialog" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); close() }}
    onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); close() } }}>
    <header>
      <h2 id={titleId}>{booking.roomName === '—' ? booking.roomCode : booking.roomName}</h2>
      <button type="button" aria-label="ปิด" disabled={create.isPending} onClick={close}>×</button>
    </header>
    {policy.isPending || rooms.isPending ? <LoadingSpinner label="กำลังโหลดเวลาที่เปิดจอง…" />
      : policy.isError || !room?.active ? <p role="alert" className="rebook-error">{policy.error?.message ?? 'ห้องนี้ไม่พร้อมให้จอง'}</p>
      : <>
        <p>{fullDate.format(new Date(`${date}T00:00:00Z`))}</p>
        <MeetingDayStrip days={meetingStripDays(today, openDates)} value={date} onChange={pick} />
        <div className="rebook-nav">
          <button type="button" aria-label="วันก่อนหน้า" disabled={index <= 0} onClick={() => pick(openDates[index - 1])}>‹</button>
          <button type="button" aria-label="วันถัดไป" disabled={index < 0 || index >= openDates.length - 1} onClick={() => pick(openDates[index + 1])}>›</button>
          <button type="button" onClick={() => calendar.current?.showPicker?.()}>ปฏิทิน</button>
          <input ref={calendar} type="date" tabIndex={-1} aria-label="เลือกวันจากปฏิทิน" value={date}
            min={openDates[0]} max={openDates.at(-1)} onChange={event => {
              if (openDates.includes(event.target.value)) pick(event.target.value)
              else setDateError('วันที่เลือกยังไม่เปิดจอง')
            }} />
        </div>
        {dateError && <p role="alert" className="rebook-error">{dateError}</p>}
        {events.isError ? <p role="alert" className="rebook-error">ไม่สามารถโหลดตารางเวลาได้</p>
          : events.isPending ? <LoadingSpinner label="กำลังโหลดตารางเวลา…" />
          : <RebookSlots date={date} hours={room.operatingHours} events={events.data} start={range.start} end={range.end}
              onChange={next => { create.reset(); setRange(next) }} />}
        <small>เขียว = ว่าง · แดง = จองแล้ว · น้ำเงิน = ที่เลือก</small>
      </>}
    {create.error && <p role="alert" className="rebook-error">{create.error.message}</p>}
    <footer>
      <button type="button" disabled={create.isPending} onClick={close}>ยกเลิก</button>
      <button type="button" className="primary-action" disabled={!ready || create.isPending} onClick={submit}>
        {create.isPending ? 'กำลังส่ง…' : 'ส่งคำขอ'}</button>
    </footer>
  </dialog>
}

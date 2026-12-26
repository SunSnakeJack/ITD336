import { RequestStepper } from '../../../shared/components/RequestStepper'
import { FlowResult } from '../../../shared/components/FlowResult'
import '../../../shared/components/FlowPage.css'
import '../../../shared/components/FlowActions.css'
import '../../keys/components/KeyFlow.css'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FormEvent, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { getRequesterStatus, ROLE_LABELS, type AuthIdentity } from '../../auth/auth.types'
import { createBooking } from '../../bookings/booking.service'
import { bookingKeys } from '../../bookings/booking.queries'
import { publicRoomsQuery, publicScheduleEventsQuery, scheduleKeys } from '../../schedules/schedule.queries'
import { LoadingSpinner } from '../../../shared/components/LoadingSpinner'
import { SelectField } from '../../../shared/components/SelectField'
import { formatThaiDate } from '../../keys/utils/format-thai-date'
import { meetingBookingPolicyQuery } from '../meeting-booking-policy'
import { canOverrideMeetingEvent, meetingTimeOptions } from '../utils/meeting-time-options'
import { meetingRoomDisplayName } from '../utils/meeting-room-display'
import { staffUsageQueryKey } from '../../staff/reporting/staff-usage.queries'
import { hasViewerPermission, useViewerPermissions } from '../../auth/viewer-permissions.queries'
import { availableEndTimes, timeSelectOptions, isRoomSlotOccupied } from '../../schedules/request-time-options'
import './MeetingRoomRequestPage.css'
import { useTabDraft } from '../../../shared/components/useTabDraft'
import { rememberPublicMenu } from '../../public/public-navigation-memory'
import { clearMeetingDetailTimes } from '../utils/meeting-detail-selection'

interface MeetingDraft {
  selectedDate: string | null
  selectedStart: string
  selectedEnd: string
  purpose: string
  reviewSlot: { date: string; start: string; end: string } | null
}

function Row({ label, value }: { label: string; value: string }) { return <div><dt>{label}</dt><dd>{value}</dd></div> }
function BookingErrorDialog({ message, onClose }: { message: string; onClose: () => void }) { return <div className="booking-error-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><div role="dialog" aria-modal="true" aria-label="ไม่สามารถจองห้องได้"><button type="button" aria-label="ปิด" onClick={onClose}>×</button><h2>ไม่สามารถจองห้องได้</h2><p>{message}</p><button type="button" className="primary-action" onClick={onClose}>ตกลง</button></div></div> }

export function MeetingRoomRequestPage({ identity, authLoading }: { identity: AuthIdentity | null; authLoading: boolean }) {
  const { roomId = '' } = useParams()
  const [params] = useSearchParams()
  const client = useQueryClient()
  const rooms = useQuery(publicRoomsQuery())
  const access = useViewerPermissions(identity)
  const canBook = hasViewerPermission(access.data, 'MEETING_BOOK')
  const canOverride = canBook && hasViewerPermission(access.data, 'BOOKING_OVERRIDE')
  const room = rooms.data?.find((item) => item.id === roomId)
  const policy = useQuery({ ...meetingBookingPolicyQuery(), enabled: Boolean(identity) })
  const scope = identity?.userId ?? 'guest'
  const [draft, updateDraft, clearDraft] = useTabDraft<MeetingDraft>(`draft:meeting:${scope}:${roomId}`, {
    selectedDate: params.get('date'), selectedStart: params.get('start') ?? '', selectedEnd: params.get('end') ?? '',
    purpose: '', reviewSlot: null,
  })
  const { selectedDate, selectedStart, selectedEnd, purpose, reviewSlot } = draft
  const dates = policy.data?.allowed_dates ?? []
  const date = selectedDate && dates.includes(selectedDate) ? selectedDate : dates[0] ?? ''
  const schedule = useQuery({ ...publicScheduleEventsQuery({ roomId, from: date, to: date }), enabled: Boolean(date && roomId && identity) })
  const now = new Date()
  const availableTimes = policy.data && date
    ? meetingTimeOptions(date, now, room?.operatingHours?.opensAt ?? policy.data.opens_at,
      room?.operatingHours?.closesAt ?? policy.data.closes_at, room?.operatingHours?.slotMinutes) : []
  const blockingEvents = (schedule.data ?? []).filter((event) => !canOverrideMeetingEvent(canOverride, event, now))
  const unavailable = (time: string) => isRoomSlotOccupied(date, time, availableTimes, blockingEvents)
  const startOptions = timeSelectOptions(availableTimes.slice(0, -1), unavailable)
  const startTime = selectedStart
    ? startOptions.find((option) => option.value === selectedStart && !option.disabled)?.value ?? ''
    : startOptions.find((option) => !option.disabled)?.value ?? ''
  const endOptions = timeSelectOptions(availableEndTimes(availableTimes, startTime, unavailable))
  const endTime = selectedEnd
    ? endOptions.find((option) => option.value === selectedEnd)?.value ?? ''
    : endOptions[0]?.value ?? ''

  const [error, setError] = useState('')
  const save = useMutation({
    mutationFn: () => createBooking({ roomId, startsAt: `${reviewSlot?.date}T${reviewSlot?.start}:00+07:00`, endsAt: `${reviewSlot?.date}T${reviewSlot?.end}:00+07:00`, purpose: purpose.trim(), requiresKey: true }),
    onSuccess: async () => {
      clearDraft()
      if (reviewSlot) clearMeetingDetailTimes(scope, roomId, reviewSlot.date)
      rememberPublicMenu(scope, '/meeting-room', '/meeting-room')
      await Promise.all([
        client.invalidateQueries({ queryKey: [...scheduleKeys.all, 'public-events'] }),
        client.invalidateQueries({ queryKey: scheduleKeys.publicMeetingWeeks() }),
        client.invalidateQueries({ queryKey: scheduleKeys.publicMeetingBookings(roomId) }),
        client.invalidateQueries({ queryKey: bookingKeys.mine }),
        client.invalidateQueries({ queryKey: staffUsageQueryKey }),
      ])
    },
  })

  if (authLoading || rooms.isPending) return <LoadingSpinner label="กำลังโหลดแบบฟอร์ม…" />
  if (!identity) return <Navigate to={`/login?returnTo=${encodeURIComponent(`/meeting-room/${roomId}/request?${params.toString()}`)}`} replace />
  if (!room || room.usageScope !== 'MEETING') return <Navigate to="/meeting-room" replace />

  if (access.isPending) return <LoadingSpinner label="กำลังตรวจสอบสิทธิ์…" />
  if (!canBook) return <p role="alert">บัญชีนี้ไม่มีสิทธิ์จองห้องประชุม</p>

  const validate = () => {
    if (!purpose.trim()) return 'กรุณาระบุวัตถุประสงค์'
    if (!date) return 'กรุณาเลือกวันที่จอง'
    if (!schedule.isSuccess) return 'ไม่สามารถตรวจสอบช่วงเวลาว่างได้'
    if (!startTime || !endTime || endTime <= startTime) return 'เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่มต้น'
    return ''
  }
  const submit = (event: FormEvent) => { event.preventDefault(); const message = validate(); setError(message); if (!message) updateDraft({ reviewSlot: { date, start: startTime, end: endTime } }) }
  const changeDate = (nextDate: string) => updateDraft({ selectedDate: nextDate, selectedStart: '', selectedEnd: '' })
  const changeStart = (nextStart: string) => updateDraft({ selectedStart: nextStart, selectedEnd: '' })
  const confirm = async () => {
    if (!reviewSlot) return
    const [latest, latestRooms, latestPolicy] = await Promise.all([schedule.refetch(), rooms.refetch(), policy.refetch()])
    const currentTime = new Date()
    const latestRoom = latestRooms.data?.find(item => item.id === roomId)
    const hours = latestRoom?.operatingHours
    const times = latestPolicy.data ? meetingTimeOptions(reviewSlot.date, currentTime,
      hours?.opensAt ?? latestPolicy.data.opens_at, hours?.closesAt ?? latestPolicy.data.closes_at, hours?.slotMinutes) : []
    const blocked = (latest.data ?? []).filter(event => !canOverrideMeetingEvent(canOverride, event, currentTime))
    if (!latest.isSuccess || !latestRooms.isSuccess || !latestRoom?.active || !latestPolicy.isSuccess || !latestPolicy.data.allowed_dates.includes(reviewSlot.date) || reviewSlot.date !== date || !times.includes(reviewSlot.start)
      || !availableEndTimes(times, reviewSlot.start, time => isRoomSlotOccupied(date, time, times, blocked)).includes(reviewSlot.end)) {
      setError(latest.isError ? 'ไม่สามารถตรวจสอบช่วงเวลาว่างได้ กรุณาลองใหม่' : 'ช่วงเวลาที่เลือกใช้ไม่ได้แล้ว กรุณาเลือกเวลาใหม่')
      updateDraft({ reviewSlot: null })
      return
    }
    save.mutate()
  }
  const step = save.isSuccess ? 3 : reviewSlot ? 2 : 1
  const stepper = <RequestStepper step={step} label="ขั้นตอนการจองห้องประชุม" />
  const pendingApproval = save.data?.status === 'PENDING'
  const requesterStatus = getRequesterStatus(identity) ?? identity.role
  const roomDisplayName = meetingRoomDisplayName(room)

  const slot = { date: reviewSlot?.date ?? date, start: reviewSlot?.start ?? startTime, end: reviewSlot?.end ?? endTime }
  // Formatted only after a slot is chosen: there is no date yet while the booking policy loads.
  const bookingRows: Array<[string, string]> = step === 1 ? [] : [
    ['ห้องที่จอง', roomDisplayName], ['วันที่จอง', formatThaiDate(slot.date)],
    ['เวลาเริ่มต้น', `${slot.start} น.`], ['เวลาสิ้นสุด', `${slot.end} น.`], ['วัตถุประสงค์', purpose],
  ]

  if (step === 3) return <section className="key-request-entry key-booking-form-page key-request-success flow-page">
    <header><h1>ผลการจอง</h1></header>{stepper}
    <FlowResult pending={pendingApproval}
      title={pendingApproval ? 'ส่งคำขอจองห้องแล้ว รออนุมัติ' : 'บันทึกการจองห้องสำเร็จ'}
      subtitle={pendingApproval ? 'ระบบจะแจ้งผลทางอีเมลและกระดิ่งแจ้งเตือน' : `ใช้ห้องได้ตามเวลา ${slot.start} น.`}
      rows={bookingRows}
      next={pendingApproval ? 'กรุณารอเจ้าหน้าที่ตรวจสอบและอนุมัติคำขอ' : 'เข้าใช้ห้องตามวันและเวลาที่จอง'}
      back={{ to: '/meeting-room', label: 'กลับไปเลือกห้อง' }} history="/account/requests" />
  </section>

  if (step === 2) return <section className="key-request-entry key-booking-form-page key-request-review flow-page">
    <header><h1>ตรวจสอบข้อมูล</h1></header>{stepper}
    <section className="flow-card"><h2>ข้อมูลผู้จอง</h2><dl className="flow-rows"><Row label="ชื่อ – นามสกุล" value={identity.fullName}/><Row label="อีเมล" value={identity.email}/></dl></section>
    <section className="flow-card"><h2>ข้อมูลการจอง</h2><dl className="flow-rows">{bookingRows.map(([label, value]) => <Row key={label} label={label} value={value}/>)}</dl></section>
    {canOverride && <p>หากเวลาซ้อนกับรายการจองทั่วไปที่ยังไม่เริ่ม ระบบจะใช้สิทธิ์จองทับเมื่อยืนยัน</p>}
    <div className="key-review-actions key-pair-actions"><button type="button" disabled={save.isPending} onClick={() => updateDraft({ reviewSlot: null })}>กลับไปแก้ไข</button><button className="primary-action review-confirm-action" type="button" disabled={save.isPending || schedule.isFetching || rooms.isFetching || policy.isFetching} onClick={() => void confirm()}>{save.isPending ? 'กำลังบันทึก…' : 'ยืนยันการจอง'}</button></div>
    {save.error && <BookingErrorDialog message={save.error.message} onClose={() => save.reset()}/>}
  </section>

  return <section className="key-request-entry key-booking-form-page meeting-booking-form flow-page">
    <header><h1>แบบฟอร์มจองห้องประชุม</h1></header>
    {stepper}
    <form className="key-request-form" onSubmit={submit} noValidate>
      <section className="flow-card"><h2><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>ข้อมูลผู้จอง</h2><div className="flow-times"><label className="flow-field">สถานะ<input readOnly value={requesterStatus ? ROLE_LABELS[requesterStatus] : 'ผู้ใช้งาน'}/></label><label className="flow-field">ชื่อ–นามสกุล<input readOnly value={identity.fullName}/></label></div><label className="flow-field">อีเมล<input readOnly value={identity.email}/></label></section>
      <section className="flow-card"><h2><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M9 12h6M9 16h6"/></svg>วัตถุประสงค์</h2><label className="flow-field">ระบุวัตถุประสงค์ *<textarea aria-label="ระบุวัตถุประสงค์" required rows={3} value={purpose} onChange={(event) => updateDraft({ purpose: event.target.value })} placeholder="กรุณาระบุวัตถุประสงค์"/></label></section>
      <section className="flow-card">
        <h2>วันและเวลาที่จองห้อง</h2>
        <div className="flow-field"><SelectField label="วันที่จอง" value={date} disabled={!dates.length} onChange={changeDate}
          placeholder={policy.isError ? 'ไม่สามารถโหลดวันที่เปิดจองได้' : policy.isPending ? 'กำลังโหลดวันที่เปิดจอง…' : 'ไม่มีวันที่เปิดจอง'}
          options={dates.map(day => ({ value: day, label: formatThaiDate(day) }))} /></div>
        <div className="flow-times"><div className="flow-field"><SelectField label="เวลาเริ่มต้น" value={startTime} placeholder="เลือกเวลาเริ่มต้น" options={startOptions} onChange={changeStart} placement="top"/></div><div className="flow-field"><SelectField label="เวลาสิ้นสุด" value={endTime} placeholder="เลือกเวลาสิ้นสุด" options={endOptions} disabled={!startTime} onChange={time => updateDraft({ selectedEnd: time })} placement="top"/></div></div>
        {date && !startTime && <p role="status">ไม่มีช่วงเวลาเปิดจองเหลือสำหรับวันที่เลือก</p>}
      </section>
      {error && <p className="panel-error" role="alert">{error}</p>}
      <div className="key-pair-actions"><Link to={`/meeting-room/${roomId}`}>ย้อนกลับ</Link><button className="primary-action" disabled={!date || !endTime || !schedule.isSuccess}>ถัดไป</button></div>
    </form>
  </section>
}

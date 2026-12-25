import { hasViewerPermission, keyRequestPermission, useViewerPermissions } from '../../auth/viewer-permissions.queries'
import { thaiRoomType } from '../../rooms/utils/room-type-label'
import { keyCatalogPath } from '../utils/key-catalog-path'
import { KeySignInGate } from '../components/KeySignInGate'
import { RequestStepper } from '../../../shared/components/RequestStepper'
import { saturdayPolicyQuery } from '../../schedules/saturday-policy.queries'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FormEvent, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { getRequesterStatus, ROLE_LABELS, type AuthIdentity } from '../../auth/auth.types'
import { publicRoomsQuery, publicScheduleEventsQuery, scheduleKeys } from '../../schedules/schedule.queries'
import { LoadingSpinner } from '../../../shared/components/LoadingSpinner'
import { createKeyRequest, KeyRequestOperatingHoursError } from '../key.service'
import type { KeyRequestResult } from '../key.types'
import { validateKeyRequest } from '../utils/key-request-rules'
import { keyLoanKeys, keyRequestReferenceOptionsQuery } from '../key.queries'
import { RequesterStatusSelect } from '../components/RequesterStatusSelect'
import { KeyRequestReview } from '../components/KeyRequestReview'
import { KeyRequestSuccess } from '../components/KeyRequestSuccess'
import { KeyRoomNotFound } from '../components/KeyRoomNotFound'
import { LecturerCombobox } from '../components/LecturerCombobox'
import { SelectField } from '../../../shared/components/SelectField'
import { availableEndTimes, timeSelectOptions, DEFAULT_ROOM_SLOT_POLICY, isRoomSlotElapsed, roomSlotTimes, isRoomSlotOccupied } from '../../schedules/request-time-options'
import { formatThaiDate } from '../utils/format-thai-date'
import { clockOptions } from '../utils/key-catalog-time'
import '../../../shared/components/FlowPage.css'
import '../../../shared/components/FlowActions.css'
import '../components/KeyFlow.css'
import { KeyRoomAside } from '../components/KeyRoomAside'
import { keyDuration } from '../utils/key-duration'
import { KeyRequestSummaryCard } from '../components/KeyRequestSummaryCard'
import { useTabDraft } from '../../../shared/components/useTabDraft'
import { rememberPublicMenu } from '../../public/public-navigation-memory'

interface KeyDraft {
  appliedSelection?: string
  replacementDate?: string
  name?: string
  email?: string
  guestStatus: 'STUDENT' | 'TEACHER'
  purposeType: 'TEACHING' | 'OTHER' | null
  purpose: string
  courseCode: string
  referenceOptionId: string
  selectedStart: string
  selectedEnd: string
  reviewing: boolean
}

function bangkokDate() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}

export function KeyRequestFormPage({ identity, authLoading }: { identity: AuthIdentity | null; authLoading: boolean }) {
  const queryClient = useQueryClient()
  const { roomId = '' } = useParams()
  const [searchParams] = useSearchParams()
  const rooms = useQuery(publicRoomsQuery())
  const saturday = useQuery(saturdayPolicyQuery())
  const referenceOptions = useQuery(keyRequestReferenceOptionsQuery(identity?.userId))
  const room = rooms.data?.find((item) => item.id === roomId && item.usageScope === 'LABORATORY')
  const access = useViewerPermissions(identity)
  const permitted = hasViewerPermission(access.data, keyRequestPermission(room?.requiresSsoForKeyRequest))
  const requestedDate = useMemo(() => searchParams.get('date') ?? bangkokDate(), [searchParams])
  const scope = identity?.userId ?? 'guest'
  const incomingStart = searchParams.get('start') ?? ''
  const incomingEnd = searchParams.get('end') ?? ''
  const incomingSelection = incomingStart && incomingEnd
    ? JSON.stringify([searchParams.get('selection'), incomingStart, incomingEnd]) : ''
  // Separate direct entry from room selections and ignore legacy implicit time defaults.
  const entry = incomingSelection ? 'room-selection' : 'direct'
  const [draft, updateDraft, clearDraft] = useTabDraft<KeyDraft>(`draft:key:v2:${scope}:${roomId}:${requestedDate}:${entry}`, {
    guestStatus: 'STUDENT', purposeType: null, purpose: '', courseCode: '', referenceOptionId: '',
    selectedStart: '', selectedEnd: '', reviewing: false,
  })
  if (!authLoading && incomingSelection && draft.appliedSelection !== incomingSelection) {
    // Consume each explicit room selection once so reopening this URL restores subsequent form edits.
    updateDraft({ appliedSelection: incomingSelection, replacementDate: undefined, selectedStart: incomingStart, selectedEnd: incomingEnd, reviewing: false })
  }
  const date = draft.replacementDate ?? requestedDate
  const resetToToday = () => updateDraft({ replacementDate: bangkokDate(), selectedStart: '', selectedEnd: '', reviewing: false })
  const { guestStatus, purposeType, purpose, courseCode, referenceOptionId, selectedStart, selectedEnd, reviewing } = draft
  const setRequesterField = (field: 'name' | 'email', value: string) => updateDraft({ [field]: value })
  const setGuestStatus = (value: KeyDraft['guestStatus']) => updateDraft({ guestStatus: value })
  const setPurposeType = (value: KeyDraft['purposeType']) => updateDraft({ purposeType: value })
  const setPurpose = (value: string) => updateDraft({ purpose: value })
  const setCourseCode = (value: string) => updateDraft({ courseCode: value })
  const setReferenceOptionId = (value: string) => updateDraft({ referenceOptionId: value })
  const setStartTime = (value: string) => updateDraft({ selectedStart: value, selectedEnd: '' })
  const setEndTime = (value: string) => updateDraft({ selectedEnd: value })
  const setReviewing = (value: boolean) => updateDraft({ reviewing: value })
  const accountStatus = getRequesterStatus(identity)
  const requesterType = accountStatus ?? guestStatus
  const displayRole = identity?.role ?? requesterType
  const events = useQuery({ ...publicScheduleEventsQuery({ roomId, from: date, to: date }), enabled: rooms.isSuccess && Boolean(room && permitted && (!room.requiresLoginForKeyRequest || identity)) })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [result, setResult] = useState<KeyRequestResult | null>(null)
  const save = useMutation({ mutationFn: createKeyRequest, onError: (error) => {
    if (error instanceof KeyRequestOperatingHoursError) {
      setErrors({ time: error.message })
      setReviewing(false)
      void rooms.refetch()
    }
  }, onSuccess: async (created) => {
    clearDraft()
    rememberPublicMenu(scope, '/keys', keyCatalogPath(room?.requiresSsoForKeyRequest))
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: scheduleKeys.all }),
      queryClient.invalidateQueries({ queryKey: keyLoanKeys.all }),
    ])
    setResult(created)
  } })

  if (authLoading) return <LoadingSpinner label="กำลังตรวจสอบบัญชี…" />
  if (rooms.isPending) return <LoadingSpinner label="กำลังโหลดข้อมูลห้อง…" />
  if (rooms.isError) return <section className="key-request-entry" role="alert">ไม่สามารถโหลดข้อมูลห้องได้ <button type="button" onClick={() => void rooms.refetch()}>ลองใหม่</button></section>
  if (!room) return <KeyRoomNotFound />
  if (access.isPending) return <LoadingSpinner label="กำลังตรวจสอบสิทธิ์…" />
  if (access.isError) return <p role="alert">ไม่สามารถตรวจสอบสิทธิ์เบิกกุญแจได้ <button onClick={() => void access.refetch()}>ลองใหม่</button></p>
  if (!identity && (room.requiresLoginForKeyRequest || !permitted)) return <section className="key-request-entry key-room-detail key-time-page key-auth-required">
    <h1>ห้อง {room.code}</h1>
    <KeySignInGate needsApproval={Boolean(room.requiresSsoForKeyRequest)} backTo={`/keys/rooms/${roomId}`}
      signIn={<Link className="primary-action" to={`/login?returnTo=${encodeURIComponent(`/keys/rooms/${roomId}/request${searchParams.size ? `?${searchParams.toString()}` : ''}`)}`}>เข้าสู่ระบบ</Link>} />
  </section>
  if (!permitted) return <p role="alert">บัญชีนี้ไม่มีสิทธิ์เบิกกุญแจห้องนี้</p>
  const requesterName = (room.requiresSsoForKeyRequest ? undefined : draft?.name) ?? identity?.fullName ?? ''
  const requesterEmail = (room.requiresSsoForKeyRequest ? undefined : draft?.email) ?? identity?.email ?? ''
  const effectivePurpose = purposeType === 'TEACHING' ? 'เปิดห้องเพื่อการเรียนการสอน' : purpose
  const selectedReference = referenceOptions.data?.find((option) => option.id === referenceOptionId)
  const courseRequired = purposeType === 'TEACHING'

  const now = new Date()
  const hours = room.operatingHours ?? DEFAULT_ROOM_SLOT_POLICY
  const slots = roomSlotTimes(hours)
  const startOptions = timeSelectOptions(
    slots.slice(0, -1).filter(time => !isRoomSlotElapsed(date, time, slots, now)),
    (time) => isRoomSlotOccupied(date, time, slots, events.data ?? []),
  )
  const startTime = reviewing || result ? selectedStart
    : startOptions.find((option) => option.value === selectedStart && !option.disabled)?.value ?? ''
  const endOptions = timeSelectOptions(availableEndTimes(slots, startTime, (time) =>
    isRoomSlotOccupied(date, time, slots, events.data ?? []),
  ))
  const endTime = reviewing || result || endOptions.some((option) => option.value === selectedEnd) ? selectedEnd : ''
  const noTimesToday = date === bangkokDate() && events.isSuccess && startOptions.every(option => option.disabled)
  const selectionUnavailable = Boolean(events.isSuccess && (
    (selectedStart && !startTime) || (selectedEnd && !endTime)
  ))
  const roomFacts: Array<[string, string]> = [['ประเภทห้อง', thaiRoomType(room.roomTypeName)], ['อุปกรณ์', room.equipment?.join(' · ') || 'ยังไม่มีข้อมูลอุปกรณ์เพิ่มเติม']]
  const aside = (rows: Array<[string, string]>) => <KeyRoomAside roomCode={room.code} imageUrl={room.imageUrl} rows={rows} />
  const length = startTime && endTime ? keyDuration(startTime, endTime) : ''

  if (result) return <KeyRequestSuccess aside={aside([...roomFacts, ['วันที่ · ระยะเวลา', `${formatThaiDate(date)} · ${length}`]])} catalogPath={keyCatalogPath(room.requiresSsoForKeyRequest)} requestCode={result.request_code} status={result.status} roomCode={room.code} date={date} startTime={startTime} endTime={endTime} purpose={effectivePurpose} />

  const requestInput = {
    roomId, requesterName, requesterEmail, purposeType: purposeType ?? 'OTHER', purpose: effectivePurpose,
    startsAt: `${date}T${startTime}:00+07:00`, endsAt: `${date}T${endTime}:00+07:00`,
    courseCode: courseRequired ? courseCode.trim() : undefined,
    requesterType, referenceOptionId: courseRequired && requesterType === 'STUDENT' ? referenceOptionId || undefined : undefined,
  }

  const confirm = async () => {
    const [latest, latestRooms] = await Promise.all([events.refetch(), rooms.refetch()])
    const latestRoom = latestRooms.data?.find(item => item.id === roomId)
    const latestSlots = roomSlotTimes(latestRoom?.operatingHours)
    const occupied = (time: string) => isRoomSlotOccupied(date, time, latestSlots, latest.data ?? [])
    const valid = latest.isSuccess && latestRooms.isSuccess && latestRoom?.active
      && !isRoomSlotElapsed(date, startTime, latestSlots, new Date())
      && availableEndTimes(latestSlots, startTime, occupied).includes(endTime)
    if (!valid) {
      setErrors({ time: latest.isError || latestRooms.isError ? 'ไม่สามารถตรวจสอบช่วงเวลาว่างได้ กรุณาลองใหม่' : 'ช่วงเวลาที่เลือกใช้ไม่ได้แล้ว กรุณาเลือกเวลาใหม่' })
      if (date < bangkokDate()) resetToToday()
      else setReviewing(false)
      return
    }
    save.mutate(requestInput)
  }

  if (reviewing) return <KeyRequestReview aside={aside([...roomFacts, ['ระยะเวลา · การอนุมัติ', `${length} · ${room.requiresSsoForKeyRequest ? 'ต้องรออนุมัติ' : 'ไม่ต้องรออนุมัติ'}`], ['รับกุญแจที่', 'สำนักงานคณะ']])} roomCode={room.code} requesterName={requesterName} requesterEmail={requesterEmail} requesterStatus={ROLE_LABELS[displayRole]} date={date} startTime={startTime} endTime={endTime} purpose={effectivePurpose} courseCode={courseRequired ? courseCode.trim() : undefined} lecturerName={courseRequired && requesterType === 'STUDENT' ? selectedReference?.lecturerName : undefined} submitting={save.isPending || events.isFetching || rooms.isFetching} error={save.error?.message} onBack={() => setReviewing(false)} onConfirm={() => void confirm()} />

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const startsAt = `${date}T${startTime}:00+07:00`
    const endsAt = `${date}T${endTime}:00+07:00`
    const ruleResult = validateKeyRequest({ email: requesterEmail, startsAt, endsAt, openSaturday: saturday.data, hours })
    const nextErrors: Record<string, string> = { ...ruleResult.errors }
    if (!requesterName.trim()) nextErrors.name = 'กรุณากรอกชื่อ–นามสกุล'
    if (!purposeType) nextErrors.purposeType = 'กรุณาเลือกวัตถุประสงค์'
    if (purposeType === 'OTHER' && !purpose.trim()) nextErrors.purpose = 'กรุณาระบุวัตถุประสงค์'
    if (!events.isSuccess) nextErrors.time = 'ไม่สามารถตรวจสอบช่วงเวลาว่างได้'
    else if (!startTime || !endTime) nextErrors.time = 'กรุณาเลือกเวลาเริ่มต้นและเวลาสิ้นสุด'
    if (courseRequired) {
      if (!courseCode.trim()) nextErrors.courseCode = 'กรุณากรอกรหัสวิชา'
      if (requesterType === 'STUDENT' && !selectedReference) {
        nextErrors.referenceOptionId = 'กรุณาเลือกอาจารย์ผู้สอน'
      }
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    setReviewing(true)
  }

  const fieldLabels: Record<string, string> = {
    date: 'วันที่', time: 'เวลาเบิก/คืน', name: 'ชื่อ–นามสกุล', email: 'อีเมลมหาวิทยาลัย',
    purposeType: 'วัตถุประสงค์', purpose: 'วัตถุประสงค์', courseCode: 'รหัสวิชา', referenceOptionId: 'อาจารย์ผู้สอน',
  }
  const invalid = Object.keys(errors).filter(key => key in fieldLabels)
  const focusFirstError = () => document.querySelector<HTMLElement>(`[data-field~="${invalid[0]}"] :is(input, textarea, button)`)?.focus()
  const validDate = Number.isFinite(Date.parse(date))
  const dateLabel = !validDate ? '' : date === bangkokDate() ? 'วันนี้' : formatThaiDate(date)

  return <section className="key-request-entry key-booking-form-page flow-page">
    <header><h1>ข้อมูลผู้เบิก</h1></header>
    <RequestStepper step={1} label="ขั้นตอนการเบิกกุญแจ" />
    <form className="key-request-form" onSubmit={submit} noValidate>
      {invalid.length > 0 && <button type="button" className="flow-error-summary" onClick={focusFirstError}>มี {invalid.length} ช่องที่ต้องแก้: {invalid.map(key => fieldLabels[key]).join(', ')} (แตะเพื่อไปที่ช่อง)</button>}
      <section className="flow-card" data-field="date time" aria-label="เวลาเบิกและคืนกุญแจ">
        <p className="flow-muted">{room.code} · {dateLabel}</p>
        {date < bangkokDate() && <button type="button" onClick={resetToToday}>เลือกเวลาของวันนี้</button>}
        <div className="flow-times"><SelectField label="เวลาเบิก" value={startTime} placeholder="เลือกเวลา" options={clockOptions(startOptions)} onChange={setStartTime}/><SelectField label="เวลาคืน" value={endTime} placeholder="เลือกเวลา" options={clockOptions(endOptions)} disabled={!startTime} onChange={setEndTime}/></div>
        {(errors.date || errors.time) && <p className="panel-error" role="alert">{errors.date ?? errors.time}</p>}
        {selectionUnavailable && !errors.date && !errors.time && !save.error && <p className="panel-error" role="alert">ช่วงเวลาที่เลือกใช้ไม่ได้แล้ว กรุณาเลือกเวลาใหม่</p>}
        {noTimesToday && <p role="status">วันนี้ไม่มีช่วงเวลาว่าง <Link to={keyCatalogPath(room.requiresSsoForKeyRequest)}>กลับไปเลือกห้อง</Link></p>}
        {events.isPending && <p role="status">กำลังตรวจสอบช่วงเวลาว่าง…</p>}
      </section>
      <section className="flow-card" aria-labelledby="requester-heading">
        <h2 className="key-section-heading" id="requester-heading"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg><span>ข้อมูลผู้เบิกกุญแจ</span></h2>
        <div className="flow-field">{identity?.role || accountStatus ? <label className="flow-field">สถานะ<input readOnly value={ROLE_LABELS[displayRole]}/></label> : <RequesterStatusSelect value={requesterType} onChange={setGuestStatus}/>}</div>
        <label className="flow-field" data-field="name">ชื่อ–นามสกุล<input aria-label="ชื่อ–นามสกุล" aria-invalid={Boolean(errors.name)} required placeholder="กรุณากรอกชื่อ–นามสกุล" value={requesterName} readOnly={Boolean(room.requiresSsoForKeyRequest)} onChange={(event) => setRequesterField('name', event.target.value)} />{errors.name && <small role="alert">{errors.name}</small>}</label>
        <label className="flow-field" data-field="email">อีเมลมหาวิทยาลัย<input aria-label="อีเมลมหาวิทยาลัย" aria-invalid={Boolean(errors.email)} type="email" required placeholder="name@northbkk.ac.th" value={requesterEmail} readOnly={Boolean(room.requiresSsoForKeyRequest)} onChange={(event) => setRequesterField('email', event.target.value)} />{errors.email && <small role="alert">{errors.email}</small>}</label>
      </section>
      <fieldset className="flow-card" data-field="purposeType purpose" aria-labelledby="key-purpose-heading">
        <h2 id="key-purpose-heading" className="key-section-heading"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M9 12h6M9 16h6"/></svg><span>วัตถุประสงค์</span></h2>
        <label className="flow-choice"><input type="radio" name="purposeType" checked={purposeType==='TEACHING'} onChange={()=>setPurposeType('TEACHING')}/><span>เพื่อเปิดห้องการเรียนการสอน</span></label>
        {courseRequired && <div className="flow-nested">
          <div className="flow-field" data-field="courseCode"><label htmlFor="course-code-input">รหัสวิชา</label><input id="course-code-input" aria-invalid={Boolean(errors.courseCode)} placeholder="กรอกรหัสวิชา" value={courseCode} onChange={(event) => setCourseCode(event.target.value)} />{errors.courseCode && <small role="alert">{errors.courseCode}</small>}</div>
          {requesterType === 'STUDENT' && <div data-field="referenceOptionId"><LecturerCombobox value={referenceOptionId} options={referenceOptions.data ?? []} onChange={setReferenceOptionId} loading={referenceOptions.isPending} error={referenceOptions.isError ? 'ไม่สามารถโหลดรายชื่ออาจารย์ได้' : errors.referenceOptionId}/></div>}
        </div>}
        <label className="flow-choice"><input type="radio" name="purposeType" checked={purposeType==='OTHER'} onChange={()=>setPurposeType('OTHER')}/><span>อื่นๆ (ระบุรายละเอียด)</span></label>
        {purposeType === 'OTHER' && <div className="flow-nested"><div className="flow-field"><label htmlFor="other-purpose-input">ระบุวัตถุประสงค์ *</label><textarea id="other-purpose-input" aria-label="ระบุวัตถุประสงค์" aria-invalid={Boolean(errors.purpose)} required rows={2} placeholder="เช่น ประชุมโครงงาน" value={purpose} onChange={(event) => setPurpose(event.target.value)} />{errors.purpose && <small role="alert">{errors.purpose}</small>}</div></div>}
        {errors.purposeType && <small role="alert">{errors.purposeType}</small>}
      </fieldset>
      {save.error && !errors.time && <p className="panel-error" role="alert">{save.error.message}</p>}
      <div className="key-pair-actions"><Link to={`/keys/rooms/${roomId}`}>ย้อนกลับ</Link><button className="primary-action" disabled={events.isPending}>ตรวจสอบข้อมูล</button></div>
    </form>
    <KeyRequestSummaryCard roomCode={room.code} capacity={room.capacity} date={validDate ? `${date === bangkokDate() ? 'วันนี้ ' : ''}${formatThaiDate(date)}` : ''} startTime={startTime} endTime={endTime} needsApproval={Boolean(room.requiresSsoForKeyRequest)} roomType={thaiRoomType(room.roomTypeName)} equipment={room.equipment?.join(' · ') ?? ''} requester={[requesterName, ROLE_LABELS[displayRole]].filter(Boolean).join(' · ')} purpose={purposeType ? effectivePurpose : ''} />
  </section>
}

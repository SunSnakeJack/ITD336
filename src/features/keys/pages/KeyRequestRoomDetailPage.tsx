import { hasViewerPermission, keyRequestPermission, useViewerPermissions } from '../../auth/viewer-permissions.queries'
import { keyCatalogPath } from '../utils/key-catalog-path'
import { clockOptions } from '../utils/key-catalog-time'
import { SelectField } from '../../../shared/components/SelectField'
import { availableEndTimes, timeSelectOptions, isRoomSlotElapsed, roomSlotBounds, roomSlotTimes } from '../../schedules/request-time-options'
import { isSaturdayClosed } from '../../schedules/saturday-policy'
import { saturdayPolicyQuery } from '../../schedules/saturday-policy.queries'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { AuthIdentity } from '../../auth/auth.types'
import { publicRoomsQuery, publicScheduleEventsQuery } from '../../schedules/schedule.queries'
import { LoadingSpinner } from '../../../shared/components/LoadingSpinner'
import { RoomScheduleGrid, type RoomScheduleSlot } from '../../schedules/components/RoomScheduleGrid'
import { keyRequestTimingPolicyQuery, publicKeyRequestHistoryQuery } from '../key.queries'
import { isSelectableRange, isTimeSelected } from '../utils/key-slot-selection'
import { GoogleSsoModal } from '../../auth/components/GoogleSsoModal'
import { useTabDraft } from '../../../shared/components/useTabDraft'
import { KeyRoomNotFound } from '../components/KeyRoomNotFound'
import './KeyRequestRoomDetailPage.css'
import '../components/KeyFlow.css'
import '../components/KeyTimePage.css'
import '../../../shared/components/FlowActions.css'
import { KeyBorrowerHistory } from '../components/KeyBorrowerHistory'
import { KeyRoomInfoCard } from '../components/KeyRoomInfoCard'
import { KeySignInGate } from '../components/KeySignInGate'

const bangkokDate = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
const thaiDate = (date:string) => new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', weekday:'long',year:'numeric',month:'long',day:'numeric' }).format(new Date(`${date}T00:00:00+07:00`))

export function KeyRequestRoomDetailPage({ identity }: { identity: AuthIdentity | null }) {
  const { roomId = '' } = useParams()
  const rooms = useQuery(publicRoomsQuery())
  const room = rooms.data?.find((candidate) => candidate.id === roomId && candidate.usageScope === 'LABORATORY')
  const access = useViewerPermissions(identity)
  const date = useMemo(bangkokDate, [])
  const canLoadRoomData = rooms.isSuccess && Boolean(room)
  const events = useQuery({ ...publicScheduleEventsQuery({ roomId, from: date, to: date }), enabled: canLoadRoomData })
  const history = useQuery({ ...publicKeyRequestHistoryQuery(roomId), enabled: canLoadRoomData })
  const saturday = useQuery(saturdayPolicyQuery())
  const closed = isSaturdayClosed(date, saturday.data)
  const timingPolicy=useQuery(keyRequestTimingPolicyQuery())
  const [{ start, end }, updateSelection] = useTabDraft<{ start: string | null; end: string | null }>(
    `draft:key-selection:${identity?.userId ?? 'guest'}:${roomId}:${date}`, { start: null, end: null },
  )
  const [selectionId, setSelectionId] = useState(() => crypto.randomUUID())
  const [showLogin, setShowLogin] = useState(false)
  const [selectionNotice,setSelectionNotice]=useState<string|null>(null)

  useEffect(()=>{if(!selectionNotice)return;const timer=window.setTimeout(()=>setSelectionNotice(null),3000);return()=>window.clearTimeout(timer)},[selectionNotice])

  if (rooms.isPending) return <LoadingSpinner label="กำลังโหลดข้อมูลห้อง…" />
  if (rooms.isError) return <section className="key-request-entry" role="alert">ไม่สามารถโหลดข้อมูลห้องได้ <button type="button" onClick={() => void rooms.refetch()}>ลองใหม่</button></section>
  if (!room) return <KeyRoomNotFound />

  const now = new Date()
  const slots = roomSlotTimes(room.operatingHours)
  const closingTime = slots[slots.length - 1]
  const covers = (item: { startsAt: string; endsAt: string }, time: string) => {
    const [startsAt, endsAt] = roomSlotBounds(date, time, slots)
    return Date.parse(item.startsAt) < endsAt && Date.parse(item.endsAt) > startsAt
  }
  const occupied = (time: string) => events.data?.find(event => covers(event, time))
  const isUnavailable = (time: string) => {
    return closed || Boolean(occupied(time)) || isRoomSlotElapsed(date, time, slots, now, timingPolicy.data ?? false)
  }
  const hasNotElapsed = (time: string) => !isRoomSlotElapsed(date, time, slots, now)
  const startOptions = timeSelectOptions(slots.slice(0, -1).filter(hasNotElapsed), isUnavailable)
  const endOptions = timeSelectOptions(availableEndTimes(slots, start ?? '', isUnavailable).filter(hasNotElapsed))
  const selectedEnd = endOptions.find(option => option.value === end)?.value ?? null
  const changeStart = (time: string | null) => { updateSelection({ start: time, end: null }); setSelectionNotice(null) }
  const changeEnd = (time: string) => { updateSelection({ end: time }); setSelectionId(crypto.randomUUID()); setSelectionNotice(null) }
  const getSlot = (time: string): RoomScheduleSlot => {
    const disabled = isUnavailable(time)
    const event = occupied(time)
    const elapsed = isRoomSlotElapsed(date, time, slots, now)
    const returned = elapsed && events.isSuccess
      ? history.data?.find(item => item.status === 'RETURNED' && covers(item, time)) : undefined

    if (closed) return { state: 'closed', label: 'ปิดให้บริการ', disabled }
    if (!disabled && isTimeSelected(time, start, selectedEnd)) {
      if (time === start) return { state: 'selected', label: 'เริ่ม', disabled }
      return time === selectedEnd ? { state: 'selected', label: 'คืน', disabled } : { state: 'range', label: 'ในช่วง', disabled }
    }
    if (event?.eventType === 'BLOCK') return { state: 'closed', label: 'ปิดให้บริการ', disabled }
    if (event || returned) {
      const publicTitle = returned?.requesterName ?? (event?.id.startsWith('key-request:') ? event.title : '')
      return { state: elapsed ? 'elapsed' : 'occupied', label: publicTitle.split(' · ')[0].trim() || 'มีผู้ใช้', disabled }
    }
    if (elapsed) return { state: 'elapsed', label: 'ผ่านแล้ว', disabled }
    // The closing time can only end a range, so it stays off until a start is chosen.
    if (time === closingTime && !disabled) return !start ? { state: 'elapsed', label: 'คืนเท่านั้น', disabled: true }
      : { state: 'free', label: 'คืนได้', disabled: Boolean(end) }
    return { state: 'free', label: 'ว่าง', disabled }
  }
  const selectSlot = (time: string) => {
    if (isUnavailable(time)){setSelectionNotice('ช่วงเวลานี้ไม่ว่าง กรุณาเลือกเวลาอื่น');return}
    if (time === closingTime && !start) return
    if (time === closingTime && end) { setSelectionNotice(`เวลา ${closingTime} ใช้เป็นเวลาสิ้นสุดเท่านั้น`); return }
    if (start === time) { changeStart(null); return }
    if (!start || end) { changeStart(time); return }
    if (time > start) {
      if(isSelectableRange(start,time,slots,isUnavailable)) changeEnd(time)
      else setSelectionNotice('ไม่สามารถเลือกช่วงเวลานี้ได้ เนื่องจากมีรายการใช้งานห้องคั่นอยู่')
      return
    }
    changeStart(time)
  }
  const requestPath = `/keys/rooms/${room.id}/request?date=${date}&start=${start ?? slots[0]}&end=${selectedEnd ?? ''}&selection=${selectionId}`
  const permitted = hasViewerPermission(access.data, keyRequestPermission(room.requiresSsoForKeyRequest))
  const needsSignIn = !identity && (room.requiresLoginForKeyRequest || !permitted)
  const canRequest = access.isSuccess && !closed && room.active && Boolean(start && selectedEnd) && (!identity || permitted)
  const clearSelection = () => changeStart(null)
  const backPath = keyCatalogPath(room.requiresSsoForKeyRequest)
  const gated = needsSignIn && (access.isSuccess || Boolean(room.requiresLoginForKeyRequest))
  const firstFree = slots.slice(0, -1).findIndex(time => !isUnavailable(time))
  const busyAfter = firstFree < 0 ? -1 : slots.findIndex((time, index) => index > firstFree && isUnavailable(time))
  const freeUntil = !events.isSuccess || firstFree < 0 ? null : busyAfter < 0 ? closingTime : slots[busyAfter]
  const noFreeSlot = events.isSuccess && room.active && !closed && !startOptions.some(option => !option.disabled)
  const range = start && selectedEnd ? `${start}–${selectedEnd}` : null

  return <section className={`key-request-entry key-room-detail key-time-page${gated ? '' : ' has-room-card'}`}>
    <h1>ห้อง {room.code}</h1>
    {gated ? <KeySignInGate needsApproval={Boolean(room.requiresSsoForKeyRequest)} backTo={backPath} roomInfo={<KeyRoomInfoCard room={room} />}
      signIn={<button type="button" className="primary-action" onClick={() => setShowLogin(true)}>เข้าสู่ระบบ</button>} />
    : <div className="key-time-columns">
      <div className="key-time-column">
        <KeyRoomInfoCard room={room} />
        <KeyBorrowerHistory items={history.data ?? []} pending={history.isPending} failed={history.isError} />
      </div>
      <div className="key-time-column">
        <article className="key-time-card key-time-schedule key-schedule-card">
          <div data-testid="key-schedule-heading">
            <h2>เลือกเวลาวันนี้{freeUntil ? ` · ว่างถึง ${freeUntil} น.` : ''}</h2>
            <time className="sr-only" dateTime={date}>{thaiDate(date)} ({date})</time>
            {!noFreeSlot && <p className="key-time-hint">แตะเวลาเริ่ม แล้วแตะเวลาคืน{range ? ` · เลือกแล้ว ${range}` : ''}</p>}
          </div>
          <RoomScheduleGrid times={slots} upcomingTimes={slots.filter(hasNotElapsed)} serviceEnded={now.getTime() >= Date.parse(`${date}T${room.operatingHours?.closesAt ?? closingTime}:00+07:00`)} hasSelectableStart={events.isSuccess && room.active && !closed ? startOptions.some(option => !option.disabled) : undefined} getSlot={getSlot} onSelect={selectSlot} />
          {selectionNotice && <p className="key-selection-notice" role="alert">{selectionNotice}</p>}
          {!noFreeSlot && <>
            <p className="key-time-hint is-edit">หรือแตะช่องด้านล่างเพื่อแก้เวลา</p>
            <div className="key-selected-time">
              <div className="key-time-summary">
                <SelectField label="เวลาเบิก" value={start ?? ''} placeholder="กรุณาเลือก" options={clockOptions(startOptions)} disabled={!startOptions.some(option => !option.disabled)} onChange={changeStart} />
                <SelectField label="เวลาคืน" value={selectedEnd ?? ''} placeholder={start ? 'กรุณาเลือก' : 'เลือกเวลาเบิกก่อน'} options={clockOptions(endOptions)} disabled={!endOptions.length} onChange={changeEnd} />
              </div>
              {start && <button type="button" className="key-reset-selection" onClick={clearSelection}>เลือกช่วงเวลาใหม่</button>}
            </div>
          </>}
        </article>
        {identity && access.isSuccess && !permitted && <p role="status">บัญชีนี้ไม่มีสิทธิ์เบิกกุญแจห้องนี้</p>}
        <div className="key-pair-actions">
          <Link to={backPath}>ย้อนกลับ</Link>
          {!noFreeSlot && <Link className="primary-action" aria-disabled={!canRequest} to={canRequest ? requestPath : '#'}>ต่อไป{range && <span className="key-pair-time"> · {range} น.</span>}</Link>}
        </div>
      </div>
    </div>}
    {showLogin && <GoogleSsoModal returnTo={gated ? `/keys/rooms/${room.id}` : requestPath} onClose={() => setShowLogin(false)} />}
  </section>
}

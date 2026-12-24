import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { publicRoomsQuery } from '../../schedules/schedule.queries'
import { LoadingSpinner } from '../../../shared/components/LoadingSpinner'
import { KeyRoomCatalogCard } from '../components/KeyRoomCatalogCard'
import { keyCatalogDisplayQuery } from '../key-catalog-display.queries'
import type { AuthIdentity } from '../../auth/auth.types'
import '../components/KeyRoomCatalog.css'
import { PublicPageHeading } from '../../../shared/components/PublicPageHeading'
import { keyServiceDaysQuery } from '../key-service-days.queries'
import { MeetingRoomPicker } from '../../meeting-rooms/pages/MeetingRoomEntryPage'
import { useMergedRoomCatalog } from '../../public/useMergedRoomCatalog'
import { KeyRoomTagCard } from '../components/KeyRoomTagCard'
import { KeyBoardList } from '../components/KeyBoardList'
import { KeyBoardStats, matchesFilter, type KeyBoardFilter } from '../components/KeyBoardStats'
import { useKeyBoard } from '../hooks/useKeyBoard'
import { KeyBoardSheet } from '../components/KeyBoardSheet'
import { useKeyActions } from '../components/useKeyActions'
import '../components/KeyBoard.css'

const todayLabel = () => new Intl.DateTimeFormat('th-TH', { dateStyle: 'full', timeZone: 'Asia/Bangkok' }).format(new Date())

export function KeyRequestRoomsPage({ identity, authLoading = false }: { identity: AuthIdentity | null; authLoading?: boolean }) {
  const rooms = useQuery(publicRoomsQuery())
  const display = useQuery(keyCatalogDisplayQuery())
  const serviceDays = useQuery(keyServiceDaysQuery())
  const service = serviceDays.isPending ? 'loading' : serviceDays.isError ? 'error' : 'open'
  const keyTag = display.data === 'key-tags'
  const showHistory = display.data !== 'current-no-history'
  const laboratories = (rooms.data ?? []).filter((room) => room.usageScope === 'LABORATORY')
  const [params, setParams] = useSearchParams()
  const specialSection = useRef<HTMLElement>(null)
  const meetingSection = useRef<HTMLElement>(null)
  const mergedCatalog = useMergedRoomCatalog()
  const loading = rooms.isPending || display.isPending
  const returnToSpecial = params.get('tab') === 'special'
  const returnToMeeting = params.get('section') === 'meeting'

  const [filter, setFilter] = useState<KeyBoardFilter>('all')
  const serviceOf = (roomId: string) => serviceDays.data?.has(roomId) ? 'closed' as const : service
  const board = useKeyBoard([...laboratories].sort((a, b) =>
    Number(Boolean(a.requiresSsoForKeyRequest)) - Number(Boolean(b.requiresSsoForKeyRequest))), identity, serviceOf, keyTag)
  const entries = new Map(board.map(entry => [entry.room.id, entry]))
  const actions = useKeyActions()
  const [openRoom, setOpenRoom] = useState<string | null>(null)
  const openEntry = openRoom ? entries.get(openRoom) : undefined

  useEffect(() => {
    if (returnToSpecial && !loading && window.matchMedia?.('(min-width: 720px)').matches) {
      specialSection.current?.scrollIntoView?.()
    }
  }, [returnToSpecial, loading])

  useEffect(() => {
    if (returnToMeeting && mergedCatalog && !loading) meetingSection.current?.scrollIntoView?.()
  }, [returnToMeeting, mergedCatalog, loading])

  const sections = [
    { id: 'laboratory-rooms', title: 'ห้องปฏิบัติการ', rooms: laboratories.filter((room) => !room.requiresSsoForKeyRequest) },
    { id: 'special-rooms', title: 'ห้องปฏิบัติการพิเศษ', rooms: laboratories.filter((room) => room.requiresSsoForKeyRequest) },
  ]
  const activeSection = returnToSpecial ? 'special-rooms' : 'laboratory-rooms'

  const selectSection = (id: string) => {
    const updated = new URLSearchParams(params)
    if (id === 'special-rooms') updated.set('tab', 'special')
    else updated.delete('tab')
    setParams(updated, { replace: true })
  }

  const tabs = (
    <div className="key-room-tabs" role="tablist" aria-label="ประเภทห้อง" onKeyDown={(event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
      event.preventDefault()
      const next = event.key === 'Home' ? sections[0] : event.key === 'End' ? sections[1]
        : sections.find((section) => section.id !== activeSection)
      if (!next) return
      selectSection(next.id)
      document.getElementById(`${next.id}-tab`)?.focus()
    }}>
      {sections.map(({ id, title, rooms }) => (
        <button key={id} id={`${id}-tab`} type="button" role="tab" aria-controls={`${id}-panel`}
          aria-selected={activeSection === id} tabIndex={activeSection === id ? 0 : -1}
          onClick={() => selectSection(id)}>{keyTag && id === 'special-rooms' ? 'ห้องพิเศษ' : title}
          {keyTag && <span aria-hidden="true"> ({rooms.length})</span>}</button>
      ))}
    </div>
  )

  return <section className="key-request-entry key-room-catalog-page">
    <PublicPageHeading title={keyTag ? 'แผงกุญแจ' : 'เลือกกุญแจที่ต้องการเบิก'}
      description={keyTag ? todayLabel() : 'เลือกห้องที่ต้องการเบิกกุญแจ'} />
    {keyTag && !loading && !rooms.error && <KeyBoardStats entries={board} value={filter} onChange={setFilter} />}
    {(loading || rooms.error) && tabs}
    {loading ? <LoadingSpinner label="กำลังโหลดข้อมูลห้อง…" /> : rooms.error ? <div className="key-request-error" role="alert"><strong>ไม่สามารถโหลดข้อมูลห้องได้</strong><button onClick={() => void rooms.refetch()}>ลองใหม่</button></div> : <div className={keyTag ? 'key-board' : undefined}>
      {keyTag && <p className="key-board-hint">แตะกุญแจที่อยู่ที่แผงเพื่อเบิก แตะกุญแจอื่นเพื่อดูรายละเอียด</p>}
      {tabs}
      <div className={keyTag ? 'key-board-cabinets' : undefined}>{sections.map((section) => (
        <section className="key-room-group" key={section.id} id={`${section.id}-panel`} aria-labelledby={section.id}
          data-active={activeSection === section.id}
          ref={section.id === 'special-rooms' ? specialSection : undefined}>
          <h2 id={section.id}>{section.title}</h2>
          <div className={keyTag ? 'key-tag-grid' : 'key-room-list'}>
            {section.rooms.map((room) => {
              const entry = entries.get(room.id)
              return entry ? <KeyRoomTagCard key={room.id} room={room} available={entry.available} schedule={entry.schedule}
                status={entry.status} dimmed={!matchesFilter(entry.status, filter)}
                onOpen={() => setOpenRoom(room.id)}
                ownLabel={entry.own ? (entry.status === 'pending' ? 'คุณรออนุมัติ' : entry.status === 'booked' ? 'คุณจอง' : 'คุณถืออยู่') : undefined}
                note={entry.own ? (entry.own.canReturn ? 'คุณถืออยู่' : entry.status === 'booked' ? 'คุณจองไว้' : 'คำขอของคุณ') : undefined} />
                : <KeyRoomCatalogCard key={room.id} room={room} identity={identity}
                  showHistory={showHistory} service={serviceOf(room.id)} />
            })}
            {section.rooms.length === 0 && <p className="key-room-empty">ไม่พบห้องในหมวดนี้</p>}
          </div>
        </section>
      ))}</div>
      {keyTag && <KeyBoardList entries={board.filter(entry => matchesFilter(entry.status, filter))} />}
    </div>}
    {openEntry && <KeyBoardSheet entry={openEntry} onClose={() => setOpenRoom(null)}
      onAction={actions.open} onLogin={actions.signIn} />}
    {actions.dialogs}
    {mergedCatalog && !loading && !rooms.error && (
      <section className="key-room-group key-room-meeting-group" aria-labelledby="meeting-rooms" ref={meetingSection}>
        <h2 id="meeting-rooms">การจองห้องประชุม</h2>
        <MeetingRoomPicker identity={identity} authLoading={authLoading} fromCatalog />
      </section>
    )}
  </section>
}

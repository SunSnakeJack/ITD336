import { useQuery } from '@tanstack/react-query'
import { Link, useOutletContext } from 'react-router-dom'
import { LoadingSpinner } from '../../../shared/components/LoadingSpinner'
import { PublicPageHeading } from '../../../shared/components/PublicPageHeading'
import { hasViewerPermission, useViewerPermissions } from '../../auth/viewer-permissions.queries'
import type { AuthIdentity } from '../../auth/auth.types'
import type { PublicLayoutContext } from '../../public/components/PublicLayout'
import { publicRoomsQuery } from '../../schedules/schedule.queries'
import defaultRoomImage from '../../../assets/default-room.jpg'
import './MeetingRoomEntryPage.css'

export function MeetingRoomEntryPage({ identity, authLoading }: { identity: AuthIdentity | null; authLoading: boolean }) {
  return <section className="key-account-page meeting-room-entry">
    <PublicPageHeading title="จองห้องประชุม" description="เลือกห้องเพื่อดูรายละเอียดและเลือกเวลาจอง" />
    <MeetingRoomPicker identity={identity} authLoading={authLoading} />
  </section>
}

export function MeetingRoomPicker({ identity, authLoading, fromCatalog = false }: {
  identity: AuthIdentity | null
  authLoading: boolean
  fromCatalog?: boolean
}) {
  const { openSignIn } = useOutletContext<PublicLayoutContext>()
  const rooms = useQuery(publicRoomsQuery())
  const meetingRooms = (rooms.data ?? []).filter(room => room.usageScope === 'MEETING')
  const access = useViewerPermissions(identity)
  const canBook = hasViewerPermission(access.data, 'MEETING_BOOK')

  return <>
    {authLoading || rooms.isPending || (identity && access.isPending) ? <LoadingSpinner label="กำลังโหลดข้อมูลห้องประชุม…" />
      : rooms.isError ? <p role="alert">ไม่สามารถโหลดข้อมูลห้องประชุมได้</p>
      : meetingRooms.length === 0 ? <p>ยังไม่มีห้องประชุมให้เลือก</p>
      : <>
      {identity && !canBook && <p className="meeting-room-denied">บัญชีนี้ไม่มีสิทธิ์จองห้องประชุม<br />ดูรายละเอียดและตารางได้จากอาจารย์หรือเจ้าหน้าที่</p>}
      <ul className="meeting-room-picker">
        {meetingRooms.map(room => {
          const content = <>
            <img src={room.imageUrl || defaultRoomImage} alt="" loading="lazy" />
            <strong>{room.code}</strong>
            <small>{[room.capacity > 0 ? `${room.capacity} ที่นั่ง` : '', ...(room.equipment ?? [])].filter(Boolean).join(' · ')}</small>
            <em data-open={room.active}>{room.active ? 'เปิดให้บริการ' : 'ปิดให้บริการ'}</em>
            <span>{!room.active ? 'ปิดให้บริการ' : !identity ? 'เข้าสู่ระบบ'
              : canBook ? 'ดูรายละเอียด' : 'ไม่มีสิทธิ์จอง'}</span>
          </>
          return <li key={room.id}>
            {!room.active || (identity && !canBook) ? <div className="meeting-room-tile is-unavailable">{content}</div>
              : !identity ? <button type="button" className="meeting-room-tile is-unavailable" onClick={openSignIn}>{content}</button>
              : <Link className="meeting-room-tile" to={`/meeting-room/${room.id}`} state={fromCatalog ? { fromRoomCatalog: true } : undefined}>{content}</Link>}
          </li>
        })}
      </ul>
      </>}
  </>
}

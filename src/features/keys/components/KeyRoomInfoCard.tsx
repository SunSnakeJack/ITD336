import type { ScheduleRoom } from '../../schedules/schedule.types'
import { thaiRoomType } from '../../rooms/utils/room-type-label'
import defaultRoomImage from '../../../assets/default-room.jpg'

export function KeyRoomInfoCard({ room }: { room: ScheduleRoom }) {
  return <article className="key-time-card key-time-room">
    <img src={room.imageUrl || defaultRoomImage} alt={`ภาพห้อง ${room.code}`} loading="lazy" />
    <div>
      <strong>{thaiRoomType(room.roomTypeName)}{room.capacity > 0 ? ` · ${room.capacity} ที่นั่ง` : ''}</strong>
      <span>{room.equipment?.length ? room.equipment.join(' · ') : 'ยังไม่มีข้อมูลอุปกรณ์เพิ่มเติม'}</span>
      {room.description && <span>{room.description}</span>}
      <em>{room.active ? '' : 'ไม่พร้อมใช้ · '}{room.requiresLoginForKeyRequest ? 'ต้องเข้าสู่ระบบ' : 'ไม่ต้องเข้าสู่ระบบ'} · {room.requiresSsoForKeyRequest ? 'รออนุมัติ' : 'ไม่ต้องรออนุมัติ'}</em>
    </div>
  </article>
}

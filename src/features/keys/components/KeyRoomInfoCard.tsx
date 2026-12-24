import type { ScheduleRoom } from '../../schedules/schedule.types'
import { thaiRoomType } from '../../rooms/utils/room-type-label'
import { RoomSummaryCard } from './RoomSummaryCard'

export function KeyRoomInfoCard({ room }: { room: ScheduleRoom }) {
  return <RoomSummaryCard imageUrl={room.imageUrl} alt={`ภาพห้อง ${room.code}`}
    heading={`${thaiRoomType(room.roomTypeName)}${room.capacity > 0 ? ` · ${room.capacity} ที่นั่ง` : ''}`}
    conditions={`${room.active ? '' : 'ไม่พร้อมใช้ · '}${room.requiresLoginForKeyRequest ? 'ต้องเข้าสู่ระบบ' : 'ไม่ต้องเข้าสู่ระบบ'} · ${room.requiresSsoForKeyRequest ? 'รออนุมัติ' : 'ไม่ต้องรออนุมัติ'}`}
    equipment={room.equipment} description={room.description} />
}

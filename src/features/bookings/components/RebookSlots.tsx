import { isSelectableRange, isTimeSelected } from '../../keys/utils/key-slot-selection'
import { isRoomSlotElapsed, isRoomSlotOccupied, roomSlotTimes, type RoomSlotPolicy } from '../../schedules/request-time-options'
import { RoomScheduleGrid, type RoomScheduleSlot } from '../../schedules/components/RoomScheduleGrid'

/** Free / booked / chosen slots of one day; the first tap sets the start, the next one the end. */
export function RebookSlots({ date, hours, events, start, end, onChange }: {
  date: string
  hours?: RoomSlotPolicy
  events: Array<{ startsAt: string; endsAt: string; eventType?: string }>
  start: string | null
  end: string | null
  onChange: (range: { start: string | null; end: string | null }) => void
}) {
  const times = roomSlotTimes(hours)
  const closing = times.at(-1)
  const now = new Date()
  const elapsed = (time: string) => isRoomSlotElapsed(date, time, times, now)
  const occupied = (time: string) => isRoomSlotOccupied(date, time, times, events)
  const unavailable = (time: string) => elapsed(time) || occupied(time)
  // The closing time can only end a range.
  const canEnd = (time: string) => Boolean(start && !end && time > start && isSelectableRange(start, time, times, unavailable))
  const getSlot = (time: string): RoomScheduleSlot => {
    if (isTimeSelected(time, start, end)) {
      if (time === start) return { state: 'selected', label: 'เริ่ม', disabled: false }
      return time === end ? { state: 'selected', label: 'สิ้นสุด', disabled: false } : { state: 'range', label: 'ในช่วง', disabled: false }
    }
    if (canEnd(time) && time === closing) return { state: 'free', label: 'ว่าง', disabled: false }
    if (elapsed(time)) return { state: 'elapsed', label: 'ผ่านแล้ว', disabled: true }
    if (occupied(time)) return { state: 'occupied', label: 'จองแล้ว', disabled: !canEnd(time) }
    return time === closing ? { state: 'closed', label: 'เวลาปิด', disabled: true } : { state: 'free', label: 'ว่าง', disabled: false }
  }
  const select = (time: string) => {
    if (canEnd(time)) onChange({ start, end: time })
    else if (time !== closing && !unavailable(time)) onChange({ start: time, end: null })
  }
  return <RoomScheduleGrid times={times} upcomingTimes={times.filter(time => !elapsed(time))}
    serviceEnded={now.getTime() >= Date.parse(`${date}T${closing}:00+07:00`)}
    hasSelectableStart={times.slice(0, -1).some(time => !unavailable(time))}
    getSlot={getSlot} onSelect={select} occupiedLabel="จองแล้ว" />
}

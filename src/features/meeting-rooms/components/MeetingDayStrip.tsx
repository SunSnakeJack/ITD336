import type { MeetingStripDay } from '../utils/meeting-strip-days'
import './MeetingDayStrip.css'

const weekday = new Intl.DateTimeFormat('th-TH', { timeZone: 'UTC', weekday: 'short' })
const fullDate = new Intl.DateTimeFormat('th-TH', { timeZone: 'UTC', dateStyle: 'full' })

export function MeetingDayStrip({ days, value, onChange }: {
  days: MeetingStripDay[]; value: string; onChange: (date: string) => void
}) {
  return <div className="meeting-day-strip" role="group" aria-label="เลือกวันที่จอง">
    {days.map(({ date, closed }) => {
      const day = new Date(`${date}T00:00:00Z`)
      return <button type="button" key={date} aria-pressed={date === value} aria-label={closed ? `${fullDate.format(day)} ปิด` : fullDate.format(day)} disabled={closed} onClick={() => onChange(date)}>
        <small>{weekday.format(day)}</small>
        <strong>{day.getUTCDate()}</strong>
        {closed && <small>ปิด</small>}
      </button>
    })}
  </div>
}

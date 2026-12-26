import { addDays } from './model'

const short = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const full = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/** Day stepper for the timeline. */
export function DayNav({ day, today, onChange }: { day: string; today: string; onChange: (day: string) => void }) {
  const noon = new Date(`${day}T12:00:00Z`)
  return <div className="day-nav">
    <button type="button" aria-label="วันก่อนหน้า" onClick={() => onChange(addDays(day, -1))}>‹</button>
    <label className="day-field">
      <span>{day === today ? `วันนี้ · ${short.format(noon)}` : full.format(noon)}</span>
      <input type="date" aria-label="เลือกวันที่" value={day}
        onClick={event => event.currentTarget.showPicker?.()} onChange={event => event.target.value && onChange(event.target.value)} />
    </label>
    <button type="button" aria-label="วันถัดไป" onClick={() => onChange(addDays(day, 1))}>›</button>
    {day !== today && <button type="button" className="day-today" onClick={() => onChange(today)}>กลับวันนี้</button>}
  </div>
}

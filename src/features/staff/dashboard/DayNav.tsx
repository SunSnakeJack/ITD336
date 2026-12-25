import { addDays } from './model'

const short = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const full = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/** Day stepper for the timeline. Days before today are never reachable. */
export function DayNav({ day, today, onChange }: { day: string; today: string; onChange: (day: string) => void }) {
  const go = (next: string) => onChange(next > today ? next : today)
  const noon = new Date(`${day}T12:00:00Z`)
  return <div className="day-nav">
    <button type="button" aria-label="วันก่อนหน้า" disabled={day <= today} onClick={() => go(addDays(day, -1))}>‹</button>
    <label className="day-field">
      <span>{day === today ? `วันนี้ · ${short.format(noon)}` : full.format(noon)}</span>
      <input type="date" aria-label="เลือกวันที่" min={today} value={day}
        onClick={event => event.currentTarget.showPicker?.()} onChange={event => event.target.value && go(event.target.value)} />
    </label>
    <button type="button" aria-label="วันถัดไป" onClick={() => go(addDays(day, 1))}>›</button>
    {day !== today && <button type="button" className="day-today" onClick={() => go(today)}>กลับวันนี้</button>}
  </div>
}

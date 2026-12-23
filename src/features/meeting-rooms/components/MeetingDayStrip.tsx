import './MeetingDayStrip.css'

const weekday = new Intl.DateTimeFormat('th-TH', { timeZone: 'UTC', weekday: 'short' })
const fullDate = new Intl.DateTimeFormat('th-TH', { timeZone: 'UTC', dateStyle: 'full' })

export function MeetingDayStrip({ dates, value, onChange }: {
  dates: string[]; value: string; onChange: (date: string) => void
}) {
  return <div className="meeting-day-strip" role="group" aria-label="เลือกวันที่จอง">
    {dates.map(date => {
      const day = new Date(`${date}T00:00:00Z`)
      return <button type="button" key={date} aria-pressed={date === value} aria-label={fullDate.format(day)} onClick={() => onChange(date)}>
        <small>{weekday.format(day)}</small>
        <strong>{day.getUTCDate()}</strong>
      </button>
    })}
  </div>
}

export type MeetingStripDay = { date: string; closed: boolean }

const DAY = 86_400_000

/** Every day from today to the last bookable one; a Saturday staff did not open is listed as closed. */
export function meetingStripDays(today: string, openDates: string[]): MeetingStripDay[] {
  const open = new Set(openDates)
  const last = [today, ...openDates].sort().at(-1)!
  const days: MeetingStripDay[] = []
  for (let time = Date.parse(`${today}T00:00:00Z`); time <= Date.parse(`${last}T00:00:00Z`); time += DAY) {
    const date = new Date(time).toISOString().slice(0, 10)
    if (open.has(date)) days.push({ date, closed: false })
    else if (new Date(time).getUTCDay() === 6) days.push({ date, closed: true })
  }
  return days
}

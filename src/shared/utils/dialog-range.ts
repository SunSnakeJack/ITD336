const day = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' })
const clock = new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Bangkok' })

export function formatDialogRange(start: string, end: string) {
  return `${day.format(new Date(start))} ${clock.format(new Date(start))}–${clock.format(new Date(end))} น.`
}

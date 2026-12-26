const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' })
const shortDate = new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short' })
const fullDate = new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: 'numeric' })

function dayLabel(value: Date, now: Date) {
  const key = dayKey.format(value)
  if (key === dayKey.format(now)) return 'วันนี้'
  if (key === dayKey.format(new Date(now.getTime() - 86_400_000))) return 'เมื่อวาน'
  return (key.slice(0, 4) === dayKey.format(now).slice(0, 4) ? shortDate : fullDate).format(value)
}

/** Splits newest-first rows into runs of the same Bangkok day. */
export function groupByDay<T extends { created_at: string }>(items: T[], now = new Date()) {
  const groups: Array<{ label: string; items: T[] }> = []
  for (const item of items) {
    const label = dayLabel(new Date(item.created_at), now)
    const last = groups.at(-1)
    if (last?.label === label) last.items.push(item)
    else groups.push({ label, items: [item] })
  }
  return groups
}

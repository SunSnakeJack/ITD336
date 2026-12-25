const thai = (value: string) => {
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${Number(year) + 543}`
}

/** The native date input follows the browser locale, so the chosen range is repeated as พ.ศ. */
export function ThaiDateRange({ from, to }: { from: string; to: string }) {
  if (!from && !to) return null
  const text = from && to ? `${thai(from)} – ${thai(to)}` : from ? `ตั้งแต่ ${thai(from)}` : `ถึง ${thai(to)}`
  return <span className="staff-thai-range" aria-live="polite">{text}</span>
}

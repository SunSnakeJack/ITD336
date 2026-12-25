const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

export function keyDuration(start: string, end: string) {
  const total = minutes(end) - minutes(start)
  return [total >= 60 ? `${Math.floor(total / 60)} ชั่วโมง` : '', total % 60 ? `${total % 60} นาที` : ''].filter(Boolean).join(' ')
}

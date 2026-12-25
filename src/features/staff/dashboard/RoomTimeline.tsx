import type { CSSProperties } from 'react'
import { dayWindow, minutesOfDay, type DayBlock } from './model'

export function RoomTimeline({ rooms, blocks, now, showNow = true, matched, focused }: {
  rooms: { id: string; label: string }[]; blocks: DayBlock[]; now: number; showNow?: boolean
  /** Ids of the selected box; every other block fades. */
  matched?: ReadonlySet<string>
  focused?: ReadonlySet<string>
}) {
  const { first, last } = dayWindow(blocks)
  const percent = (minutes: number) => Math.min(100, Math.max(0, (minutes - first * 60) / ((last - first) * 60) * 100))
  const current = minutesOfDay(now)
  const hours = Array.from({ length: last - first + 1 }, (_, index) => first + index)

  return <div className="timeline" style={{ '--timeline-hours': last - first } as CSSProperties}>
    <div className="timeline-hours" aria-hidden="true">{hours.map(hour => <span key={hour} style={{ left: `${percent(hour * 60)}%` }}>{hour}:00</span>)}</div>
    <ul>
      {rooms.map(room => {
        const mine = blocks.filter(block => block.roomId === room.id)
        const lanes = Math.max(1, ...mine.map(block => block.lane + 1))
        return <li key={room.id} data-match={matched ? mine.some(block => matched.has(block.id)) : undefined}>
          <strong>{room.label}</strong>
          <div className="timeline-track" style={{ '--timeline-lanes': lanes } as CSSProperties}>
            {mine.map(block => <span key={block.id} className="timeline-block" data-tone={block.tone} title={block.title}
              data-match={matched ? matched.has(block.id) : undefined} data-focus={focused?.has(block.id) || undefined}
              style={{ left: `${percent(block.start)}%`, width: `${percent(block.end) - percent(block.start)}%`, '--lane': block.lane } as CSSProperties}>
              <span className="timeline-sr">{block.title}</span><span aria-hidden="true">{block.label}</span>
            </span>)}
            {showNow && current >= first * 60 && current <= last * 60 && <i className="timeline-now" style={{ left: `${percent(current)}%` }} aria-hidden="true" />}
          </div>
        </li>
      })}
    </ul>
  </div>
}

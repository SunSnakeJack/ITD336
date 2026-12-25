import { useId, useState } from 'react'
import type { PublicKeyRequestHistoryItem } from '../key.types'
import { bangkokClock } from '../utils/key-catalog-time'

const day = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' })

/** Figma 149-2578 D: the whole heading row opens the three latest entries, without an inner scroll. */
export function KeyBorrowerHistory({ items, pending, failed }: {
  items: PublicKeyRequestHistoryItem[]; pending: boolean; failed: boolean
}) {
  const [open, setOpen] = useState(false)
  const bodyId = useId()
  const latest = [...items].sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt)).slice(0, 3)
  const empty = !pending && !failed && !latest.length
  return <article className="key-time-card key-time-history key-history" data-open={open || empty}>
    <h2>{empty ? 'รายการผู้เบิกกุญแจ' : <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(value => !value)}>
      รายการผู้เบิกกุญแจ
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.5 5 5 5-5" /></svg>
    </button>}</h2>
    <div className="key-time-history-body" id={bodyId}>
      {pending ? <p className="key-detail-empty">กำลังโหลดรายการ…</p>
        : failed ? <p className="key-detail-empty">ไม่สามารถโหลดรายการได้</p>
        : empty ? <p className="key-detail-empty">ยังไม่มีรายการเบิก</p>
        : <ul className="key-borrower-list" aria-label="รายการผู้เบิกกุญแจล่าสุด">{latest.map(item => <li key={item.id}>
          <strong>รายการเบิก · <time dateTime={item.startsAt}>{day.format(new Date(item.startsAt))}</time></strong>
          <span title={item.requesterName}>{item.requesterName}</span>
          <time dateTime={item.startsAt}>{bangkokClock(item.startsAt)}–{bangkokClock(item.endsAt)} น.</time>
        </li>)}</ul>}
    </div>
  </article>
}

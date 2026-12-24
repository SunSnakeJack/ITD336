import { useId, useState } from 'react'
import { RoomUsageHistory } from '../../schedules/components/RoomUsageHistory'
import type { PublicKeyRequestHistoryItem } from '../key.types'
import { bangkokClock } from '../utils/key-catalog-time'

const shortDate = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' })

/** Recent borrowers: folded to the latest entry on phones, always open on desktop. */
export function KeyBorrowerHistory({ items, pending, failed }: {
  items: PublicKeyRequestHistoryItem[]; pending: boolean; failed: boolean
}) {
  const [open, setOpen] = useState(false)
  const bodyId = useId()
  const latest = [...items].sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))[0]
  return <article className="key-time-card key-time-history key-history" data-open={open}>
    <header>
      <div>
        <h2>รายการผู้เบิกกุญแจ</h2>
        {latest && !open && <small>ล่าสุด: {shortDate.format(new Date(latest.startsAt))} {bangkokClock(latest.startsAt)}–{bangkokClock(latest.endsAt)} น.</small>}
      </div>
      <button type="button" aria-expanded={open} aria-controls={bodyId}
        aria-label={open ? 'ซ่อนรายการผู้เบิกกุญแจ' : 'แสดงรายการผู้เบิกกุญแจ'} onClick={() => setOpen(value => !value)}>
        <svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5 6 6.5l5-5" /></svg>
      </button>
    </header>
    <div className="key-time-history-body" id={bodyId}>
      {pending ? <p className="key-detail-empty">กำลังโหลดรายการ…</p>
        : failed ? <p className="key-detail-empty">ไม่สามารถโหลดรายการได้</p>
        : items.length ? <RoomUsageHistory items={items.map(item => ({ ...item, title: item.requesterName }))} label="รายการผู้เบิกกุญแจทั้งหมด" heading="รายการเบิก" compact />
        : <p className="key-detail-empty">— ยังไม่มีรายการ —</p>}
    </div>
  </article>
}

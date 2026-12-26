import { useId, useState } from 'react'
import defaultRoomImage from '../../../assets/default-room.jpg'
import './RoomSummaryCard.css'

/** Type, seats and entry conditions; equipment and description open on request below desktop width. */
export function RoomSummaryCard({ imageUrl, alt, heading, conditions, equipment, description }: {
  imageUrl?: string | null
  alt: string
  heading: string
  conditions: string
  equipment?: string[] | null
  description?: string | null
}) {
  const [open, setOpen] = useState(false)
  const detailsId = useId()
  return <article className="key-time-card key-time-room">
    <img src={imageUrl || defaultRoomImage} alt={alt} loading="lazy" />
    <div>
      <strong>{heading}</strong>
      <em>{conditions}</em>
      <button type="button" className="room-summary-toggle" aria-expanded={open} aria-controls={detailsId}
        onClick={() => setOpen(value => !value)}>{open ? 'ซ่อนรายละเอียด' : 'ดูรายละเอียด'}</button>
    </div>
    <div id={detailsId} className="room-summary-details" data-open={open}>
      <span>{equipment?.length ? `อุปกรณ์: ${equipment.join(' · ')}` : 'ยังไม่มีข้อมูลอุปกรณ์เพิ่มเติม'}</span>
      {description && <span>{description}</span>}
    </div>
  </article>
}

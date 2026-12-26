import { keyDuration } from '../utils/key-duration'

interface KeyRequestSummaryCardProps {
  roomCode: string
  capacity: number
  date: string
  startTime: string
  endTime: string
  needsApproval: boolean
  roomType: string
  equipment: string
  requester: string
  purpose: string
}

export function KeyRequestSummaryCard({ roomCode, capacity, date, startTime, endTime, needsApproval, roomType, equipment, requester, purpose }: KeyRequestSummaryCardProps) {
  const chosen = Boolean(startTime && endTime)
  return <aside className="flow-card flow-summary key-booking-summary" aria-labelledby="key-booking-summary-heading">
    <h2 id="key-booking-summary-heading">สรุปการเบิก</h2>
    <div className="flow-summary-head">
      <p><strong>ห้อง {roomCode}{capacity > 0 ? ` · ${capacity} ที่นั่ง` : ''}</strong></p>
      <p>{date}</p>
      <p className="flow-summary-time">{chosen ? `${startTime}–${endTime} น.` : 'ยังไม่ได้เลือกเวลา'}</p>
      <p className="flow-summary-note">{[chosen ? keyDuration(startTime, endTime) : '', needsApproval ? 'ต้องรออนุมัติ' : 'ไม่ต้องรออนุมัติ'].filter(Boolean).join(' · ')}</p>
    </div>
    <dl>
      {[['ประเภทห้อง', roomType], ['อุปกรณ์', equipment || 'ยังไม่มีข้อมูลอุปกรณ์เพิ่มเติม'], ['ผู้เบิก', requester],
        ['วัตถุประสงค์', purpose.trim() || 'ยังไม่ได้ระบุ'], ['รับกุญแจที่', 'สำนักงานคณะ']]
        .map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  </aside>
}

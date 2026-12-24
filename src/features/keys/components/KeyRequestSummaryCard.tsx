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

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
function duration(start: string, end: string) {
  const total = minutes(end) - minutes(start)
  return [total >= 60 ? `${Math.floor(total / 60)} ชั่วโมง` : '', total % 60 ? `${total % 60} นาที` : ''].filter(Boolean).join(' ')
}

export function KeyRequestSummaryCard({ roomCode, capacity, date, startTime, endTime, needsApproval, roomType, equipment, requester, purpose }: KeyRequestSummaryCardProps) {
  const chosen = Boolean(startTime && endTime)
  return <aside className="flow-card flow-summary key-booking-summary" aria-labelledby="key-booking-summary-heading">
    <h2 id="key-booking-summary-heading">สรุปการเบิก</h2>
    <p>ห้อง {roomCode}{capacity > 0 ? ` · ${capacity} ที่นั่ง` : ''}</p>
    <p>{date}</p>
    <p className="flow-summary-time">{chosen ? `${startTime}–${endTime} น.` : 'ยังไม่ได้เลือกเวลา'}</p>
    <p>{needsApproval ? 'ต้องรออนุมัติ' : 'ไม่ต้องรออนุมัติ'}</p>
    <dl>
      <dt>ประเภทห้อง</dt><dd>{roomType}</dd>
      <dt>อุปกรณ์</dt><dd>{equipment || 'ยังไม่มีข้อมูลอุปกรณ์เพิ่มเติม'}</dd>
      {chosen && <><dt>ระยะเวลา</dt><dd>{duration(startTime, endTime)}</dd></>}
      <dt>ผู้เบิก</dt><dd>{requester}</dd>
      <dt>วัตถุประสงค์</dt><dd>{purpose.trim() || 'ยังไม่ได้ระบุ'}</dd>
      <dt>รับกุญแจที่</dt><dd>สำนักงานคณะ</dd>
    </dl>
  </aside>
}

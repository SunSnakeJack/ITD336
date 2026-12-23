interface KeyRequestSummaryCardProps {
  roomCode: string
  date: string
  startTime: string
  endTime: string
  purpose: string
}

export function KeyRequestSummaryCard({ roomCode, date, startTime, endTime, purpose }: KeyRequestSummaryCardProps) {
  return <aside className="key-booking-summary" aria-labelledby="key-booking-summary-heading">
    <h2 id="key-booking-summary-heading">สรุปการเบิก</h2>
    <dl>
      <div><dt>ห้อง</dt><dd>{roomCode}</dd></div>
      <div><dt>วันที่</dt><dd>{date}</dd></div>
      <div><dt>เวลา</dt><dd>{startTime && endTime ? `${startTime}–${endTime} น.` : 'ยังไม่ได้เลือก'}</dd></div>
      <div><dt>วัตถุประสงค์</dt><dd>{purpose.trim() || 'ยังไม่ได้ระบุ'}</dd></div>
    </dl>
  </aside>
}

import type { ReactNode } from 'react'
import { StaffIcon } from '../components/StaffIcon'
import { StatusBadge } from '../components/StaffPage'
import { StaffMeetingDecisionButtons } from '../components/StaffMeetingDecisionButtons'
import { staffUsageStatus } from '../reporting/staff-usage.utils'
import type { StaffUsageRow } from '../reporting/staff-usage.types'
import type { StaffKeyRequest } from '../staff-key-request.service'
import type { approvalBoxes, OverdueRoom } from './model'
import type { ApprovalBox } from './StaffApprovalsPage'

const zone = 'Asia/Bangkok'
const day = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeZone: zone })
const clock = new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit', timeZone: zone })
const range = (start: string, end: string) => <>{day.format(new Date(start))}<small>{clock.format(new Date(start))}–{clock.format(new Date(end))} น.</small></>

const headings: Record<ApprovalBox, string[]> = {
  keys: ['คำขอ / วัตถุประสงค์', 'ห้อง', 'ผู้ขอ', 'ช่วงเวลา', 'สถานะ', 'ดำเนินการ'],
  meetings: ['รายการจอง / วัตถุประสงค์', 'ห้อง', 'ผู้จอง', 'ช่วงเวลา', 'สถานะ', 'ดำเนินการ'],
  holding: ['วัตถุประสงค์', 'ห้อง', 'ผู้ถือกุญแจ', 'ช่วงเวลาใช้', 'สถานะ'],
  overdue: ['ห้อง', 'รายการที่เกินกำหนด', 'ผู้ถือกุญแจ', 'ครบกำหนดคืน', 'ดำเนินการ'],
  returned: ['วัตถุประสงค์', 'ห้อง', 'ผู้ใช้', 'กำหนดคืน / คืนจริง', 'สถานะ'],
}

export function ApprovalTable({ box, data, now, actions, onReturn }: {
  box: ApprovalBox
  data: ReturnType<typeof approvalBoxes>
  now: number
  actions: (item: StaffKeyRequest) => ReactNode
  onReturn: (room: OverdueRoom) => void
}) {
  if (!data[box].length) return <p className="approval-empty">ไม่มีรายการในกลุ่มนี้</p>
  const record = (row: StaffUsageRow, last?: ReactNode) => <tr key={row.transactionId}>
    <td>{row.purpose}</td><td><strong>{row.roomCode}</strong></td><td>{row.userName}</td>
    <td>{box === 'returned' && row.returnedAt
      ? <>{clock.format(new Date(row.endsAt))} น.<small>คืน {clock.format(new Date(row.returnedAt))} น.</small></>
      : range(row.startsAt, row.endsAt)}</td>
    <td><StatusBadge status={staffUsageStatus(row, now)} /></td>{last !== undefined && <td>{last}</td>}
  </tr>

  return <div className="staff-table-wrap"><table className="staff-table">
    <thead><tr>{headings[box].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
    <tbody>
      {box === 'keys' && data.keys.map(item => <tr key={item.id}>
        <td><strong>{item.requestCode}</strong><small>{item.purpose}</small></td><td><strong>{item.roomCode}</strong></td>
        <td>{item.requesterName}<small>{item.requesterEmail}</small></td><td>{range(item.startsAt, item.endsAt)}</td>
        <td><StatusBadge status={item.status} /></td><td>{actions(item)}</td></tr>)}
      {box === 'meetings' && data.meetings.map(row => record(row, <StaffMeetingDecisionButtons row={row} />))}
      {box === 'holding' && data.holding.map(row => record(row))}
      {box === 'returned' && data.returned.map(row => record(row))}
      {box === 'overdue' && data.overdue.map(room => <tr key={room.roomId}>
        <td><strong>{room.roomCode}</strong></td><td>{room.count} รายการ</td><td>{room.users.join(', ')}</td>
        <td>{day.format(new Date(room.oldestEndsAt))}<small>{clock.format(new Date(room.oldestEndsAt))} น.</small></td>
        <td><button type="button" className="approval-return" onClick={() => onReturn(room)}><StaffIcon name="key" /> รับคืนกุญแจ</button></td></tr>)}
    </tbody>
  </table></div>
}

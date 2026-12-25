import { useState } from 'react'
import { ApprovalTable } from '../approvals/ApprovalTable'
import type { approvalBoxes } from '../approvals/model'
import type { ApprovalBox } from '../approvals/StaffApprovalsPage'
import { useApprovalActions } from '../approvals/useApprovalActions'
import '../approvals/approvals.css'

const PAGE = 5

export function DashboardList({ box, title, data, now, selectedRow, onSelectRow, onClear }: {
  box: ApprovalBox; title: string; data: ReturnType<typeof approvalBoxes>; now: number
  selectedRow?: string; onSelectRow: (key: string) => void; onClear: () => void
}) {
  const [count, setCount] = useState(PAGE)
  const approval = useApprovalActions()
  const total = data[box].length
  return <section className="approval-panel today-list" aria-labelledby="today-list-title">
    <header>
      <h2 id="today-list-title">{title} ({total}{box === 'overdue' ? ' ห้อง' : ''})</h2>
      <button type="button" className="today-clear" onClick={onClear}>ล้างการเลือก</button>
    </header>
    {approval.message && <p role="status" className="usage-return-message">{approval.message}</p>}
    <ApprovalTable box={box} data={{ ...data, [box]: data[box].slice(0, count) }} now={now}
      actions={approval.actions} onReturn={approval.onReturn} selectedRow={selectedRow} onSelectRow={onSelectRow} />
    {total > count && <button type="button" className="today-more" onClick={() => setCount(value => value + PAGE)}>ดูเพิ่ม</button>}
    {approval.dialogs}
  </section>
}

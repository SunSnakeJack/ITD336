import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { StaffPage, StaffQueryState } from '../components/StaffPage'
import { staffUsageQuery } from '../reporting/staff-usage.queries'
import { getStaffKeyRequests, staffKeyRequestQueryKey } from '../staff-key-request.service'
import { ApprovalTable } from './ApprovalTable'
import { approvalBoxes } from './model'
import { useApprovalActions } from './useApprovalActions'
import './approvals.css'

const boxes = [
  ['keys', 'คำขอกุญแจรออนุมัติ'], ['meetings', 'จองห้องประชุมรออนุมัติ'], ['holding', 'กำลังถือกุญแจ'],
  ['overdue', 'เลยเวลาคืน'], ['returned', 'คืนแล้ววันนี้'],
] as const
export type ApprovalBox = typeof boxes[number][0]

export function StaffApprovalsPage() {
  const usage = useQuery(staffUsageQuery())
  const requests = useQuery({ queryKey: staffKeyRequestQueryKey, queryFn: getStaffKeyRequests, refetchInterval: 15_000 })
  const [params] = useSearchParams()
  const [selected, setSelected] = useState<ApprovalBox>(() => boxes.find(([key]) => key === params.get('box'))?.[0] ?? 'keys')
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [])
  const approval = useApprovalActions()
  const data = approvalBoxes(usage.data ?? [], requests.data ?? [], now)
  const title = boxes.find(([key]) => key === selected)![1]

  return <StaffPage eyebrow="Approvals" title="อนุมัติและรับคืน" description="คำขอที่รอตัดสินและกุญแจของวันนี้" hideHeader>
    <StaffQueryState loading={usage.isPending || requests.isPending} error={usage.error || requests.error} empty={false}>
      <div className="approval-boxes" role="group" aria-label="ตัวกรองรายการ">
        {boxes.map(([key, label]) => <button key={key} type="button" data-box={key} aria-pressed={selected === key} onClick={() => setSelected(key)}>
          <strong>{data[key].length}</strong><span>{label}</span></button>)}
      </div>
      {approval.message && <p role="status" className="usage-return-message">{approval.message}</p>}
      <section className="approval-panel" aria-labelledby="approval-title">
        <h2 id="approval-title">{title} ({data[selected].length})</h2>
        <ApprovalTable box={selected} data={data} now={now}
          actions={approval.actions} onReturn={approval.onReturn} />
      </section>
    </StaffQueryState>
    {approval.dialogs}
  </StaffPage>
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { StaffRoomDecisionDialog } from '../components/StaffKeyRequestDecisionDialog'
import { StaffPage, StaffQueryState } from '../components/StaffPage'
import { DecisionButtons } from '../pages/StaffKeyRequestsPage'
import { staffUsageQuery, staffUsageQueryKey } from '../reporting/staff-usage.queries'
import { useOverdueRoomReturn } from '../reporting/useOverdueRoomReturn'
import { decideStaffKeyRequest, getStaffKeyRequests, staffKeyRequestQueryKey, type StaffKeyRequest } from '../staff-key-request.service'
import { ApprovalTable } from './ApprovalTable'
import { approvalBoxes } from './model'
import './approvals.css'

const boxes = [
  ['keys', 'คำขอกุญแจรออนุมัติ'], ['meetings', 'จองห้องประชุมรออนุมัติ'], ['holding', 'กำลังถือกุญแจ'],
  ['overdue', 'เลยเวลาคืน'], ['returned', 'คืนแล้ววันนี้'],
] as const
export type ApprovalBox = typeof boxes[number][0]

export function StaffApprovalsPage() {
  const client = useQueryClient()
  const usage = useQuery(staffUsageQuery())
  const requests = useQuery({ queryKey: staffKeyRequestQueryKey, queryFn: getStaffKeyRequests, refetchInterval: 15_000 })
  const [params] = useSearchParams()
  const [selected, setSelected] = useState<ApprovalBox>(() => boxes.find(([key]) => key === params.get('box'))?.[0] ?? 'keys')
  const [action, setAction] = useState<{ item: StaffKeyRequest; decision: 'APPROVED' | 'REJECTED' } | null>(null)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [])
  const decide = useMutation({
    mutationFn: decideStaffKeyRequest,
    onSuccess: async () => {
      await Promise.all([staffKeyRequestQueryKey, staffUsageQueryKey].map(queryKey => client.invalidateQueries({ queryKey })))
      setAction(null)
    },
  })
  const overdueReturn = useOverdueRoomReturn()
  const data = approvalBoxes(usage.data ?? [], requests.data ?? [], now)
  const title = boxes.find(([key]) => key === selected)![1]

  return <StaffPage eyebrow="Approvals" title="อนุมัติและรับคืน" description="คำขอที่รอตัดสินและกุญแจของวันนี้" hideHeader>
    <StaffQueryState loading={usage.isPending || requests.isPending} error={usage.error || requests.error} empty={false}>
      <div className="approval-boxes" role="group" aria-label="ตัวกรองรายการ">
        {boxes.map(([key, label]) => <button key={key} type="button" data-box={key} aria-pressed={selected === key} onClick={() => setSelected(key)}>
          <strong>{data[key].length}</strong><span>{label}</span></button>)}
      </div>
      {overdueReturn.message && <p role="status" className="usage-return-message">{overdueReturn.message}</p>}
      <section className="approval-panel" aria-labelledby="approval-title">
        <h2 id="approval-title">{title} ({data[selected].length})</h2>
        <ApprovalTable box={selected} data={data} now={now}
          actions={item => <DecisionButtons item={item} onSelect={decision => { decide.reset(); setAction({ item, decision }) }} />}
          onReturn={overdueReturn.open} />
      </section>
    </StaffQueryState>
    {action && <StaffRoomDecisionDialog requestCode={action.item.requestCode} roomCode={action.item.roomCode} decision={action.decision}
      pending={decide.isPending} error={decide.error?.message} onClose={() => setAction(null)}
      onConfirm={reason => decide.mutate({ id: action.item.id, decision: action.decision, reason })} />}
    {overdueReturn.dialog}
  </StaffPage>
}

import { AccountRequestAction, AccountRequestTime } from '../../bookings/components/AccountRequestCard'
import { EditableRequestCard } from '../../bookings/components/EditableRequestCard'
import { accountKeyRequestStatus } from '../../bookings/account-request-status'
import { useRequestFocus } from '../../../shared/components/useRequestFocus'
import { useQuery } from '@tanstack/react-query'
import { useKeyActions } from '../components/useKeyActions'
import { Link } from 'react-router-dom'
import { LoadingSpinner } from '../../../shared/components/LoadingSpinner'
import { myKeyRequestsQuery } from '../key.queries'
import { PublicPageHeading } from '../../../shared/components/PublicPageHeading'

export function AccountKeyRequestHistoryPage({ embedded = false, loanCount = 0, loansPending = false }: { embedded?: boolean; loanCount?: number; loansPending?: boolean } = {}) {
  const query = useQuery({ ...myKeyRequestsQuery(), refetchInterval: 15_000 })
  const requestFocus = useRequestFocus(query.isSuccess)
  const actions = useKeyActions()
  if (query.isPending) return <LoadingSpinner label="กำลังโหลดประวัติ…"/>
  return <section className={embedded ? "key-history-page embedded-key-history" : "key-account-page key-history-page"}>
    {!embedded && <PublicPageHeading title="ประวัติ" hideOnPhone />}
    <div className="account-request-card-list">{query.data?.map(item => {
      const now = Date.now()
      const canCancel = Boolean(item.canCancel) && Date.parse(item.endsAt) > now && ['PENDING_APPROVAL', 'PENDING_STARTED', 'APPROVED'].includes(item.status)
      const canReturn = Boolean(item.canReturn) && ['APPROVED', 'IN_USE'].includes(item.status)
      const editable = ['PENDING_APPROVAL', 'PENDING_STARTED', 'APPROVED'].includes(item.status)
        && Date.parse(item.startsAt) > now
      const rejected = item.status === 'REJECTED'
      return <EditableRequestCard key={item.id} id={item.id} type="key_request" start={item.startsAt} end={item.endsAt} editable={editable} purposeEditable={item.purposeType === 'OTHER'} articleProps={requestFocus(item.id)}
        kind="key" title={`ห้อง ${item.roomCode}`}
        status={accountKeyRequestStatus(item.status, item.endsAt, now, canReturn)}
        time={<AccountRequestTime start={item.startsAt} end={item.endsAt}/>}
        purposeLabel={rejected ? 'เหตุผลที่ไม่อนุมัติ' : undefined}
        purpose={rejected ? item.decisionReason || 'ไม่ระบุเหตุผล' : item.purpose}
        actions={canCancel && <AccountRequestAction variant="cancel" disabled={actions.pending}
          onClick={() => actions.open({ type: 'cancel', id: item.id, roomCode: item.roomCode, startsAt: item.startsAt, endsAt: item.endsAt })}>ยกเลิกคำขอ</AccountRequestAction>}
        primaryAction={canReturn && <AccountRequestAction variant="return" disabled={actions.pending}
          onClick={() => actions.open({ type: 'return', id: item.id, roomCode: item.roomCode, startsAt: item.startsAt, endsAt: item.endsAt })}>คืนกุญแจ</AccountRequestAction>}/>
    })}</div>
    {query.error && <p className="panel-error">{query.error.message}</p>}
    {!query.error && !loansPending && !query.data?.length && !loanCount && <div className="account-requests-empty">
      <p>ยังไม่มีรายการเบิกกุญแจ</p><Link to="/keys">เลือกห้องที่ต้องการ</Link>
    </div>}
    {actions.dialogs}
  </section>
}

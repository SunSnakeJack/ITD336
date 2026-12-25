import { AccountRequestAction, AccountRequestCard, AccountRequestTime } from '../components/AccountRequestCard'
import { EditableRequestCard } from '../components/EditableRequestCard'
import { AccountKeyRequestHistoryPage } from '../../keys/pages/AccountKeyRequestHistoryPage'
import { Link, useSearchParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useRequestFocus } from '../../../shared/components/useRequestFocus'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { LoadingSpinner } from '../../../shared/components/LoadingSpinner'
import { reportKeyStatus } from '../../keys/key.service'
import { keyLoanKeys, myKeyLoanDetailsQuery } from '../../keys/key.queries'
import type { KeyLoanDetail, KeyLoanStatus } from '../../keys/key.types'
import { RebookDialog } from '../components/RebookDialog'
import type { MyBooking } from '../booking.types'
import { bookingKeys, myBookingsQuery, rejectionReasonsQuery } from '../booking.queries'
import { cancelBooking } from '../booking.service'
import { canCancelBooking } from '../booking-status.utils'
import { accountBookingApprovalStatus, accountBookingStatus, accountKeyLoanStatus } from '../account-request-status'
import { PublicPageHeading } from '../../../shared/components/PublicPageHeading'
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog'
import { formatDialogRange } from '../../../shared/utils/dialog-range'

const dateTime=new Intl.DateTimeFormat('th-TH',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'})
const dateOnly=new Intl.DateTimeFormat('th-TH',{dateStyle:'medium',timeZone:'Asia/Bangkok'})
const bangkokDateKey=(value:Date)=>{const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(value);const get=(type:Intl.DateTimeFormatPartTypes)=>parts.find((part)=>part.type===type)?.value??'';return `${get('year')}-${get('month')}-${get('day')}`}

function KeyActions({loan,pending,onStatus,onIssue}:{loan:KeyLoanDetail;pending:boolean;onStatus:(action:'CHECKED_OUT'|'RETURNED')=>void;onIssue:(action:'LOST'|'DAMAGED')=>void}){const future=Boolean(loan.availableFrom)&&bangkokDateKey(new Date(loan.availableFrom as string))>bangkokDateKey(new Date());if(loan.status==='APPROVED')return <div className="account-request-card-actions"><AccountRequestAction variant="neutral" disabled={pending||future} title={future?'ยังไม่ถึงวันที่จอง':undefined} onClick={()=>onStatus('CHECKED_OUT')}>เบิกกุญแจแล้ว</AccountRequestAction>{future&&<small className="key-availability-note">สามารถเบิกได้วันที่ {dateOnly.format(new Date(loan.availableFrom as string))}</small>}</div>;if((['CHECKED_OUT','LATE'] as KeyLoanStatus[]).includes(loan.status))return <div className="account-request-card-actions"><AccountRequestAction variant="return" disabled={pending} onClick={()=>onStatus('RETURNED')}>คืนกุญแจแล้ว</AccountRequestAction><button className="danger-action" disabled={pending} onClick={()=>onIssue('DAMAGED')}>รายงานชำรุด</button><button className="danger-action" disabled={pending} onClick={()=>onIssue('LOST')}>รายงานสูญหาย</button></div>;return null}

export function AccountRequestsPage(){
 const [params, setParams] = useSearchParams()
 const tab = params.get('tab') === 'keys' ? 'keys' : 'bookings'
 const setTab = (next: 'bookings' | 'keys') => setParams(next === 'keys' ? { tab: 'keys' } : {})
 const client = useQueryClient()
 const bookings = useQuery(myBookingsQuery())
 const keys = useQuery(myKeyLoanDetailsQuery())
 const keyHistory = keys.isSuccess ? keys.data.filter(loan => loan.usageScope !== 'MEETING') : []
 const meetingLoans = keys.data?.filter(loan => loan.usageScope === 'MEETING') ?? []
 const linkedBooking = meetingLoans.find(loan => loan.id === params.get('item'))?.bookingId
 useEffect(() => {
   if (!linkedBooking || !bookings.data?.some(booking => booking.id === linkedBooking)) return
   const next = new URLSearchParams(params)
   next.delete('tab')
   next.set('item', linkedBooking)
   setParams(next, { replace: true, preventScrollReset: true })
 }, [bookings.data, linkedBooking, params, setParams])
 const reasons = useQuery(rejectionReasonsQuery(bookings.data?.filter(booking => booking.status === 'REJECTED').map(booking => booking.id) ?? []))
 const [rebooking, setRebooking] = useState<MyBooking | null>(null)
 const requestFocus = useRequestFocus(tab === 'bookings' ? bookings.isSuccess : keys.isSuccess)
 const [cancelling,setCancelling]=useState<{id:string;room:string;start:string;end:string}|null>(null)
 const [issue,setIssue]=useState<{id:string;action:'LOST'|'DAMAGED';description:string}|null>(null)
 const refresh=()=>Promise.all([client.invalidateQueries({queryKey:bookingKeys.mine}),client.invalidateQueries({queryKey:keyLoanKeys.mine})]);
 const cancel=useMutation({mutationFn:(id:string)=>cancelBooking(id,'ผู้ใช้ยกเลิกการจอง'),onSuccess:()=>{setCancelling(null);return refresh()}});
 const status=useMutation({mutationFn:({id,action,description}:{id:string;action:'CHECKED_OUT'|'RETURNED'|'LOST'|'DAMAGED';description?:string})=>reportKeyStatus(id,action,description),onSuccess:()=>{setIssue(null);return refresh()}});
 const keyActions = (loan: KeyLoanDetail) => <KeyActions loan={loan} pending={status.isPending}
   onStatus={action => status.mutate({ id: loan.id, action })}
   onIssue={action => { status.reset(); setIssue({ id: loan.id, action, description: '' }) }} />
 return <section className="content-page account-requests"><PublicPageHeading title="ประวัติ" hideOnPhone />
 <div className="inner-tabs" role="tablist"><button className={tab==='bookings'?'active':''} role="tab" aria-selected={tab==='bookings'} onClick={()=>setTab('bookings')}>การจองห้อง</button><button className={tab==='keys'?'active':''} role="tab" aria-selected={tab==='keys'} onClick={()=>setTab('keys')}>การเบิกกุญแจ</button></div>
 {tab === 'bookings' && (bookings.isPending ? <LoadingSpinner label="กำลังโหลดการจอง…"/> : bookings.error
   ? <p className="panel-error">{bookings.error.message}</p> : <div className="account-request-card-list">
     {bookings.data?.length ? bookings.data.map(booking => {
       const now = Date.now()
       const basis = booking.approvalDeadlineBasis ?? 'END'
       const expired = booking.status === 'PENDING' && now >= Date.parse(basis === 'START' ? booking.startsAt : booking.endsAt)
       const editable = ['APPROVED', 'PENDING'].includes(booking.status) && Date.parse(booking.startsAt) > now
       if (booking.status === 'REJECTED' || booking.status === 'SUPERSEDED') {
         const reason = booking.status === 'REJECTED' ? reasons.data?.[booking.id] : undefined
         return <AccountRequestCard key={booking.id} articleProps={requestFocus(booking.id)}
           title={booking.roomName === '—' ? booking.roomCode : booking.roomName}
           status={accountBookingStatus(booking.status, booking.endsAt, now)}
           time={<AccountRequestTime start={booking.startsAt} end={booking.endsAt}/>}
           purposeLabel={booking.status === 'SUPERSEDED' ? '' : reason ? 'เหตุผลที่ไม่อนุมัติ' : undefined}
           purpose={booking.status === 'SUPERSEDED' ? 'มีการจองที่มีสิทธิ์สูงกว่าใช้ช่วงเวลานี้แทน' : reason ?? booking.purpose}
           actions={booking.roomId && <AccountRequestAction variant="edit" icon="calendar" onClick={() => setRebooking(booking)}>เลือกเวลาใหม่</AccountRequestAction>}/>
       }
       return <EditableRequestCard key={booking.id} id={booking.id} type="booking" start={booking.startsAt} end={booking.endsAt} editable={editable} articleProps={requestFocus(booking.id)}
         title={booking.roomName === '—' ? booking.roomCode : booking.roomName}
         status={booking.status === 'PENDING'
           ? accountBookingApprovalStatus(booking.startsAt, booking.endsAt, basis, now)
           : accountBookingStatus(booking.status, booking.endsAt, now)}

         time={<AccountRequestTime start={booking.startsAt} end={booking.endsAt}/>}
         purpose={booking.purpose}
         actions={!expired && canCancelBooking(booking.status, booking.endsAt, now) && <AccountRequestAction variant="cancel"
           disabled={cancel.isPending} onClick={() => {
             cancel.reset()
             setCancelling({ id: booking.id, room: booking.roomName === '—' ? booking.roomCode : booking.roomName, start: booking.startsAt, end: booking.endsAt })
           }}>ยกเลิกการจอง</AccountRequestAction>}/>
     }) : <div className="account-requests-empty"><p>ยังไม่มีรายการจอง</p><Link to="/meeting-rooms">เลือกห้องที่ต้องการ</Link></div>}
   </div>)}
 {tab === 'keys' && <AccountKeyRequestHistoryPage embedded loanCount={keyHistory.length} loansPending={!keys.isSuccess} />}
 {tab === 'keys' && (keys.isPending ? <LoadingSpinner label="กำลังโหลดข้อมูลกุญแจ…"/> : keys.error
   ? <p className="panel-error">{keys.error.message}</p> : <div className="account-request-card-list">
     {keyHistory.map(loan => <AccountRequestCard key={loan.id} articleProps={requestFocus(loan.id)}
       kind="key" title={`ห้อง ${loan.roomCode}`} status={accountKeyLoanStatus(loan)}
       time={loan.expectedReturnAt ? `กำหนดคืน ${dateTime.format(new Date(loan.expectedReturnAt))}` : '—'}
       purposeLabel="ที่มาของสิทธิ์"
       purpose={loan.usageSource === 'BOOKING' ? 'สิทธิ์จากการจองห้อง' : loan.usageSource === 'CLASS_SCHEDULE' ? 'สิทธิ์จากตารางเรียน' : 'เบิกกุญแจโดยตรง'}
       actions={keyActions(loan)}/>)}
   </div>)}
 {(!cancelling&&!issue)&&(cancel.error||status.error)&&<p className="panel-error">{(cancel.error||status.error)?.message}</p>}
 {rebooking && <RebookDialog booking={rebooking} onClose={() => setRebooking(null)}
   onBooked={id => { setRebooking(null); setParams({ item: id }, { replace: true }) }}/>}
 {cancelling && <ConfirmDialog className="confirm-dialog-simple" title="ยกเลิกการจองนี้?" danger
   message={`${cancelling.room} · ${formatDialogRange(cancelling.start, cancelling.end)} เมื่อยกเลิกแล้วต้องจองใหม่`}
   cancelLabel="ไม่ยกเลิก" confirmLabel="ยืนยันยกเลิก" pending={cancel.isPending} error={cancel.error?.message}
   onClose={() => setCancelling(null)} onConfirm={() => cancel.mutate(cancelling.id)}/>}
 {issue && <ConfirmDialog className="confirm-dialog-simple" title={issue.action === 'LOST' ? 'รายงานกุญแจสูญหาย' : 'รายงานกุญแจชำรุด'}
   message={issue.action === 'LOST' ? 'ระบุรายละเอียดการสูญหาย' : 'ระบุรายละเอียดความชำรุด'} confirmLabel="ส่งรายงาน"
   confirmDisabled={!issue.description.trim()} pending={status.isPending} error={status.error?.message}
   onClose={() => setIssue(null)} onConfirm={() => status.mutate({ id: issue.id, action: issue.action, description: issue.description })}>
   <textarea rows={3} aria-label="รายละเอียด" value={issue.description} onChange={event => setIssue({ ...issue, description: event.target.value })}/>
 </ConfirmDialog>}
 </section>
}

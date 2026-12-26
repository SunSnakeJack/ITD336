import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import './KeyTimePage.css'
import '../../../shared/components/FlowActions.css'

/** Shown instead of the time grid while a room that needs sign-in has no signed-in viewer. */
export function KeySignInGate({ needsApproval, backTo, signIn, roomInfo }: {
  needsApproval: boolean
  backTo: string
  signIn: ReactNode
  roomInfo?: ReactNode
}) {
  const [showInfo, setShowInfo] = useState(false)
  return <>
    <article className="key-gate-card">
      <h2>ห้องนี้ต้องเข้าสู่ระบบ</h2>
      <p>เข้าสู่ระบบด้วยบัญชีมหาวิทยาลัยก่อนเลือกเวลา{needsApproval ? ' และคำขอต้องรออนุมัติ' : ''}</p>
      {roomInfo && <button type="button" className="key-gate-info" aria-expanded={showInfo} onClick={() => setShowInfo(open => !open)}>ดูข้อมูลห้อง</button>}
      <div className="key-pair-actions">
        <Link to={backTo}>ย้อนกลับ</Link>
        {signIn}
      </div>
    </article>
    {showInfo && roomInfo}
  </>
}

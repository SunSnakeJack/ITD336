import { useState } from 'react'
import { SelectField } from '../../../shared/components/SelectField'
import { isWeakPassword, parseTestAccountRequest } from '../../../../supabase/functions/admin-test-account/core'
import { testAccountMessages, type TestAccountInput } from '../staff-test-account.service'
import type { StaffRoleOption } from '../types/staff-user.types'
import { randomPassword } from '../utils/random-password'

export function StaffTestAccountForm({ roles, pending, error, onClose, onCreate }: {
  roles: StaffRoleOption[]; pending: boolean; error?: string
  onClose: () => void; onCreate: (input: TestAccountInput) => void
}) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('STUDENT')
  const [days, setDays] = useState('7')
  const [password, setPassword] = useState(randomPassword)
  const [visible, setVisible] = useState(false)
  const [validation, setValidation] = useState('')
  const weak = isWeakPassword(password)
  const submit = () => {
    const parsed = parseTestAccountRequest({ email, fullName: email.split('@')[0], password, roleCodes: [role], days: weak ? 1 : Number(days) })
    if ('error' in parsed) { setValidation(testAccountMessages[parsed.error]); return }
    setValidation('')
    const { email: address, fullName, roleCodes, days: lifetime } = parsed.value
    onCreate({ email: address, fullName, password, roleCodes, days: lifetime })
  }

  return <form noValidate onSubmit={event => { event.preventDefault(); submit() }}>
    <div className="staff-add-user-fields staff-test-fields">
      <label className="wide">ชื่อบัญชี (บังคับขึ้นต้น uitest.)
        <input type="email" autoFocus autoComplete="off" value={email} placeholder="uitest.student01@northbkk.ac.th" onChange={event => setEmail(event.target.value)} /></label>
      <div className="wide"><SelectField label="บทบาท (ไม่มี Admin)" value={role} placeholder="เลือกบทบาท" onChange={setRole}
        options={roles.filter(({ code }) => code !== 'ADMIN' && code !== 'PRIORITY_USER').map(({ code, name }) => ({ value: code, label: name }))} /></div>
      <div className="wide"><SelectField label="หมดอายุอัตโนมัติ" value={weak ? '1' : days} placeholder="เลือกอายุบัญชี" disabled={weak} onChange={setDays}
        options={['1', '3', '7'].map(value => ({ value, label: `${value} วัน` }))} /></div>
      <label className="wide" htmlFor="staff-test-password">รหัสผ่าน (สุ่มให้ หรือพิมพ์เอง อย่างน้อย 6 ตัว)</label>
      <div className="wide staff-test-password">
        <input id="staff-test-password" type={visible ? 'text' : 'password'} autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} />
        <button type="button" onClick={() => setPassword(randomPassword())}>สุ่มใหม่</button>
        <button type="button" onClick={() => setVisible(current => !current)}>{visible ? 'ซ่อน' : 'แสดง'}</button>
      </div>
    </div>
    {weak && <p className="staff-test-weak">รหัสสั้นกว่า 12 ตัว: ใช้ได้เฉพาะ Student หรือ Teacher และหมดอายุใน 1 วัน</p>}
    <p className="staff-test-note">บันทึกผู้สร้างใน audit log โดยไม่เก็บรหัสผ่าน บัญชีนี้ใช้ฐานข้อมูลจริง รายการที่สร้างจะอยู่ในรายงาน</p>
    {(validation || error) && <p className="staff-role-error" role="alert">{validation || error}</p>}
    <footer><button type="button" disabled={pending} onClick={onClose}>ยกเลิก</button>
      <button className="staff-button" type="submit" disabled={pending}>{pending ? 'กำลังสร้างบัญชี…' : 'สร้างบัญชีทดลอง'}</button></footer>
  </form>
}

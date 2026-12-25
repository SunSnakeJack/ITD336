import { useState } from 'react'
import { SelectField } from '../../../shared/components/SelectField'
import { isWeakPassword, parseTestAccountRequest } from '../../../../supabase/functions/admin-test-account/core'
import { testAccountMessages, type TestAccountInput } from '../staff-test-account.service'
import type { StaffRoleOption } from '../types/staff-user.types'
import { randomPassword } from '../utils/random-password'

const DOMAIN = '@northbkk.ac.th'
/** The field holds the part before @; a pasted full address of the same domain is trimmed to it. */
const localPart = (value: string) => value.trim().toLowerCase().endsWith(DOMAIN) ? value.trim().slice(0, -DOMAIN.length) : value

export function StaffTestAccountForm({ roles, pending, error, onClose, onCreate }: {
  roles: StaffRoleOption[]; pending: boolean; error?: string
  onClose: () => void; onCreate: (input: TestAccountInput) => void
}) {
  const [name, setName] = useState('')
  const [role, setRole] = useState('STUDENT')
  const [days, setDays] = useState('7')
  const [password, setPassword] = useState(randomPassword)
  const [visible, setVisible] = useState(false)
  const [validation, setValidation] = useState('')
  const weak = isWeakPassword(password)
  const submit = () => {
    // Anything else containing @ is sent as typed, so the shared check rejects it.
    const email = name.includes('@') ? name : name && `${name.trim()}${DOMAIN}`
    const parsed = parseTestAccountRequest({ email, fullName: email.split('@')[0], password, roleCodes: [role], days: weak ? 1 : Number(days) })
    if ('error' in parsed) { setValidation(testAccountMessages[parsed.error]); return }
    setValidation('')
    const { email: address, fullName, roleCodes, days: lifetime } = parsed.value
    onCreate({ email: address, fullName, password, roleCodes, days: lifetime })
  }

  return <form noValidate onSubmit={event => { event.preventDefault(); submit() }}>
    <p className="staff-test-live">บัญชีนี้ใช้ฐานข้อมูลจริง รายการที่สร้างจะนับรวมในรายงานสถิติ</p>
    <div className="staff-add-user-fields staff-test-fields">
      <label className="wide" htmlFor="staff-test-name">ชื่อบัญชี (บังคับขึ้นต้น uitest.)</label>
      <div className="wide staff-test-email">
        <input id="staff-test-name" type="text" inputMode="email" autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false} aria-describedby="staff-test-domain"
          value={name} placeholder="uitest.student01" onChange={event => setName(localPart(event.target.value))} />
        <span id="staff-test-domain">{DOMAIN}</span>
      </div>
      <div className="wide"><SelectField label="บทบาท (ไม่มี Admin)" value={role} placeholder="เลือกบทบาท" onChange={setRole}
        options={roles.filter(({ code }) => code !== 'ADMIN' && code !== 'PRIORITY_USER').map(({ code, name }) => ({ value: code, label: name }))} />
        {weak && <small className="staff-test-hint warn">รหัสสั้น: เลือกได้เฉพาะ Student หรือ Teacher</small>}</div>
      <div className="wide"><SelectField label="หมดอายุอัตโนมัติ" value={weak ? '1' : days} placeholder="เลือกอายุบัญชี" disabled={weak} onChange={setDays}
        options={['1', '3', '7'].map(value => ({ value, label: `${value} วัน` }))} />
        {weak && <small className="staff-test-hint warn">ล็อกที่ 1 วันเพราะรหัสสั้นกว่า 12 ตัว</small>}</div>
      <label className="wide" htmlFor="staff-test-password">รหัสผ่าน (สุ่มให้ หรือพิมพ์เอง อย่างน้อย 6 ตัว)</label>
      <div className="wide staff-test-password">
        <input id="staff-test-password" type={visible ? 'text' : 'password'} autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} />
        <button type="button" onClick={() => setPassword(randomPassword())}>สุ่มใหม่</button>
        <button type="button" onClick={() => setVisible(current => !current)}>{visible ? 'ซ่อน' : 'แสดง'}</button>
      </div>
      <small className={`wide staff-test-hint${weak ? ' warn' : ''}`}>{weak ? 'รหัสสั้นกว่า 12 ตัว: บัญชีหมดอายุใน 1 วัน' : 'สั้นกว่า 12 ตัว จะจำกัดบทบาทและอายุบัญชี'}</small>
    </div>
    <p className="staff-test-note">บันทึกผู้สร้างใน audit log ไม่เก็บรหัสผ่าน</p>
    {(validation || error) && <p className="staff-role-error" role="alert">{validation || error}</p>}
    <footer><button type="button" disabled={pending} onClick={onClose}>ยกเลิก</button>
      <button className="staff-button" type="submit" disabled={pending}>{pending ? 'กำลังสร้างบัญชี…' : 'สร้างบัญชีทดลอง'}</button></footer>
  </form>
}

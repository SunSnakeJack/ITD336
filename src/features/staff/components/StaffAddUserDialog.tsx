import { useState } from 'react'
import type { StaffRoleOption } from '../types/staff-user.types'
import { StaffRoleChips } from './StaffRoleChips'
import { StaffTestAccountPanel } from './StaffTestAccountPanel'

interface Props {
  roles: StaffRoleOption[]; pending: boolean; error?: string; onClose: () => void
  onSave: (input: { fullName: string; email: string; roleCodes: string[] }) => void
}

export function StaffAddUserDialog({ roles, pending, error, onClose, onSave }: Props) {
  const [tab, setTab] = useState<'faculty' | 'test'>('faculty')
  const [creating, setCreating] = useState(false)
  const busy = pending || creating
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [validation, setValidation] = useState('')
  const toggle = (code: string) => setSelected((current) => {
    const next = new Set(current)
    if (next.has(code)) next.delete(code); else next.add(code)
    return next
  })
  const submit = () => {
    const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ')
    if (!fullName || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setValidation('กรุณากรอกชื่อและอีเมลให้ถูกต้อง'); return
    }
    onSave({ fullName: fullName.trim(), email: email.trim(), roleCodes: [...selected] })
  }
  return <div className="staff-role-dialog-backdrop" role="presentation">
    <section className="staff-role-dialog staff-add-user-dialog" role="dialog" aria-modal="true" aria-labelledby="staff-add-user-title">
      <header><div><h2 id="staff-add-user-title">เพิ่มผู้ใช้</h2>{tab === 'faculty' && <p>กำหนดบทบาทล่วงหน้าสำหรับการเข้าสู่ระบบครั้งแรก</p>}</div><button type="button" aria-label="ปิด" disabled={busy} onClick={onClose}>×</button></header>
      <div className="staff-add-user-tabs" role="tablist">
        {([['faculty', 'อีเมลคณะ (Google)'], ['test', 'บัญชีทดลอง']] as const).map(([key, label]) =>
          <button key={key} type="button" role="tab" aria-selected={tab === key} disabled={busy} onClick={() => setTab(key)}>{label}</button>)}
      </div>
      {tab === 'test' ? <StaffTestAccountPanel roles={roles} onClose={onClose} onPendingChange={setCreating} /> : <>
      <div className="staff-add-user-fields"><label>ชื่อ<input autoFocus value={firstName} onChange={(event) => setFirstName(event.target.value)} /></label><label>นามสกุล<input value={lastName} onChange={(event) => setLastName(event.target.value)} /></label><label className="wide">อีเมล<input type="email" value={email} placeholder="example@northbkk.ac.th" onChange={(event) => setEmail(event.target.value)} /></label></div>
      <p className="staff-dialog-section-label">บทบาท (เลือกได้หลายบทบาท)</p>
      <StaffRoleChips roles={roles} selected={selected} disabled={pending} onToggle={toggle}/>
      {(validation || error) && <p className="staff-role-error" role="alert">{validation || error}</p>}
      <footer><button type="button" disabled={pending} onClick={onClose}>ยกเลิก</button><button className="staff-button" type="button" disabled={pending} onClick={submit}>{pending ? 'กำลังเพิ่มผู้ใช้…' : 'เพิ่มผู้ใช้'}</button></footer>
      </>}
    </section>
  </div>
}

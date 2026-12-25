import { useEffect, useState } from 'react'
import { StaffRoleChips } from './StaffRoleChips'
import { SelectField } from '../../../shared/components/SelectField'
import type { LecturerNames } from '../staff-lecturer-names'
import type { StaffRoleOption, StaffUserDirectoryItem } from '../types/staff-user.types'

interface StaffRoleDialogProps {user:StaffUserDirectoryItem;roles:StaffRoleOption[];pending:boolean;error?:string;names?:LecturerNames;namesReady?:boolean;onClose:()=>void;onSave:(input:{names?:LecturerNames;firstName:string;lastName:string;roleCodes:string[];accountStatus:StaffUserDirectoryItem['accountStatus']})=>void}

export function StaffRoleDialog({user,roles,pending,error,names,namesReady=false,onClose,onSave}:StaffRoleDialogProps){
  const[thai,setThai]=useState<string>()
  const[english,setEnglish]=useState<string>()
  const[selected,setSelected]=useState(()=>new Set(user.roleCodes))
  const nameParts = (user.pendingRegistration && user.fullName === user.email ? "" : user.fullName).trim().split(/\s+/)
  const[firstName,setFirstName]=useState((user.pendingRegistration ? nameParts[0] : user.firstName ?? nameParts[0]) ??'')
  const[lastName,setLastName]=useState(user.pendingRegistration ? nameParts.slice(1).join(' ') : user.lastName ?? nameParts.slice(1).join(' '))
  const[accountStatus,setAccountStatus]=useState<StaffUserDirectoryItem['accountStatus']>(user.accountStatus)
  useEffect(()=>{const close=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!pending)onClose()};document.addEventListener('keydown',close);return()=>document.removeEventListener('keydown',close)},[onClose,pending])
  const toggle=(code:string)=>setSelected((current)=>{const next=new Set(current);if(next.has(code))next.delete(code);else next.add(code);return next})
  const teacher = selected.has('TEACHER')
  const nameTh = thai ?? names?.name_th ?? ''
  const nameEn = english ?? names?.name_en ?? ''
  // Only an actual change is written, so a failed names query never blocks the other fields.
  const changedNames = teacher && namesReady && (nameTh.trim() !== (names?.name_th ?? '') || nameEn.trim() !== (names?.name_en ?? ''))
    ? { name_th: nameTh.trim() || null, name_en: nameEn.trim() || null } : undefined
  const valid = firstName.trim().length > 0 && (!user.pendingRegistration || selected.size > 0)
  return <div className="staff-role-dialog-backdrop" role="presentation"><section className="staff-role-dialog staff-edit-user-dialog" role="dialog" aria-modal="true" aria-labelledby="staff-role-dialog-title"><header><h2 id="staff-role-dialog-title">แก้ไขข้อมูลผู้ใช้</h2><button type="button" aria-label="ปิด" disabled={pending} onClick={onClose}>×</button></header><div className="staff-edit-user-fields"><label>ชื่อ<input value={firstName} onChange={(event)=>setFirstName(event.target.value)}/></label><label>นามสกุล<input value={lastName} onChange={(event)=>setLastName(event.target.value)}/></label><label className="wide">อีเมล<input value={user.email} readOnly/></label>{teacher&&<><label className="wide">ชื่อแสดงผลภาษาไทย (เฉพาะอาจารย์)<input maxLength={160} value={nameTh} disabled={pending||!namesReady} onChange={(event)=>setThai(event.target.value)}/></label><label className="wide">ชื่อแสดงผลภาษาอังกฤษ<input maxLength={160} value={nameEn} disabled={pending||!namesReady} onChange={(event)=>setEnglish(event.target.value)}/></label></>}</div><p className="staff-dialog-section-label">บทบาท (เลือกได้หลายบทบาท)</p><StaffRoleChips roles={roles} selected={selected} disabled={pending} onToggle={toggle}/>{accountStatus !== null && <div className="staff-role-status"><SelectField label="สถานะบัญชี" value={accountStatus} placeholder="เลือกสถานะบัญชี" options={[{value:'ACTIVE',label:'เปิดใช้งาน'},{value:'INACTIVE',label:'ปิดใช้งาน'},{value:'SUSPENDED',label:'ระงับการใช้งาน'}]} onChange={setAccountStatus}/></div>}{error&&<p className="staff-role-error" role="alert">{error}</p>}<footer><button type="button" disabled={pending} onClick={onClose}>ยกเลิก</button><button className="staff-button" type="button" disabled={pending||!valid} onClick={()=>onSave({firstName:firstName.trim(),lastName:lastName.trim(),roleCodes:[...selected].filter(code => code !== 'PRIORITY_USER' || (!selected.has('DEAN') && !selected.has('DEPARTMENT_HEAD'))),accountStatus,...(changedNames?{names:changedNames}:{})})}>{pending?'กำลังบันทึก…':'บันทึกข้อมูล'}</button></footer></section></div>
}

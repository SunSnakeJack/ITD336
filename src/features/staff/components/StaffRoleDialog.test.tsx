import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { StaffRoleDialog } from './StaffRoleDialog'

const user={id:'user-1',firstName:'ผู้ใช้',lastName:'ทดสอบ',fullName:'ผู้ใช้ ทดสอบ',email:'user@example.test',accountStatus:'ACTIVE' as const,roleCodes:['STUDENT'],roleNames:['Student']}
const roles=[{code:'STUDENT',name:'Student'},{code:'TEACHER',name:'Teacher'}]

describe('StaffRoleDialog',()=>{
  it('edits pending names and roles while keeping email read-only and status unset', () => {
    const save = vi.fn()
    render(<StaffRoleDialog user={{ ...user, pendingRegistration: true, accountStatus: null }}
      roles={roles} pending={false} onClose={vi.fn()} onSave={save}/>)
    expect(screen.getByLabelText('อีเมล')).toHaveAttribute('readonly')
    expect(screen.queryByRole('button', { name: /สถานะบัญชี/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: /Student/ }))
    expect(screen.getByRole('button', { name: 'บันทึกข้อมูล' })).toBeDisabled()
    fireEvent.click(screen.getByRole('checkbox', { name: /Teacher/ }))
    fireEvent.change(screen.getByLabelText('ชื่อ'), { target: { value: 'ชื่อใหม่' } })
    fireEvent.click(screen.getByRole('button', { name: 'บันทึกข้อมูล' }))
    expect(save).toHaveBeenCalledWith({
      firstName: 'ชื่อใหม่', lastName: 'ทดสอบ', roleCodes: ['TEACHER'], accountStatus: null,
    })
  })
  it('submits every selected role and the selected account status',()=>{
    const save=vi.fn()
    render(<StaffRoleDialog user={user} roles={roles} pending={false} onClose={vi.fn()} onSave={save}/>)
    expect(screen.getByRole('checkbox', { name: /Student/ })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: /Teacher/ })).not.toBeChecked()
    fireEvent.change(screen.getByLabelText('ชื่อ'), { target: { value: 'ชื่อใหม่' } })
    fireEvent.click(screen.getByRole('checkbox',{name:/Teacher/}))
    fireEvent.click(screen.getByRole('button', { name: 'สถานะบัญชี เปิดใช้งาน' }))
    expect(screen.getAllByRole('option').map(option => option.textContent)).toEqual(['เปิดใช้งาน', 'ปิดใช้งาน', 'ระงับการใช้งาน'])
    fireEvent.click(screen.getByRole('option', { name: 'ระงับการใช้งาน' }))
    fireEvent.click(screen.getByRole('button',{name:'บันทึกข้อมูล'}))
    expect(save).toHaveBeenCalledWith({
      firstName: 'ชื่อใหม่',
      lastName: 'ทดสอบ',
      roleCodes: expect.arrayContaining(['STUDENT','TEACHER']),
      accountStatus: 'SUSPENDED',
    })
  })
})

describe('StaffRoleDialog lecturer names', () => {
  const teacher = { ...user, roleCodes: ['TEACHER'], roleNames: ['Teacher'] }
  it('shows the names only for a teacher and sends them only when changed', () => {
    const save = vi.fn()
    render(<StaffRoleDialog user={teacher} roles={roles} pending={false} namesReady
      names={{ name_th: 'อาจารย์ ก', name_en: null }} onClose={vi.fn()} onSave={save}/>)
    fireEvent.click(screen.getByRole('button', { name: 'บันทึกข้อมูล' }))
    expect(save.mock.lastCall?.[0]).not.toHaveProperty('names')
    fireEvent.change(screen.getByLabelText('ชื่อแสดงผลภาษาอังกฤษ'), { target: { value: 'Teacher A' } })
    fireEvent.click(screen.getByRole('button', { name: 'บันทึกข้อมูล' }))
    expect(save.mock.lastCall?.[0].names).toEqual({ name_th: 'อาจารย์ ก', name_en: 'Teacher A' })
    fireEvent.click(screen.getByRole('checkbox', { name: /Teacher/ }))
    expect(screen.queryByLabelText('ชื่อแสดงผลภาษาอังกฤษ')).not.toBeInTheDocument()
  })
})

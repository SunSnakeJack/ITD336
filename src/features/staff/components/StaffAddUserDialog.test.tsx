import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { StaffAddUserDialog } from './StaffAddUserDialog'

describe('StaffAddUserDialog',()=>{
  it('validates details and submits selected roles',()=>{
    const save=vi.fn()
    render(<StaffAddUserDialog roles={[{code:'TEACHER',name:'Teacher'},{code:'STAFF',name:'Staff'}]} pending={false} onClose={vi.fn()} onSave={save}/>)
    fireEvent.click(screen.getByRole('button',{name:'เพิ่มผู้ใช้'}))
    expect(screen.getByRole('alert')).toHaveTextContent('กรุณากรอกชื่อและอีเมลให้ถูกต้อง')
    fireEvent.change(screen.getByLabelText('ชื่อ'),{target:{value:'อาจารย์'}})
    fireEvent.change(screen.getByLabelText('นามสกุล'),{target:{value:'ทดสอบ'}})
    fireEvent.change(screen.getByLabelText('อีเมล'),{target:{value:'teacher@example.test'}})
    fireEvent.click(screen.getByRole('checkbox',{name:/Teacher/}))
    fireEvent.click(screen.getByRole('checkbox',{name:/Staff/}))
    fireEvent.click(screen.getByRole('button',{name:'เพิ่มผู้ใช้'}))
    expect(save).toHaveBeenCalledWith({fullName:'อาจารย์ ทดสอบ',email:'teacher@example.test',roleCodes:['TEACHER','STAFF']})
  })
})

describe('StaffAddUserDialog test account tab', () => {
  it('switches between the faculty form and the test account form', () => {
    render(<QueryClientProvider client={new QueryClient()}>
      <StaffAddUserDialog roles={[{ code: 'STUDENT', name: 'Student' }]} pending={false} onClose={vi.fn()} onSave={vi.fn()} />
    </QueryClientProvider>)
    fireEvent.click(screen.getByRole('tab', { name: 'บัญชีทดลอง' }))
    expect(screen.getByRole('button', { name: 'สร้างบัญชีทดลอง' })).toBeInTheDocument()
    expect(screen.queryByLabelText('นามสกุล')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'อีเมลคณะ (Google)' }))
    expect(screen.getByLabelText('นามสกุล')).toBeInTheDocument()
  })
})

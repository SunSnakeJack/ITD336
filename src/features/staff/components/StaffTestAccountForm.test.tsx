import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { StaffTestAccountForm } from './StaffTestAccountForm'

const roles = [{ code: 'STUDENT', name: 'Student' }, { code: 'STAFF', name: 'Staff' }, { code: 'ADMIN', name: 'Admin' }]
const email = () => screen.getByLabelText(/ชื่อบัญชี/)
const password = () => screen.getByLabelText(/^รหัสผ่าน/)
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'สร้างบัญชีทดลอง' }))
function show(onCreate = vi.fn()) {
  render(<StaffTestAccountForm roles={roles} pending={false} onClose={vi.fn()} onCreate={onCreate} />)
  return onCreate
}

describe('StaffTestAccountForm', () => {
  it('starts with a random password, a seven day expiry and no Admin role', () => {
    const create = show()
    expect((password() as HTMLInputElement).value).toHaveLength(16)
    expect(password()).toHaveAttribute('type', 'password')
    fireEvent.click(screen.getByRole('button', { name: /^บทบาท/ }))
    expect(screen.queryByRole('option', { name: 'Admin' })).not.toBeInTheDocument()
    fireEvent.change(email(), { target: { value: 'uitest.a@northbkk.ac.th' } })
    submit()
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      email: 'uitest.a@northbkk.ac.th', fullName: 'uitest.a', roleCodes: ['STUDENT'], days: 7,
    }))
  })

  it('rejects a name without the uitest. prefix', () => {
    const create = show()
    fireEvent.change(email(), { target: { value: 'someone@northbkk.ac.th' } })
    submit()
    expect(screen.getByRole('alert')).toHaveTextContent('uitest.')
    expect(create).not.toHaveBeenCalled()
  })

  it('limits a short password to one day, for students and teachers only', () => {
    const create = show()
    fireEvent.change(email(), { target: { value: 'uitest.a@northbkk.ac.th' } })
    fireEvent.change(password(), { target: { value: '123456' } })
    expect(screen.getByText('ล็อกที่ 1 วันเพราะรหัสสั้นกว่า 12 ตัว')).toBeInTheDocument()
    expect(screen.queryByText(/บัญชีหมดอายุใน 1 วัน/)).not.toBeInTheDocument()
    submit()
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ password: '123456', days: 1 }))
    create.mockClear()
    fireEvent.click(screen.getByRole('button', { name: /^บทบาท/ }))
    fireEvent.click(screen.getByRole('option', { name: 'Staff' }))
    submit()
    expect(screen.getByRole('alert')).toHaveTextContent('Student หรือ Teacher')
    expect(create).not.toHaveBeenCalled()
  })

  it('shows the password on request and draws a new one', () => {
    show()
    const first = (password() as HTMLInputElement).value
    fireEvent.click(screen.getByRole('button', { name: 'แสดง' }))
    expect(password()).toHaveAttribute('type', 'text')
    fireEvent.click(screen.getByRole('button', { name: 'สุ่มใหม่' }))
    expect((password() as HTMLInputElement).value).not.toBe(first)
  })

  it('takes the name before @ and adds the fixed domain', () => {
    const create = show()
    expect(screen.getByText('@northbkk.ac.th')).toBeInTheDocument()
    fireEvent.change(email(), { target: { value: 'uitest.b' } })
    submit()
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ email: 'uitest.b@northbkk.ac.th', fullName: 'uitest.b' }))
  })

  it('trims a pasted full address and rejects another domain', () => {
    const create = show()
    fireEvent.change(email(), { target: { value: ' UITest.c@NorthBKK.ac.th ' } })
    expect(email()).toHaveValue('UITest.c')
    fireEvent.change(email(), { target: { value: 'uitest.c@example.com' } })
    submit()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()
  })
})

import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { StaffRegisteredUser, StaffUserDirectoryItem } from '../types/staff-user.types'
import { StaffDirectoryActions, StaffDirectoryStatus } from './StaffUserDirectoryControls'

const active: StaffRegisteredUser = {
  id: 'teacher-1',
  fullName: 'อาจารย์ทดสอบ',
  email: 'teacher@example.test',
  roleCodes: ['TEACHER'],
  roleNames: ['Teacher'],
  accountStatus: 'ACTIVE',
}

describe('staff directory controls', () => {
  it.each([['ACTIVE', 'ระงับบัญชี', 'SUSPENDED'], ['SUSPENDED', 'เปิดใช้งาน', 'ACTIVE']] as const)(
    'offers one manage button with every action for a %s account',
    (accountStatus, label, nextStatus) => {
      const user = { ...active, accountStatus }
      const onStatus = vi.fn()
      const { container } = render(<StaffDirectoryActions user={user} onEdit={vi.fn()} onStatus={onStatus} onRemove={vi.fn()}/>)
      const trigger = screen.getByRole('button', { name: 'จัดการบัญชี อาจารย์ทดสอบ' })
      const popover = container.querySelector('[popover="auto"]')
      expect(trigger).toHaveTextContent('จัดการ')
      expect(trigger.getAttribute('popovertarget')).toBe(popover?.id)
      expect([...popover!.querySelectorAll('button')].map(item => item.textContent)).toEqual(['แก้ไขข้อมูล', label, 'ลบผู้ใช้'])
      fireEvent.click(popover!.querySelector('.suspend-user, .activate-user')!)
      expect(onStatus).toHaveBeenCalledWith(user, nextStatus)
    },
  )

  it('offers only editing and removal for an account that has not signed in', () => {
    const user: StaffUserDirectoryItem = { ...active, accountStatus: null, pendingRegistration: true }
    const onEdit = vi.fn()
    const { container } = render(<>
      <StaffDirectoryStatus user={user}/>
      <StaffDirectoryActions user={user} onEdit={onEdit} onStatus={vi.fn()} onRemove={vi.fn()}/>
    </>)
    expect(screen.getByText('ยังไม่เข้าระบบ')).toBeInTheDocument()
    fireEvent.click(container.querySelector('[popover="auto"] button')!)
    expect(onEdit).toHaveBeenCalledWith(user)
    expect(container.querySelectorAll('[popover="auto"] button')).toHaveLength(2)
  })
})

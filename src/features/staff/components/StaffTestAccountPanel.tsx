import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { createTestAccount, type TestAccountInput } from '../staff-test-account.service'
import { staffUserKeys } from '../staff-user.queries'
import type { StaffRoleOption } from '../types/staff-user.types'
import { StaffTestAccountForm } from './StaffTestAccountForm'

/** Creates a test account, then shows its password once: nothing else can show it again. */
export function StaffTestAccountPanel({ roles, onClose, onPendingChange }: {
  roles: StaffRoleOption[]; onClose: () => void; onPendingChange: (pending: boolean) => void
}) {
  const client = useQueryClient()
  const [created, setCreated] = useState<(TestAccountInput & { expiresAt: string }) | null>(null)
  // gcTime 0 keeps the password out of the mutation cache once the dialog closes.
  const create = useMutation({
    gcTime: 0,
    mutationFn: createTestAccount,
    onMutate: () => onPendingChange(true),
    onSuccess: async (result, input) => {
      setCreated({ ...input, expiresAt: result.expiresAt })
      await client.invalidateQueries({ queryKey: staffUserKeys.directory })
    },
    onSettled: () => onPendingChange(false),
  })

  if (created) return <div role="status">
    <p className="staff-test-result"><strong>สร้างบัญชีทดลองแล้ว</strong>
      <span>อีเมล: {created.email}</span><span>รหัสผ่าน: <code>{created.password}</code></span>
      <span>หมดอายุ: {new Date(created.expiresAt).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' })}</span></p>
    <p className="staff-test-note">คัดลอกรหัสผ่านตอนนี้ เมื่อปิดหน้าต่างแล้วจะดูอีกไม่ได้</p>
    <footer><button type="button" onClick={() => void navigator.clipboard?.writeText(created.password)}>คัดลอกรหัสผ่าน</button>
      <button className="staff-button" type="button" onClick={onClose}>เสร็จ</button></footer>
  </div>
  return <StaffTestAccountForm roles={roles} pending={create.isPending} error={create.error?.message}
    onClose={onClose} onCreate={input => create.mutate(input)} />
}

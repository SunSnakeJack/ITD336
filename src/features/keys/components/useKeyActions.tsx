import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog'
import { GoogleSsoModal } from '../../auth/components/GoogleSsoModal'
import { keyLoanKeys } from '../key.queries'
import { cancelMyKeyRequest, returnMyKeyRequest } from '../key.service'
import type { KeyAction } from './KeyEntryActions'

/** Confirm and sign-in dialogs shared by the board list and the key sheet. */
export function useKeyActions() {
  const client = useQueryClient()
  const [action, setAction] = useState<KeyAction | null>(null)
  const [loginPath, setLoginPath] = useState<string | null>(null)
  const done = () => { setAction(null); void client.invalidateQueries({ queryKey: keyLoanKeys.all }) }
  const cancel = useMutation({ mutationFn: cancelMyKeyRequest, onSuccess: done })
  const giveBack = useMutation({ mutationFn: returnMyKeyRequest, onSuccess: done })
  const open = (next: KeyAction) => { cancel.reset(); giveBack.reset(); setAction(next) }
  const returning = action?.type === 'return'

  const dialogs = <>
    {loginPath && <GoogleSsoModal returnTo={loginPath} onClose={() => setLoginPath(null)} />}
    {action && <ConfirmDialog
      title={returning ? 'ยืนยันการคืนกุญแจ' : 'ยืนยันการยกเลิกรายการ'}
      message={returning ? 'กรุณายืนยันว่าคุณได้คืนกุญแจให้เจ้าหน้าที่เรียบร้อยแล้ว' : 'รายการที่ยกเลิกแล้วไม่สามารถนำกลับมาใช้งานได้'}
      confirmLabel={returning ? 'ยืนยันการคืนกุญแจ' : 'ยกเลิกรายการ'} danger={!returning}
      pending={cancel.isPending || giveBack.isPending} error={(cancel.error ?? giveBack.error)?.message}
      onClose={() => setAction(null)}
      onConfirm={() => returning ? giveBack.mutate(action.id) : cancel.mutate(action.id)} />}
  </>
  return { open, signIn: setLoginPath, dialogs }
}

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { KeyActionDialog } from './KeyActionDialog'
import { KeyReturnDialog } from './KeyReturnDialog'
import { GoogleSsoModal } from '../../auth/components/GoogleSsoModal'
import { keyLoanKeys, myKeyRequestsQuery } from '../key.queries'
import { cancelMyKeyRequest, returnMyKeyRequest } from '../key.service'
import { planReturn, returnEach, type ReturnPlan, type ReturnResult, type ReturnTarget } from '../utils/return-keys'
import type { KeyAction } from './KeyEntryActions'

/** Confirm and sign-in dialogs shared by the board, the status table, the key sheet and history. */
export function useKeyActions() {
  const client = useQueryClient()
  const [action, setAction] = useState<KeyAction | null>(null)
  const [plan, setPlan] = useState<ReturnPlan | null>(null)
  const [result, setResult] = useState<ReturnResult | null>(null)
  const [loginPath, setLoginPath] = useState<string | null>(null)
  const sending = useRef(false)
  const refresh = () => client.invalidateQueries({ queryKey: keyLoanKeys.all })
  const close = () => setAction(null)
  const cancel = useMutation({ mutationFn: cancelMyKeyRequest, onSuccess: () => { close(); void refresh() } })
  const giveBack = useMutation({
    mutationFn: (targets: ReturnTarget[]) => returnEach(targets, returnMyKeyRequest),
    onSuccess: (next, targets) => {
      // A retry only sends what failed, so earlier successes are kept in the summary.
      const all = { ...next, done: [...(result?.done ?? []).filter(item => !targets.some(t => t.id === item.id)), ...next.done] }
      if (all.failed.length) setResult(all)
      else close()
      void refresh()
    },
    onSettled: () => { sending.current = false },
  })
  const open = (next: KeyAction) => {
    cancel.reset()
    giveBack.reset()
    setResult(null)
    setPlan(next.type === 'return'
      ? planReturn(next, client.getQueryData(myKeyRequestsQuery().queryKey) ?? [], Date.now()) : null)
    setAction(next)
  }
  const sendReturn = () => {
    if (sending.current || !plan) return
    sending.current = true
    giveBack.mutate(result ? result.failed : plan.targets)
  }

  const dialogs = <>
    {loginPath && <GoogleSsoModal returnTo={loginPath} onClose={() => setLoginPath(null)} />}
    {action && (action.type === 'return' && plan
      ? <KeyReturnDialog roomCode={action.roomCode} plan={plan} result={result} pending={giveBack.isPending}
          onClose={close} onConfirm={sendReturn} />
      : <KeyActionDialog action={action} pending={cancel.isPending} error={cancel.error?.message}
          onClose={close} onConfirm={() => cancel.mutate(action.id)} />)}
  </>
  return { open, signIn: setLoginPath, dialogs, pending: cancel.isPending || giveBack.isPending }
}

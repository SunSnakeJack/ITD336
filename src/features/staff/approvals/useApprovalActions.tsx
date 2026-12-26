import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { StaffRoomDecisionDialog } from '../components/StaffKeyRequestDecisionDialog'
import { DecisionButtons } from '../pages/StaffKeyRequestsPage'
import { staffUsageQueryKey } from '../reporting/staff-usage.queries'
import { useOverdueRoomReturn } from '../reporting/useOverdueRoomReturn'
import { decideStaffKeyRequest, staffKeyRequestQueryKey, type StaffKeyRequest } from '../staff-key-request.service'

/** Approve, reject and take a key back: shared by the approvals page and the dashboard list. */
export function useApprovalActions() {
  const client = useQueryClient()
  const [action, setAction] = useState<{ item: StaffKeyRequest; decision: 'APPROVED' | 'REJECTED' } | null>(null)
  const decide = useMutation({
    mutationFn: decideStaffKeyRequest,
    onSuccess: async () => {
      await Promise.all([staffKeyRequestQueryKey, staffUsageQueryKey].map(queryKey => client.invalidateQueries({ queryKey })))
      setAction(null)
    },
  })
  const overdueReturn = useOverdueRoomReturn()
  return {
    message: overdueReturn.message,
    onReturn: overdueReturn.open,
    actions: (item: StaffKeyRequest) => <DecisionButtons item={item} onSelect={decision => { decide.reset(); setAction({ item, decision }) }} />,
    dialogs: <>
      {action && <StaffRoomDecisionDialog requestCode={action.item.requestCode} roomCode={action.item.roomCode} decision={action.decision}
        pending={decide.isPending} error={decide.error?.message} onClose={() => setAction(null)}
        onConfirm={reason => decide.mutate({ id: action.item.id, decision: action.decision, reason })} />}
      {overdueReturn.dialog}
    </>,
  }
}

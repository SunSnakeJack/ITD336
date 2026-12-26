import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { OverdueRoom } from '../approvals/model'
import { keyLoanKeys } from '../../keys/key.queries'
import { StaffRoomReturnDialog } from '../components/StaffRoomReturnDialog'
import { staffKeyRequestQueryKey } from '../staff-key-request.service'
import { staffUsageQueryKey } from './staff-usage.queries'
import { confirmOverdueRoomKeyReturns } from './staff-usage.service'

/** "Confirm the key was handed back" for every overdue item of one room. */
export function useOverdueRoomReturn() {
  const client = useQueryClient()
  const [room, setRoom] = useState<OverdueRoom | null>(null)
  const [message, setMessage] = useState('')
  const preview = useQuery({
    queryKey: [...staffUsageQueryKey, 'overdue-return-preview', room?.roomId],
    queryFn: () => confirmOverdueRoomKeyReturns({ roomId: room?.roomId ?? '', count: null }),
    enabled: room !== null,
    refetchOnWindowFocus: false,
    retry: false,
  })
  const returns = useMutation({
    mutationFn: confirmOverdueRoomKeyReturns,
    onSuccess: async count => {
      await Promise.all([staffUsageQueryKey, staffKeyRequestQueryKey, keyLoanKeys.all].map(queryKey => client.invalidateQueries({ queryKey })))
      setRoom(null)
      setMessage(count ? `บันทึกคืนกุญแจแล้ว ${count} รายการ` : 'ไม่มีรายการเกินกำหนดที่ต้องอัปเดตแล้ว')
    },
    onError: () => client.invalidateQueries({ queryKey: staffUsageQueryKey }),
  })
  const open = (next: OverdueRoom) => {
    returns.reset()
    setMessage('')
    client.removeQueries({ queryKey: [...staffUsageQueryKey, 'overdue-return-preview', next.roomId] })
    setRoom(next)
  }
  const dialog = room && <StaffRoomReturnDialog roomCode={room.roomCode} holders={room.users} dueAt={room.oldestEndsAt} count={preview.data} loading={preview.isFetching} pending={returns.isPending}
    error={returns.error?.message ?? preview.error?.message} onClose={() => setRoom(null)}
    onConfirm={() => { if (preview.data) returns.mutate({ roomId: room.roomId, count: preview.data }) }} />
  return { open, message, dialog }
}

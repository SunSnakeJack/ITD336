import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { keyLoanKeys } from '../../keys/key.queries'
import { StaffRoomReturnDialog } from '../components/StaffRoomReturnDialog'
import { staffKeyRequestQueryKey } from '../staff-key-request.service'
import { staffUsageQueryKey } from './staff-usage.queries'
import { confirmOverdueRoomKeyReturns } from './staff-usage.service'

/** "Confirm the key was handed back" for every overdue item of one room. */
export function useOverdueRoomReturn() {
  const client = useQueryClient()
  const [room, setRoom] = useState<{ id: string; code: string } | null>(null)
  const [message, setMessage] = useState('')
  const preview = useQuery({
    queryKey: [...staffUsageQueryKey, 'overdue-return-preview', room?.id],
    queryFn: () => confirmOverdueRoomKeyReturns({ roomId: room?.id ?? '', count: null }),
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
  const open = (next: { id: string; code: string }) => {
    returns.reset()
    setMessage('')
    client.removeQueries({ queryKey: [...staffUsageQueryKey, 'overdue-return-preview', next.id] })
    setRoom(next)
  }
  const dialog = room && <StaffRoomReturnDialog roomCode={room.code} count={preview.data} loading={preview.isFetching} pending={returns.isPending}
    error={returns.error?.message ?? preview.error?.message} onClose={() => setRoom(null)}
    onConfirm={() => { if (preview.data) returns.mutate({ roomId: room.id, count: preview.data }) }} />
  return { open, message, dialog }
}

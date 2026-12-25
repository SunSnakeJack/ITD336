import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { myKeyRequestsQuery } from '../key.queries'
import { returnMyKeyRequest } from '../key.service'
import { useKeyActions } from './useKeyActions'

vi.mock('../key.service', () => ({ returnMyKeyRequest: vi.fn(), cancelMyKeyRequest: vi.fn(), getMyKeyRequests: vi.fn() }))

const row = (id: string, hour: string) => ({ id, roomCode: 'S2407', status: 'APPROVED', canReturn: true,
  startsAt: `2026-01-01T${hour}:00:00+07:00`, endsAt: `2026-01-01T${hour}:30:00+07:00` })

function Harness() {
  const actions = useKeyActions()
  return <><button type="button" onClick={() => actions.open({ type: 'return', ...row('a', '09') })}>เปิด</button>{actions.dialogs}</>
}
function show() {
  const client = new QueryClient()
  client.setQueryData(myKeyRequestsQuery().queryKey, [row('a', '09'), row('b', '10')] as never)
  render(<QueryClientProvider client={client}><Harness /></QueryClientProvider>)
  fireEvent.click(screen.getByRole('button', { name: 'เปิด' }))
}
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

describe('returning a key once for several requests', () => {
  beforeEach(() => vi.mocked(returnMyKeyRequest).mockReset())

  it('returns every started request and closes, sending each only once', async () => {
    vi.mocked(returnMyKeyRequest).mockResolvedValue({} as never)
    show()
    expect(screen.getByText('จะปิด 2 รายการที่ถึงเวลาแล้ว')).toBeInTheDocument()
    click('ยืนยันคืนกุญแจ')
    click('ยืนยันคืนกุญแจ')
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(vi.mocked(returnMyKeyRequest).mock.calls.map(call => call[0])).toEqual(['a', 'b'])
  })

  it('shows what is left after a partial failure and retries only that', async () => {
    vi.mocked(returnMyKeyRequest).mockImplementation(async id => {
      if (id === 'b') throw new Error('คืนไม่ได้')
      return {} as never
    })
    show()
    click('ยืนยันคืนกุญแจ')
    expect(await screen.findByText('คืนได้ 1 จาก 2 รายการ')).toBeInTheDocument()
    expect(screen.getByText(/ยังค้าง:/)).toHaveTextContent('10:00')
    vi.mocked(returnMyKeyRequest).mockReset()
    vi.mocked(returnMyKeyRequest).mockResolvedValue({} as never)
    click('ลองอีกครั้ง')
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(vi.mocked(returnMyKeyRequest).mock.calls.map(call => call[0])).toEqual(['b'])
  })
})

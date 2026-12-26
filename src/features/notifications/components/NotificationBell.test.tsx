import { MemoryRouter } from 'react-router-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { NotificationBell } from './NotificationBell'
import { markAllNotificationsRead, markNotificationRead } from '../notification.queries'

const { loadCount, loadPage } = vi.hoisted(() => ({ loadCount: vi.fn(), loadPage: vi.fn() }))

vi.mock('../notification.queries',()=>({
  NOTIFICATION_PAGE_SIZE: 20,
  notificationKeys:{all:['notifications']},
  notificationPageQuery:(filter: string, limit: number)=>({queryKey:['notifications','list',filter,limit],queryFn:()=>loadPage(filter, limit)}),
  unreadCountQuery:()=>({queryKey:['notifications','unread-count'],queryFn:loadCount}),
  markNotificationRead:vi.fn(),markAllNotificationsRead:vi.fn(),
}))

const seed = (client: QueryClient, items: unknown[], unread: number, total = items.length) => {
  client.setQueryData(['notifications', 'list', 'all', 20], { items, total })
  client.setQueryData(['notifications', 'unread-count'], unread)
}
const row = (id: string, message: string) => ({ id, type: 'NOTICE', title: id, message, related_entity_type: null,
  related_entity_id: null, read_at: null, created_at: '2026-11-19T07:19:00Z' })

describe('NotificationBell',()=>{
  it('links a booking notification to its exact history item and shows the booking details', () => {
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    const item = { id: 'notice-1', type: 'BOOKING_CONFIRMED', related_entity_type: 'booking',
      related_entity_id: 'booking-1', message: 'Booking is confirmed.', read_at: null, created_at: '2026-11-19T07:19:00Z' }
    seed(client, [item], 1)
    client.setQueryData(['bookings', 'mine'], [{ id: 'booking-1', roomName: 'ห้องประชุมคณะ IT',
      startsAt: '2026-11-19T05:00:00Z', endsAt: '2026-11-19T08:00:00Z', purpose: 'เพื่อการเรียนการสอน' }])
    render(<QueryClientProvider client={client}><MemoryRouter><NotificationBell /></MemoryRouter></QueryClientProvider>)
    fireEvent.click(screen.getByRole('button', { name: 'การแจ้งเตือนที่ยังไม่อ่าน 1 รายการ' }))
    const link = screen.getByRole('link', { name: /ยืนยันการจองแล้ว/ })
    expect(link).toHaveAttribute('href', '/account/requests?item=booking-1')
    expect(link).toHaveTextContent('ห้องประชุมคณะ IT · 12:00–15:00 น. · เพื่อการเรียนการสอน')
    fireEvent.click(link)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    return vi.waitFor(() => expect(markNotificationRead).toHaveBeenCalledWith('notice-1', expect.anything()))
  })
  it('keeps read history visible and hides the badge with no unread items',()=>{
    const client=new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    seed(client, [{id:'read-1',user_id:'user-1',type:'KEY_RETURNED',title:'Returned',message:'คืนแล้ว',related_entity_type:null,related_entity_id:null,read_at:'2026-11-12T10:00:00Z',created_at:'2026-11-12T09:00:00Z'}], 0)
    render(<QueryClientProvider client={client}><MemoryRouter><NotificationBell/></MemoryRouter></QueryClientProvider>)
    expect(screen.queryByTestId('notification-count')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button',{name:/การแจ้งเตือนที่ยังไม่อ่าน 0/}))
    expect(screen.getByText('บันทึกการคืนกุญแจแล้ว')).toBeInTheDocument()
    expect(screen.getByText('คืนแล้ว')).toBeInTheDocument()
    expect(screen.getByText('คืนแล้ว').closest('.notification-list')).toContainElement(screen.getByText('บันทึกการคืนกุญแจแล้ว'))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /การแจ้งเตือนที่ยังไม่อ่าน 0/ })).toHaveFocus()
  })

  it('shows the unread count and labels only unread cards as new', () => {
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    const unread = { id: 'unread-1', type: 'KEY_REQUEST_SUBMITTED', message: 'คำขอใหม่', read_at: null, created_at: '2026-11-12T09:00:00Z' }
    const read = { ...unread, id: 'read-1', message: 'คำขอเดิม', read_at: '2026-11-12T10:00:00Z' }
    seed(client, [unread, read], 1)
    render(<QueryClientProvider client={client}><MemoryRouter><NotificationBell /></MemoryRouter></QueryClientProvider>)

    expect(screen.getByTestId('notification-count')).toHaveTextContent(/^1$/)
    fireEvent.click(screen.getByRole('button', { name: 'การแจ้งเตือนที่ยังไม่อ่าน 1 รายการ' }))
    expect(screen.getByRole('button', { name: 'ยังไม่อ่าน (1)' })).toBeInTheDocument()
    // Screen readers hear which rows are unread; the dot itself is decoration.
    expect(screen.getByRole('link', { name: /ยังไม่อ่าน:.*คำขอใหม่/ })).toHaveClass('is-unread')
    expect(screen.getByRole('link', { name: /คำขอเดิม/ })).not.toHaveAccessibleName(/ยังไม่อ่าน/)
    expect(screen.getByRole('button', { name: 'ทำเครื่องหมายว่าอ่านแล้ว' })).toBeInTheDocument()
  })

  it('caps the visible badge while keeping the actual count in its accessible label', () => {
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    seed(client, [], 100)
    render(<QueryClientProvider client={client}><MemoryRouter><NotificationBell /></MemoryRouter></QueryClientProvider>)
    expect(screen.getByRole('button', { name: 'การแจ้งเตือนที่ยังไม่อ่าน 100 รายการ' })).toContainElement(screen.getByText('99+'))
  })

  it('updates the badge after reading an item and removes it after reading all', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    const first = { id: 'first', type: 'NOTICE', title: 'รายการแรก', message: 'ข้อความ', read_at: null, created_at: '2026-11-19T07:19:00Z' }
    const second = { ...first, id: 'second', title: 'รายการที่สอง' }
    seed(client, [first, second], 2)
    loadCount.mockResolvedValueOnce(1).mockResolvedValueOnce(0)
    loadPage.mockResolvedValue({ items: [first, second], total: 2 })
    render(<QueryClientProvider client={client}><MemoryRouter><NotificationBell /></MemoryRouter></QueryClientProvider>)

    fireEvent.click(screen.getByRole('button', { name: 'การแจ้งเตือนที่ยังไม่อ่าน 2 รายการ' }))
    fireEvent.click(screen.getByRole('button', { name: /รายการแรก/ }))
    expect(await screen.findByRole('button', { name: 'การแจ้งเตือนที่ยังไม่อ่าน 1 รายการ' })).toContainElement(screen.getByTestId('notification-count'))
    fireEvent.click(screen.getByRole('button', { name: 'ทำเครื่องหมายว่าอ่านแล้ว' }))
    await screen.findByRole('button', { name: 'การแจ้งเตือนที่ยังไม่อ่าน 0 รายการ' })
    expect(markAllNotificationsRead).toHaveBeenCalled()
    expect(screen.queryByTestId('notification-count')).not.toBeInTheDocument()
  })

  it('loads 20 more on request and switches to unread only', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    const items = Array.from({ length: 20 }, (_, index) => row(`n${index}`, `ข้อความ ${index}`))
    seed(client, items, 3, 45)
    loadPage.mockImplementation(async (filter: string) => filter === 'unread'
      ? { items: [row('u1', 'ยังไม่อ่าน')], total: 1 }
      : { items: [...items, row('n20', 'ข้อความถัดไป')], total: 45 })
    render(<QueryClientProvider client={client}><MemoryRouter><NotificationBell /></MemoryRouter></QueryClientProvider>)
    fireEvent.click(screen.getByRole('button', { name: /การแจ้งเตือนที่ยังไม่อ่าน 3/ }))
    expect(screen.getByText('แสดง 20 จาก 45')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'โหลดเพิ่มอีก 20 รายการ' }))
    expect(await screen.findByText('ข้อความถัดไป')).toBeInTheDocument()
    expect(loadPage).toHaveBeenCalledWith('all', 40)

    fireEvent.click(screen.getByRole('button', { name: 'ยังไม่อ่าน (3)' }))
    expect(await screen.findByText('ยังไม่อ่าน')).toBeInTheDocument()
    expect(loadPage).toHaveBeenCalledWith('unread', 20)
    expect(screen.queryByRole('button', { name: /โหลดเพิ่ม/ })).not.toBeInTheDocument()
  })
})

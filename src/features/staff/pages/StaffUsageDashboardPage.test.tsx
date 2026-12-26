import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { StaffUsageDashboardPage } from './StaffUsageDashboardPage'

vi.mock('../../rooms/room.queries', () => ({ roomsQuery: () => ({ queryKey: ['rooms'], queryFn: async () => [
  { id: 'm', code: 'MEET', name: 'ห้องประชุม', active: true, usageScope: 'MEETING' },
  { id: 'lab', code: 'S2407', name: 'Lab', active: true, usageScope: 'LAB' },
] }) }))
vi.mock('../reporting/staff-usage.service', () => ({ confirmOverdueRoomKeyReturns: vi.fn(), getStaffUsageHistory: vi.fn(async () =>
  [...Array.from({ length: 6 }, (_, index) => ({
    transactionId: `booking:${index}`, source: 'BOOKING', roomId: 'm', roomCode: 'MEET', roomName: 'ห้องประชุม', roomCategory: 'MEETING',
    purpose: `ประชุม ${index}`, userName: 'อาจารย์', startsAt: '2026-12-27T02:00:00Z', endsAt: '2026-12-27T04:00:00Z', returnedAt: null, status: 'PENDING',
  })), {
    transactionId: 'key-old', source: 'KEY_REQUEST', roomId: 'lab', roomCode: 'S2407', roomName: 'Lab', roomCategory: 'GENERAL_LAB',
    purpose: 'ค้างเก่า', userName: 'ผู้ถือ', startsAt: '2026-12-01T02:00:00Z', endsAt: '2026-12-01T04:00:00Z', returnedAt: null, status: 'APPROVED',
  }]) }))
vi.mock('../staff-key-request.service', () => ({ staffKeyRequestQueryKey: ['staff', 'key-request-queue'], decideStaffKeyRequest: vi.fn(), getStaffKeyRequests: vi.fn(async () => []) }))

describe('StaffUsageDashboardPage', () => {
  beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-25T10:00:00+07:00')) })
  afterAll(() => { vi.useRealTimers() })

  it('lists a box five at a time, and moves the timeline to a clicked row', async () => {
    render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><StaffUsageDashboardPage /></MemoryRouter></QueryClientProvider>)
    const summary = await screen.findByRole('button', { name: /จองห้องประชุมรออนุมัติ/ })
    fireEvent.click(summary)

    const list = screen.getByRole('region', { name: 'จองห้องประชุมรออนุมัติ (6)' })
    expect(within(list).getAllByRole('button', { name: 'อนุมัติ' })).toHaveLength(5)
    fireEvent.click(within(list).getByRole('button', { name: 'ดูเพิ่ม' }))
    expect(within(list).getAllByRole('button', { name: 'อนุมัติ' })).toHaveLength(6)

    fireEvent.click(within(list).getByText('ประชุม 0'))
    expect(screen.getByLabelText('เลือกวันที่')).toHaveValue('2026-12-27')
    expect(document.querySelector('.timeline-block[data-focus]')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'กลับวันนี้' }))
    expect(screen.getByLabelText('เลือกวันที่')).toHaveValue('2026-12-25')

    fireEvent.click(within(list).getByRole('button', { name: 'ล้างการเลือก' }))
    expect(screen.queryByRole('region', { name: /รออนุมัติ \(6\)/ })).not.toBeInTheDocument()
  })

  it('steps back to any earlier day and jumps to the day of a carried-over row', async () => {
    render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><StaffUsageDashboardPage /></MemoryRouter></QueryClientProvider>)
    const summary = await screen.findByRole('button', { name: /เลยเวลาคืน/ })
    const date = screen.getByLabelText('เลือกวันที่')
    expect(date).not.toHaveAttribute('min')
    fireEvent.click(screen.getByRole('button', { name: 'วันก่อนหน้า' }))
    expect(date).toHaveValue('2026-12-24')
    fireEvent.change(date, { target: { value: '2025-01-15' } })
    expect(date).toHaveValue('2025-01-15')
    fireEvent.click(screen.getByRole('button', { name: 'กลับวันนี้' }))
    expect(date).toHaveValue('2026-12-25')

    fireEvent.click(summary)
    fireEvent.click(screen.getByText(/ค้างจาก/))
    expect(date).toHaveValue('2026-12-01')
    expect(document.querySelector('.timeline-block[data-focus]')).not.toBeNull()
  })
})

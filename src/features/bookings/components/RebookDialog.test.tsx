import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createBooking } from '../booking.service'
import type { MyBooking } from '../booking.types'
import { RebookDialog } from './RebookDialog'

vi.mock('../booking.service', () => ({ createBooking: vi.fn(), getMyBookings: vi.fn() }))
vi.mock('../../schedules/schedule-display.queries', () => ({
  showElapsedRoomSlotsQuery: () => ({ queryKey: ['show-elapsed'], queryFn: async () => true }),
}))

const booking = { id: 'old', roomId: 'room', roomName: 'ห้องประชุม', roomCode: 'M1', purpose: 'ประชุมโครงงาน', requiresKey: false } as MyBooking
const events = [{ startsAt: '2026-12-24T10:00:00+07:00', endsAt: '2026-12-24T11:00:00+07:00' }]

function show(onClose = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
  client.setQueryData(['schedules', 'public-rooms'], [{ id: 'room', active: true, operatingHours: { opensAt: '09:00', closesAt: '12:00', slotMinutes: 30 } }])
  client.setQueryData(['meeting-booking-policy'], { allowed_dates: ['2026-12-24'], opens_at: '09:00', closes_at: '12:00' })
  client.setQueryData(['schedules', 'public-events', { roomId: 'room', from: '2026-12-24', to: '2026-12-24' }], events)
  client.setQueryData(['show-elapsed'], true)
  render(<QueryClientProvider client={client}><RebookDialog booking={booking} onClose={onClose} onBooked={vi.fn()} /></QueryClientProvider>)
}
const slot = (name: string) => screen.getByRole('button', { name })

describe('RebookDialog', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-24T08:00:00+07:00')) })
  afterEach(() => vi.useRealTimers())

  it('sends one new booking for the same room and purpose', async () => {
    vi.mocked(createBooking).mockReturnValue(new Promise(() => {}))
    show()
    expect(slot('ส่งคำขอ')).toBeDisabled()
    fireEvent.click(slot('09:00 ว่าง'))
    fireEvent.click(slot('10:00 จองแล้ว'))
    fireEvent.click(slot('ส่งคำขอ'))
    fireEvent.click(slot(/ส่งคำขอ|กำลังส่ง…/ as unknown as string))
    await vi.waitFor(() => expect(slot('กำลังส่ง…')).toBeDisabled())
    expect(createBooking).toHaveBeenCalledTimes(1)
    expect(vi.mocked(createBooking).mock.calls[0][0]).toEqual({ roomId: 'room', purpose: 'ประชุมโครงงาน', requiresKey: false,
      startsAt: '2026-12-24T09:00:00+07:00', endsAt: '2026-12-24T10:00:00+07:00' })
  })
  it('does not let a range cross a booked slot and closes on Escape', () => {
    const onClose = vi.fn()
    show(onClose)
    fireEvent.click(slot('09:00 ว่าง'))
    fireEvent.click(slot('11:00 ว่าง'))
    expect(slot('11:00 เริ่ม')).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })
})

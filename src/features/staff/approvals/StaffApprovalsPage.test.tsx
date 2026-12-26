import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { StaffApprovalsPage } from './StaffApprovalsPage'
import { decideStaffKeyRequest } from '../staff-key-request.service'
import { confirmOverdueRoomKeyReturns } from '../reporting/staff-usage.service'

vi.mock('../staff-settings.service', async (importOriginal) => ({
  ...await importOriginal<typeof import('../staff-settings.service')>(),
  getRoomRejectionReasonRequired: vi.fn().mockResolvedValue(false),
}))

vi.mock('../reporting/staff-usage.service', () => ({ confirmOverdueRoomKeyReturns: vi.fn().mockResolvedValue(1), getStaffUsageHistory: vi.fn().mockResolvedValue([{
  transactionId: 'late', source: 'KEY_REQUEST', roomId: 'room-1', roomCode: 'S2407', roomName: 'S2407', roomCategory: 'GENERAL_LAB',
  purpose: 'สอน', userName: 'ผู้ถือ', startsAt: '2026-01-01T01:00:00Z', endsAt: '2026-01-01T02:00:00Z', returnedAt: null, status: 'APPROVED',
}]) }))
vi.mock('../staff-key-request.service', () => ({
  staffKeyRequestQueryKey: ['staff', 'key-request-queue'],
  decideStaffKeyRequest: vi.fn().mockResolvedValue({}),
  getStaffKeyRequests: vi.fn().mockResolvedValue([{ id: 'k1', requestCode: 'KR-1', roomCode: 'Studio', roomName: 'Studio',
    requesterName: 'ผู้ขอ', requesterEmail: 'a@example.test', purpose: 'ถ่ายงาน', startsAt: '2099-01-01T01:00:00Z',
    endsAt: '2099-01-01T02:00:00Z', status: 'PENDING_APPROVAL', submittedAt: '2098-12-31T00:00:00Z', decisionReason: null }]),
}))

const show = () => render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><StaffApprovalsPage /></MemoryRouter></QueryClientProvider>)

describe('StaffApprovalsPage', () => {
  it('approves a pending key request from the first box', async () => {
    show()
    fireEvent.click(await screen.findByRole('button', { name: 'อนุมัติ KR-1' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'ยืนยันอนุมัติ' }))
    await waitFor(() => expect(decideStaffKeyRequest).toHaveBeenCalled())
  })
  it('filters by box and confirms an overdue return for the room', async () => {
    show()
    fireEvent.click(await screen.findByRole('button', { name: /เลยเวลาคืน/ }))
    expect(screen.getByRole('heading', { name: 'เลยเวลาคืน (1)' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'รับคืนกุญแจ' }))
    const confirm = await screen.findByRole('button', { name: 'ยืนยันว่าได้รับกุญแจ' })
    await waitFor(() => expect(confirm).toBeEnabled())
    fireEvent.click(confirm)
    await waitFor(() => expect(confirmOverdueRoomKeyReturns).toHaveBeenCalledWith({ roomId: 'room-1', count: 1 }, expect.anything()))
  })
})

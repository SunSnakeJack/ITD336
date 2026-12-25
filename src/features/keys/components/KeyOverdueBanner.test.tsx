import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { KeyBoardEntry } from '../hooks/useKeyBoard'
import { KeyOverdueBanner } from './KeyOverdueBanner'

const own = { id: 'req-1', roomCode: 'E-Sport', startsAt: '2026-11-08T11:00:00+07:00', endsAt: '2026-11-08T12:00:00+07:00' }
const entry = (status: string, mine: boolean) => ({ room: { id: status + mine, code: 'E-Sport' }, status, own: mine ? own : undefined }) as unknown as KeyBoardEntry

describe('KeyOverdueBanner', () => {
  it('asks the viewer to return their own overdue key', () => {
    const onReturn = vi.fn()
    render(<KeyOverdueBanner entries={[entry('overdue', true)]} disabled={false} onReturn={onReturn} />)
    expect(screen.getByText('คุณมีกุญแจ E-Sport เลยเวลาคืน')).toBeInTheDocument()
    expect(screen.getByText('กำหนดคืน 12:00')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'คืนกุญแจ E-Sport ที่เลยเวลา' }))
    expect(onReturn).toHaveBeenCalledWith({ type: 'return', ...own })
  })

  it('stays hidden for other borrowers and keys that are not overdue', () => {
    const { container } = render(<KeyOverdueBanner entries={[entry('overdue', false), entry('taken', true)]} disabled={false} onReturn={vi.fn()} />)
    expect(container).toBeEmptyDOMElement()
  })
})

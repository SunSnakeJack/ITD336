import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { KeyBoardEntry } from '../hooks/useKeyBoard'
import { KeyEntryActions } from './KeyEntryActions'

const entry = (patch: Partial<KeyBoardEntry>) => ({
  room: { code: '401' }, status: 'overdue', requestPath: '/keys/rooms/a/request', needsSignIn: false, ...patch,
}) as KeyBoardEntry
const show = (value: KeyBoardEntry) => render(<MemoryRouter>
  <KeyEntryActions entry={value} onAction={vi.fn()} onLogin={vi.fn()} />
</MemoryRouter>)

describe('KeyEntryActions', () => {
  it('offers the next slot of an overdue key', () => {
    show(entry({}))
    expect(screen.getByRole('link', { name: 'จองช่วงถัดไป กุญแจ 401' })).toBeTruthy()
  })
  it('keeps the usual button for a key that is taken and not overdue', () => {
    show(entry({ status: 'taken' }))
    expect(screen.getByRole('link', { name: 'เบิกกุญแจ 401' }).textContent).toBe('เบิก')
  })
})

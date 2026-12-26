import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RoomSummaryCard } from './RoomSummaryCard'

describe('RoomSummaryCard', () => {
  it('opens the details under the whole card and reports the state', () => {
    render(<RoomSummaryCard alt="room" heading="ห้อง" conditions="เปิด" equipment={['Smart TV']} />)
    const toggle = screen.getByRole('button', { name: 'ดูรายละเอียด' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const details = document.getElementById(toggle.getAttribute('aria-controls')!)!
    expect(details.parentElement?.tagName).toBe('ARTICLE')
    expect(details).toHaveTextContent('อุปกรณ์: Smart TV')
  })
})

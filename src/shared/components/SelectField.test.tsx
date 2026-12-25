import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SelectField } from './SelectField'

const options = ['a', 'b', 'c'].map(value => ({ value, label: value.toUpperCase() }))

describe('SelectField keyboard use', () => {
  it('opens on the selected option, moves with the arrows and returns focus on Escape', () => {
    const scroll = vi.fn()
    Element.prototype.scrollIntoView = scroll
    render(<SelectField label="สถานะ" value="b" placeholder="-" options={options} onChange={vi.fn()} />)
    const trigger = screen.getByRole('button', { name: 'สถานะ B' })
    fireEvent.keyDown(trigger, { key: 'ArrowDown' })
    expect(screen.getByRole('option', { name: 'B' })).toHaveFocus()
    expect(scroll).toHaveBeenCalledWith({ block: 'nearest' })
    fireEvent.keyDown(screen.getByRole('option', { name: 'B' }), { key: 'ArrowDown' })
    expect(screen.getByRole('option', { name: 'C' })).toHaveFocus()
    fireEvent.keyDown(screen.getByRole('option', { name: 'C' }), { key: 'Escape' })
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })
})

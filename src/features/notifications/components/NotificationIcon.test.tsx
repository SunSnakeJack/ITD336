import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { NotificationIcon } from './NotificationIcon'

describe('NotificationIcon', () => {
  it.each(['BOOKING_START_TIME', 'KEY_REQUEST_START_TIME'])('shows the bell for %s', type => {
    const { container } = render(<NotificationIcon type={type} />)
    expect(container.querySelector('[data-tone="due"] svg')).not.toBeNull()
  })

  it.each(['KEY_REQUEST_RETURNED', 'KEY_RETURNED', 'KEY_RETURN_VERIFIED', 'KEY_REQUEST_IN_USE'])('shows the green check for %s', type => {
    const { container } = render(<NotificationIcon type={type} />)
    expect(container.querySelector('[data-tone="approved"] svg')).not.toBeNull()
  })
})

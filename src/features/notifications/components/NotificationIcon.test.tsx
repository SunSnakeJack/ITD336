import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { NotificationIcon } from './NotificationIcon'

describe('NotificationIcon', () => {
  it.each(['BOOKING_START_TIME', 'KEY_REQUEST_START_TIME'])('shows the bell for %s', type => {
    const { container } = render(<NotificationIcon type={type} />)
    expect(container.querySelector('[data-tone="due"] svg')).not.toBeNull()
  })
})

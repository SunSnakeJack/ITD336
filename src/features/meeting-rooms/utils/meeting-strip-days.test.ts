import { describe, expect, it } from 'vitest'
import { meetingStripDays } from './meeting-strip-days'

// 2026-12-26 is a Saturday.
describe('meetingStripDays', () => {
  it('lists a closed Saturday between open days', () => {
    expect(meetingStripDays('2026-12-24', ['2026-12-24', '2026-12-25', '2026-12-27'])).toEqual([
      { date: '2026-12-24', closed: false }, { date: '2026-12-25', closed: false },
      { date: '2026-12-26', closed: true }, { date: '2026-12-27', closed: false },
    ])
  })
  it('keeps an opened Saturday selectable', () => {
    expect(meetingStripDays('2026-12-25', ['2026-12-25', '2026-12-26']).at(-1))
      .toEqual({ date: '2026-12-26', closed: false })
  })
  it('shows today as closed when it is a Saturday that is not open', () => {
    expect(meetingStripDays('2026-12-26', ['2026-12-27'])[0]).toEqual({ date: '2026-12-26', closed: true })
  })
})

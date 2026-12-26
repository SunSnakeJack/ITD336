import { describe, expect, it } from 'vitest'
import { groupByDay } from './notification-days'

describe('groupByDay', () => {
  it('uses Bangkok days with today and yesterday named', () => {
    const rows = ['2026-12-25T01:00:00+07:00', '2026-12-24T23:59:00+07:00', '2026-12-24T08:00:00+07:00', '2026-12-20T08:00:00+07:00']
      .map(created_at => ({ created_at }))
    const groups = groupByDay(rows, new Date('2026-12-25T09:00:00+07:00'))
    expect(groups.map(group => [group.label, group.items.length])).toEqual([['วันนี้', 1], ['เมื่อวาน', 2], ['20 ธ.ค.', 1]])
  })
})

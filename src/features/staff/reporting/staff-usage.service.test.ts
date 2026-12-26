import { afterEach, describe, expect, it, vi } from 'vitest'
import { supabase } from '../../../lib/supabase/client'
import { getStaffUsageHistory } from './staff-usage.service'

const record = (id: number) => ({ transaction_id: `booking:${id}`, source: 'BOOKING', starts_at: '2026-01-01T00:00:00Z' })

/** A server that returns at most `cap` rows per request, like PostgREST's max-rows. */
function serve(total: number, cap: number) {
  const range = vi.fn(async (from: number, to: number) => ({
    data: Array.from({ length: total }, (_, index) => record(index)).slice(from, Math.min(to + 1, from + cap)),
    error: null, count: total,
  }))
  vi.spyOn(supabase, 'rpc').mockReturnValue({ range } as never)
  return range
}

describe('getStaffUsageHistory', () => {
  afterEach(() => { vi.restoreAllMocks() })

  it('reads every page so old days are not cut off by the row limit', async () => {
    const range = serve(2500, 1000)
    const rows = await getStaffUsageHistory()
    expect(rows).toHaveLength(2500)
    expect(new Set(rows.map(row => row.transactionId)).size).toBe(2500)
    expect(range).toHaveBeenCalledTimes(3)
  })

  it('still reads everything when the server caps lower than a page', async () => {
    serve(250, 100)
    expect(await getStaffUsageHistory()).toHaveLength(250)
  })

  it('asks once for an empty history', async () => {
    const range = serve(0, 1000)
    expect(await getStaffUsageHistory()).toEqual([])
    expect(range).toHaveBeenCalledTimes(1)
  })
})

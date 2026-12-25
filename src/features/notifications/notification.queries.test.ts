import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getNotificationPage, getUnreadNotificationCount } from './notification.queries'

const { builder, from } = vi.hoisted(() => {
  const builder: Record<string, ReturnType<typeof vi.fn>> & { result?: unknown } = {} as never
  const from = vi.fn(() => builder)
  return { builder, from }
})
vi.mock('../../lib/supabase/client', () => ({ supabase: { from }, execute: vi.fn() }))

describe('notification queries', () => {
  beforeEach(() => {
    for (const name of ['select', 'is', 'order', 'range']) builder[name] = vi.fn(() => builder)
    Object.assign(builder, { then: (resolve: (value: unknown) => void) => resolve({ data: [], error: null, count: 146 }) })
  })
  it('counts unread notifications with a head request', async () => {
    await expect(getUnreadNotificationCount()).resolves.toBe(146)
    expect(builder.select).toHaveBeenCalledWith('id', { count: 'exact', head: true })
    expect(builder.is).toHaveBeenCalledWith('read_at', null)
  })
  it('loads only the requested number of rows', async () => {
    await expect(getNotificationPage('all', 40)).resolves.toEqual({ items: [], total: 146 })
    expect(builder.range).toHaveBeenCalledWith(0, 39)
    expect(builder.is).not.toHaveBeenCalled()
    await getNotificationPage('unread', 20)
    expect(builder.is).toHaveBeenCalledWith('read_at', null)
  })
})

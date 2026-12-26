import { describe, expect, it, vi } from 'vitest'

const invoke = vi.hoisted(() => vi.fn())
vi.mock('../../lib/supabase/client', () => ({ supabase: { functions: { invoke } } }))
const { createTestAccount } = await import('./staff-test-account.service')

const input = { email: 'uitest.a@northbkk.ac.th', fullName: 'uitest.a', password: 'a-long-password', roleCodes: ['STUDENT'], days: 7 }
const failure = (status: number, body: unknown) => ({ data: null, error: { context: { status, json: async () => body } } })

describe('createTestAccount', () => {
  it('returns the expiry', async () => {
    invoke.mockResolvedValueOnce({ data: { userId: 'u', expiresAt: '2026-01-08T00:00:00Z' }, error: null })
    await expect(createTestAccount(input)).resolves.toEqual({ userId: 'u', expiresAt: '2026-01-08T00:00:00Z' })
    expect(invoke).toHaveBeenCalledWith('admin-test-account', { body: input })
  })
  it('translates a server code', async () => {
    invoke.mockResolvedValueOnce(failure(409, { error: 'EMAIL_ALREADY_REGISTERED' }))
    await expect(createTestAccount(input)).rejects.toThrow('อีเมลนี้มีบัญชีในระบบแล้ว')
  })
  it.each([failure(404, { code: 'NOT_FOUND' }), { data: null, error: new TypeError('Failed to fetch') }])(
    'says the service is unavailable when the function is not there', async response => {
      invoke.mockResolvedValueOnce(response)
      await expect(createTestAccount(input)).rejects.toThrow('ยังไม่พร้อมใช้งาน')
    })
})

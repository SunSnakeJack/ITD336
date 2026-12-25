import { describe, expect, it } from 'vitest'
import { parseTestAccountRequest } from './core'

const base = { email: ' UITest.one@northbkk.ac.th ', fullName: 'ทดลอง', password: 'a-long-password', roleCodes: ['staff'], days: 7 }

describe('parseTestAccountRequest', () => {
  it('normalises a valid request', () => {
    expect(parseTestAccountRequest(base)).toEqual({ value: {
      email: 'uitest.one@northbkk.ac.th', fullName: 'ทดลอง', password: 'a-long-password', roleCodes: ['STAFF'], days: 7, weak: false,
    } })
  })
  it('allows a short password only for student or teacher, for one day', () => {
    const weak = { ...base, password: '123456', roleCodes: ['STUDENT'], days: 1 }
    expect(parseTestAccountRequest(weak)).toHaveProperty('value.weak', true)
    expect(parseTestAccountRequest({ ...weak, roleCodes: ['STAFF'] })).toEqual({ error: 'WEAK_PASSWORD_ROLE' })
    expect(parseTestAccountRequest({ ...weak, days: 7 })).toEqual({ error: 'INVALID_EXPIRY' })
  })
  it.each([
    [{ email: 'someone@northbkk.ac.th' }, 'INVALID_TEST_EMAIL'],
    [{ email: 'uitest.a@example.com' }, 'INVALID_TEST_EMAIL'],
    [{ password: '12345' }, 'INVALID_PASSWORD'],
    [{ password: 'ก'.repeat(25) }, 'INVALID_PASSWORD'],
    [{ roleCodes: ['ADMIN'] }, 'INVALID_ROLE'],
    [{ roleCodes: [] }, 'INVALID_ROLE'],
    [{ days: 8 }, 'INVALID_EXPIRY'],
    [{ fullName: ' ' }, 'INVALID_NAME'],
  ])('rejects %o', (patch, error) => {
    expect(parseTestAccountRequest({ ...base, ...patch })).toEqual({ error })
  })
})

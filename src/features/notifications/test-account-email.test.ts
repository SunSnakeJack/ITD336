import { describe, expect, it } from 'vitest'
import { isTestAccountEmail } from '../../../supabase/functions/_shared/test-account-email.ts'

describe('isTestAccountEmail', () => {
  it('matches uitest accounts regardless of case and spacing', () => {
    expect(isTestAccountEmail('uitest.student@northbkk.ac.th')).toBe(true)
    expect(isTestAccountEmail(' UITest.Teacher-2@NorthBKK.ac.th ')).toBe(true)
  })
  it('leaves every other address alone', () => {
    for (const email of ['uitest@northbkk.ac.th', 'somchai.uitest.a@northbkk.ac.th', 'uitest.a@gmail.com',
      'uitest.a@northbkk.ac.th.example.com', 'student@northbkk.ac.th', '', null, undefined]) {
      expect(isTestAccountEmail(email)).toBe(false)
    }
  })
})

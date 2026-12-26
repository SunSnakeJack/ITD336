export const WEAK_BELOW = 12
export const MIN_PASSWORD = 6
export const MAX_PASSWORD = 72
export const TEST_EMAIL = /^uitest\.[a-z0-9._-]+@northbkk\.ac\.th$/
const WEAK_ROLES = ['STUDENT', 'TEACHER']

export interface TestAccountRequest {
  email: string
  fullName: string
  password: string
  roleCodes: string[]
  days: number
  weak: boolean
}

export type ParseResult = { value: TestAccountRequest } | { error: string }

export const isWeakPassword = (password: string) => password.length < WEAK_BELOW

export function parseTestAccountRequest(body: unknown): ParseResult {
  const input = (body ?? {}) as Record<string, unknown>
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : ''
  const fullName = typeof input.fullName === 'string' ? input.fullName.trim() : ''
  const password = typeof input.password === 'string' ? input.password : ''
  const roleCodes = Array.isArray(input.roleCodes)
    ? [...new Set(input.roleCodes.map((code) => String(code).trim().toUpperCase()).filter(Boolean))]
    : []
  const days = typeof input.days === 'number' ? input.days : 0

  if (!TEST_EMAIL.test(email)) return { error: 'INVALID_TEST_EMAIL' }
  if (!fullName || fullName.length > 120) return { error: 'INVALID_NAME' }
  // bcrypt only reads the first 72 bytes.
  if (password.length < MIN_PASSWORD || new TextEncoder().encode(password).length > MAX_PASSWORD) {
    return { error: 'INVALID_PASSWORD' }
  }
  const weak = isWeakPassword(password)
  if (!roleCodes.length || roleCodes.includes('ADMIN') || roleCodes.includes('PRIORITY_USER')) {
    return { error: 'INVALID_ROLE' }
  }
  if (weak && roleCodes.some((code) => !WEAK_ROLES.includes(code))) return { error: 'WEAK_PASSWORD_ROLE' }
  if (!Number.isInteger(days) || days < 1 || days > (weak ? 1 : 7)) return { error: 'INVALID_EXPIRY' }
  return { value: { email, fullName, password, roleCodes, days, weak } }
}

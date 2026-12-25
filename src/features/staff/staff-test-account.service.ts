import { supabase } from '../../lib/supabase/client'

export interface TestAccountInput { email: string; fullName: string; password: string; roleCodes: string[]; days: number }

export const testAccountMessages: Record<string, string> = {
  INVALID_TEST_EMAIL: 'ชื่อบัญชีต้องขึ้นต้น uitest. และลงท้าย @northbkk.ac.th',
  INVALID_NAME: 'ชื่อบัญชียาวเกินไป',
  INVALID_PASSWORD: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัว และไม่ยาวเกินไป',
  INVALID_ROLE: 'บทบาทนี้ใช้กับบัญชีทดลองไม่ได้',
  WEAK_PASSWORD_ROLE: 'รหัสสั้นกว่า 12 ตัว ใช้ได้เฉพาะบทบาท Student หรือ Teacher',
  INVALID_EXPIRY: 'อายุบัญชีไม่ถูกต้อง',
  INVALID_TEST_ACCOUNT: 'ข้อมูลบัญชีทดลองไม่ถูกต้อง',
  PASSWORD_REJECTED: 'ระบบไม่รับรหัสผ่านนี้ กรุณาใช้รหัสที่ยาวขึ้น',
  EMAIL_ALREADY_REGISTERED: 'อีเมลนี้มีบัญชีในระบบแล้ว',
  EMAIL_ALREADY_PREASSIGNED: 'อีเมลนี้อยู่ในรายชื่อที่กำหนดสิทธิ์ล่วงหน้าแล้ว',
  TEST_ACCOUNT_ROLE_FORBIDDEN: 'บทบาทนี้ใช้กับบัญชีทดลองไม่ได้',
  CLEANUP_REQUIRED: 'สร้างไม่สำเร็จและลบบัญชีค้างไม่ได้ กรุณาตรวจรายชื่อผู้ใช้',
  FORBIDDEN: 'บัญชีนี้ไม่มีสิทธิ์สร้างบัญชีทดลอง',
  AUTHENTICATION_REQUIRED: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่',
}
const UNAVAILABLE = 'บริการบัญชีทดลองยังไม่พร้อมใช้งาน'

export async function createTestAccount(input: TestAccountInput) {
  const { data, error } = await supabase.functions.invoke('admin-test-account', { body: input })
  if (!error) return data as { userId: string; expiresAt: string }
  const context = (error as { context?: { status?: number; json?: () => Promise<unknown> } }).context
  const body = await context?.json?.().catch(() => null) as { error?: string } | null | undefined
  const known = body?.error ? testAccountMessages[body.error] : undefined
  if (known) throw new Error(known)
  // No response at all, or no such function: it has not been deployed.
  if (!context?.status || context.status === 404) throw new Error(UNAVAILABLE)
  throw new Error('ไม่สามารถสร้างบัญชีทดลองได้ กรุณาลองใหม่')
}

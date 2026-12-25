import { createClient } from 'npm:@supabase/supabase-js@2.119.2'
import { parseTestAccountRequest } from './core.ts'

const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } })

// The request body carries a password: never log it or return it.
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (req.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED' }, 405)
  const url = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  if (!url || !serviceKey || !anonKey) return json({ error: 'FUNCTION_CONFIGURATION_MISSING' }, 503)

  const authorization = req.headers.get('authorization') ?? ''
  const db = createClient(url, serviceKey, { auth: { persistSession: false } })
  const { data: { user: actor } } = await db.auth.getUser(authorization.replace(/^Bearer\s+/i, ''))
  if (!actor) return json({ error: 'AUTHENTICATION_REQUIRED' }, 401)
  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  })
  const { data: isAdmin, error: roleError } = await caller.rpc('has_role', { p_role: 'ADMIN' })
  if (roleError) return json({ error: 'AUTHORIZATION_CHECK_FAILED' }, 503)
  if (isAdmin !== true) return json({ error: 'FORBIDDEN' }, 403)

  const parsed = parseTestAccountRequest(await req.json().catch(() => null))
  if ('error' in parsed) return json({ error: parsed.error }, 400)
  const { email, fullName, password, roleCodes, days, weak } = parsed.value

  const { data: created, error: createError } = await db.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: fullName },
  })
  if (createError || !created.user) {
    const code = createError?.code
    if (code === 'email_exists' || code === 'user_already_exists') return json({ error: 'EMAIL_ALREADY_REGISTERED' }, 409)
    if (code === 'weak_password') return json({ error: 'PASSWORD_REJECTED' }, 400)
    console.error('admin-test-account create failed', { code })
    return json({ error: 'CREATE_FAILED' }, 500)
  }

  const { data: expiresAt, error: registerError } = await db.rpc('register_test_account', {
    p_user_id: created.user.id, p_actor: actor.id, p_role_codes: roleCodes, p_days: days, p_weak: weak,
  })
  if (registerError) {
    // Do not leave an untracked, non-expiring login behind.
    const { error: cleanupError } = await db.auth.admin.deleteUser(created.user.id)
    console.error('admin-test-account register failed', { code: registerError.code, cleanedUp: !cleanupError })
    if (cleanupError) return json({ error: 'CLEANUP_REQUIRED' }, 500)
    const known = ['INVALID_TEST_ACCOUNT', 'EMAIL_ALREADY_PREASSIGNED', 'INVALID_TEST_EMAIL', 'TEST_ACCOUNT_ROLE_FORBIDDEN']
    return json({ error: known.includes(registerError.message) ? registerError.message : 'CREATE_FAILED' }, 400)
  }
  return json({ userId: created.user.id, expiresAt })
})

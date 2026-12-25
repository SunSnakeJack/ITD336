import { describe, expect, it } from 'vitest'
import { supabase } from '../lib/supabase/client'
import { takeNetworkAttempts } from './network-guard'

describe('unit test network isolation', () => {
  it('uses the fake Supabase project, not the one in .env', () => {
    expect(import.meta.env.VITE_SUPABASE_URL).toBe('http://supabase.test.invalid')
    expect(import.meta.env.VITE_SUPABASE_ANON_KEY).toBe('test-anon-key')
  })

  it('refuses and records a request even when the client swallows the error', async () => {
    const { error } = await supabase.rpc('get_room_rejection_reason_required' as never)
    expect(error?.message).toContain('Network access is blocked')
    expect(takeNetworkAttempts()).toEqual([
      'fetch http://supabase.test.invalid/rest/v1/rpc/get_room_rejection_reason_required',
    ])
  })
})

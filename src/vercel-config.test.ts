import { describe, expect, it } from 'vitest'

import config from '../vercel.json'

const matches = (source: string, path: string) => new RegExp(`^${source}$`).test(path)

describe('vercel.json caching', () => {
  it('marks only Vite content-hashed assets as immutable', () => {
    expect(config.headers).toHaveLength(1)
    const [rule] = config.headers
    expect(rule.headers).toContainEqual({ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' })
    expect(matches(rule.source, '/assets/index-abc123.js')).toBe(true)
    for (const path of ['/', '/index.html', '/login', '/images/logo-it-key.png']) {
      expect(matches(rule.source, path)).toBe(false)
    }
  })

  it('never serves index.html for a missing asset, which would be cached as immutable', () => {
    const [spa] = config.rewrites
    expect(matches(spa.source, '/assets/index-old.js')).toBe(false)
    for (const path of ['/', '/login', '/keys/rooms/1', '/staff/reports']) {
      expect(matches(spa.source, path)).toBe(true)
    }
  })
})

import { describe, expect, it } from 'vitest'

import assetNotFound from '../api/asset-not-found'
import config from '../vercel.json'

const matches = (source: string, path: string) => new RegExp(`^${source}$`).test(path)
// Vercel checks the filesystem first, so rewrites only ever see paths with no matching file.
const rewriteFor = (path: string) => config.rewrites.find((rule) => matches(rule.source, path))?.destination

describe('vercel.json caching', () => {
  it('marks only /assets/* as immutable', () => {
    expect(config.headers).toHaveLength(1)
    const [rule] = config.headers
    expect(rule.headers).toContainEqual({ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' })
    expect(matches(rule.source, '/assets/index-abc123.js')).toBe(true)
    for (const path of ['/', '/index.html', '/login', '/images/logo-it-key.png']) {
      expect(matches(rule.source, path)).toBe(false)
    }
  })

  it('sends a missing asset to the not-found function, never to index.html', () => {
    for (const path of ['/assets/', '/assets/index-old.js', '/assets/nested/old.webp']) {
      expect(rewriteFor(path)).toBe('/api/asset-not-found')
    }
  })

  it('keeps direct URLs, refreshes and auth redirects on the SPA', () => {
    for (const path of ['/', '/login', '/keys', '/keys/rooms/1', '/meeting-room', '/staff/reports', '/account/profile', '/key-request-action', '/assets']) {
      expect(rewriteFor(path)).toBe('/index.html')
    }
  })

  it('answers a missing asset with an uncacheable 404', () => {
    const response = assetNotFound.fetch()
    expect(response.status).toBe(404)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
  })
})

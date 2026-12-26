// Unit tests must never reach a real server. Code under test often catches network
// errors (supabase-js returns them as `error`), so each attempt is also recorded and
// setup.ts fails the test that made it.
const attempts: string[] = []

export function takeNetworkAttempts() {
  return attempts.splice(0)
}

function refuse(kind: string, target: unknown): never {
  const url = target instanceof Request ? target.url : String(target)
  attempts.push(`${kind} ${url}`)
  throw new TypeError(`Network access is blocked in unit tests: ${kind} ${url}`)
}

export function installNetworkGuard() {
  globalThis.fetch = async (input) => refuse('fetch', input)
  XMLHttpRequest.prototype.open = function (method: string, url: string | URL) {
    refuse(`XHR ${method}`, url)
  }
  globalThis.WebSocket = class {
    constructor(url: string | URL) { refuse('WebSocket', url) }
  } as unknown as typeof WebSocket
}

import '@testing-library/jest-dom/vitest'
import { afterAll, afterEach } from 'vitest'
import { installNetworkGuard, takeNetworkAttempts } from './network-guard'

installNetworkGuard()

function failOnNetworkAttempts() {
  const found = takeNetworkAttempts()
  if (found.length) throw new Error(`Unmocked network request in unit test:\n${found.join('\n')}`)
}
afterEach(failOnNetworkAttempts)
afterAll(failOnNetworkAttempts)

// jsdom does not provide the native dialog methods or focus behavior.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
}

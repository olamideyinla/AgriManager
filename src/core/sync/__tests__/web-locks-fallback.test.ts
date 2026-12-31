import { describe, it, expect, beforeEach } from 'vitest'
import { webLocksFallback } from '../web-locks-fallback'

describe('webLocksFallback', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('acquires the lock when nothing holds it, and releases it after the callback resolves', async () => {
    let gotLock: boolean | null = null
    await webLocksFallback.request('test-lock', { ifAvailable: true }, async (lock) => {
      gotLock = lock !== null
    })
    expect(gotLock).toBe(true)
    expect(localStorage.getItem('agrimanagerx-lock:test-lock')).toBeNull()
  })

  it('skips the callback body (passes null) when another tab holds a fresh lock', async () => {
    localStorage.setItem(
      'agrimanagerx-lock:test-lock',
      JSON.stringify({ holder: 'some-other-tab', acquiredAt: Date.now() }),
    )

    let called = false
    let gotLock: boolean | null = null
    await webLocksFallback.request('test-lock', { ifAvailable: true }, async (lock) => {
      called = true
      gotLock = lock !== null
    })

    expect(called).toBe(true)
    expect(gotLock).toBe(false)
    // The other tab's entry must be left alone — we never held the lock.
    expect(JSON.parse(localStorage.getItem('agrimanagerx-lock:test-lock')!).holder).toBe('some-other-tab')
  })

  it('treats a stale lock (older than the staleness window) as available', async () => {
    localStorage.setItem(
      'agrimanagerx-lock:test-lock',
      JSON.stringify({ holder: 'crashed-tab', acquiredAt: Date.now() - 60_000 }), // 60s old
    )

    let gotLock: boolean | null = null
    await webLocksFallback.request('test-lock', { ifAvailable: true }, async (lock) => {
      gotLock = lock !== null
    })

    expect(gotLock).toBe(true)
  })

  it('releases the lock even if the callback throws', async () => {
    await expect(
      webLocksFallback.request('test-lock', { ifAvailable: true }, async () => {
        throw new Error('boom')
      }),
    ).rejects.toThrow('boom')

    expect(localStorage.getItem('agrimanagerx-lock:test-lock')).toBeNull()
  })

  it('does not clear the lock entry if another tab has since overwritten it', async () => {
    await webLocksFallback.request('test-lock', { ifAvailable: true }, async () => {
      // Simulate another tab stealing the key mid-callback (shouldn't happen under
      // normal operation, but the release must be defensive about it regardless).
      localStorage.setItem(
        'agrimanagerx-lock:test-lock',
        JSON.stringify({ holder: 'another-tab', acquiredAt: Date.now() }),
      )
    })

    expect(JSON.parse(localStorage.getItem('agrimanagerx-lock:test-lock')!).holder).toBe('another-tab')
  })
})

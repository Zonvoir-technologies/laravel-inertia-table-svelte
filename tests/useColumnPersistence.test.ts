import { flushSync } from 'svelte';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useColumnPersistence } from '../src/hooks/useColumnPersistence.svelte';
import { mountHook } from './hooks/runeBox.svelte';

describe('useColumnPersistence', () => {
  let originalFetch: typeof globalThis.fetch;

  beforeEach(() => {
    originalFetch = globalThis.fetch;
    vi.useFakeTimers();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.useRealTimers();
  });

  it('flushes a delayed save and reports server errors on unmount', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    const onError = vi.fn();
    const { result, unmount } = mountHook(() =>
      useColumnPersistence({ tableName: 'users', onError }),
    );
    flushSync();
    const saved = result.persistColumnOrder(['email', 'name']);
    unmount();
    expect(await saved).toBe(false);
    expect(onError).toHaveBeenCalledWith(expect.stringContaining('500'));
  });

  it('persists column order to the endpoint with debounce', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    globalThis.fetch = fetchMock;

    const { result, unmount } = mountHook(() =>
      useColumnPersistence({
        tableName: 'users-table',
        endpoint: '/zonvoir-table/preferences',
        debounceMs: 100,
      }),
    );

    const promise = result.persistColumnOrder(['name', 'email', 'status']);
    expect(result.isSaving).toBe(false);

    vi.advanceTimersByTime(100);
    const res = await promise;

    expect(res).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      '/zonvoir-table/preferences',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          table: 'users-table',
          columns: ['name', 'email', 'status'],
        }),
      }),
    );
    unmount();
  });

  it('debounces rapid persistence calls', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    globalThis.fetch = fetchMock;

    const { result, unmount } = mountHook(() =>
      useColumnPersistence({
        tableName: 'orders-table',
        debounceMs: 200,
      }),
    );

    void result.persistColumnOrder(['id', 'amount']);
    vi.advanceTimersByTime(100);
    const promise2 = result.persistColumnOrder(['amount', 'id', 'date']);

    vi.advanceTimersByTime(200);
    await promise2;

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      '/zonvoir-table/preferences',
      expect.objectContaining({
        body: JSON.stringify({
          table: 'orders-table',
          columns: ['amount', 'id', 'date'],
        }),
      }),
    );
    unmount();
  });

  it('resets column preferences using delete request', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    globalThis.fetch = fetchMock;

    const { result, unmount } = mountHook(() =>
      useColumnPersistence({
        tableName: 'users-table',
        resetEndpoint: '/zonvoir-table/preferences/reset',
      }),
    );

    const res = await result.resetColumnOrder();

    expect(res).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      '/zonvoir-table/preferences/reset',
      expect.objectContaining({
        method: 'DELETE',
        body: JSON.stringify({
          table: 'users-table',
        }),
      }),
    );
    unmount();
  });
});

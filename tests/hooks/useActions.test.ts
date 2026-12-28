import { router } from '@inertiajs/svelte';
import { vi } from 'vitest';
import { useActions } from '../../src/hooks/useActions.svelte';
import { normalizeTable } from '../../src/helpers/normalizeTable';
import type { TableAction, TableResource } from '../../src/types/table';
import { installTableTestHooks } from '../tableTestUtils';
import { mountHook } from './runeBox.svelte';

installTableTestHooks();

const table: TableResource = {
  name: 'Users',
  rowSelectionKey: 'uuid',
  columns: [{ attribute: 'name', label: 'Name' }],
  rows: [
    { uuid: 'a', name: 'Ada' },
    { uuid: 'b', name: 'Grace', _selectable: false },
  ],
  meta: { table: 'UsersTable' },
};

describe('useActions', () => {
  it('keeps custom actions loading and completes once', () => {
    const onCustomAction = vi.fn();
    const onExecuted = vi.fn();
    const { result, unmount } = mountHook(() => useActions(table, { onCustomAction, onExecuted }));
    const action: TableAction = { key: 'preview', type: 'custom', label: 'Preview' };

    result.performAction(action, ['a']);
    expect(onCustomAction).toHaveBeenCalledWith(action, ['a'], expect.any(Function), {
      selectionMode: 'page',
    });
    expect(result.isPerformingAction).toBe(true);
    expect(onExecuted).not.toHaveBeenCalled();
    expect(router.visit).not.toHaveBeenCalled();

    onCustomAction.mock.calls[0][2]();
    onCustomAction.mock.calls[0][2]();
    expect(result.isPerformingAction).toBe(false);
    expect(onExecuted).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('finishes custom actions when an async handler rejects', async () => {
    const onExecuted = vi.fn();
    const { result, unmount } = mountHook(() =>
      useActions(table, {
        onCustomAction: async () => Promise.reject(new Error('Request failed')),
        onExecuted,
      }),
    );
    const action: TableAction = { key: 'preview', type: 'custom', label: 'Preview' };

    result.performAction(action, ['a'], 'all');
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(result.isPerformingAction).toBe(false);
    expect(onExecuted).toHaveBeenCalledOnce();
    unmount();
  });

  it('selects selectable rows and clears internal selection', () => {
    const { result, unmount } = mountHook(() => useActions(table));

    result.toggleItem('a');
    expect(result.selectedItems).toEqual(['a']);
    expect(result.allItemsAreSelected).toBe(true);

    result.toggleItem('*');
    expect(result.selectedItems).toEqual([]);

    result.toggleItem('*');
    result.clearSelection();
    expect(result.selectedItems).toEqual([]);
    unmount();
  });

  it('uses supplied selection state without mutating it', () => {
    const selected = ['a'];
    const { result, unmount } = mountHook(() =>
      useActions(table, { selectedKeys: selected, selectionMode: 'all' }),
    );

    result.toggleItem('b');
    result.clearSelection();
    expect(selected).toEqual(['a']);

    result.performAction({
      key: 'archive',
      label: 'Archive',
      type: 'action',
      endpoint: '/archive',
    });
    expect(router.visit).toHaveBeenCalledWith(
      '/archive',
      expect.objectContaining({
        data: expect.objectContaining({ keys: ['a'], selectionMode: 'all' }),
      }),
    );
    unmount();
  });

  it('dispatches custom, external-url, and endpoint actions', () => {
    const onExecuted = vi.fn();
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    const { result, unmount } = mountHook(() => useActions(table, { onExecuted }));
    const custom: TableAction = { key: 'custom', label: 'Custom', type: 'custom' };

    result.performAction(custom);
    result.performAction({
      key: 'external',
      label: 'External',
      type: 'link',
      url: { url: 'https://example.test', target: '_blank' },
    });
    result.performAction(
      { key: 'post', label: 'Post', type: 'action', endpoint: '/action', data: { source: 'test' } },
      ['a'],
    );

    expect(onExecuted).toHaveBeenCalledWith({ action: custom });
    expect(open).toHaveBeenCalledWith('https://example.test', '_blank', 'noopener,noreferrer');
    expect(router.visit).toHaveBeenCalledWith(
      '/action',
      expect.objectContaining({
        method: 'post',
        data: expect.objectContaining({ table: 'UsersTable', keys: ['a'] }),
      }),
    );
    const options = vi.mocked(router.visit).mock.calls[0][1] as { onFinish: () => void };
    options.onFinish();
    expect(result.loadingAction).toBeNull();
    unmount();
  });
});

describe('useActions remaining branches', () => {
  it('handles unavailable tables, valid definitions, missing selection keys, and non-selectable row keys', () => {
    const unavailable = mountHook(() => useActions(undefined));
    unavailable.result.toggleItem('*');
    expect(unavailable.result.selectedItems).toEqual([]);
    unavailable.result.performAction({
      key: 'run',
      label: 'Run',
      type: 'action',
      endpoint: '/run',
    });
    expect(router.visit).not.toHaveBeenCalled();
    unavailable.unmount();

    const normalized = mountHook(() => useActions(normalizeTable(table)));
    normalized.result.toggleItem('*');
    expect(normalized.result.selectedItems).toEqual(['a']);
    normalized.unmount();

    const numericKeys = mountHook(() =>
      useActions({
        ...table,
        rowSelectionKey: 'id',
        rows: [{ id: 1 }, { id: 'two' }, { id: null }, { id: 4, _selectable: false }],
      }),
    );
    numericKeys.result.toggleItem('*');
    expect(numericKeys.result.selectedItems).toEqual([1, 'two']);
    numericKeys.unmount();

    const noKey = mountHook(() => useActions({ ...normalizeTable(table), rowSelectionKey: '' }));
    noKey.result.toggleItem('*');
    expect(noKey.result.selectedItems).toEqual([]);
    noKey.unmount();

    const actions = mountHook(() => useActions(table));
    actions.result.toggleItem('a');
    actions.result.toggleItem('a');
    expect(actions.result.selectedItems).toEqual([]);
    actions.unmount();
  });

  it('uses same-window URLs with default and explicit visit options', () => {
    const { result, unmount } = mountHook(() => useActions(table));

    result.performAction({ key: 'show', label: 'Show', type: 'link', url: { url: '/users/a' } });
    result.performAction({
      key: 'edit',
      label: 'Edit',
      type: 'link',
      url: { url: '/users/a/edit', method: 'put', preserveScroll: false, preserveState: true },
    });

    expect(router.visit).toHaveBeenNthCalledWith(1, '/users/a', {
      method: 'get',
      preserveScroll: false,
      preserveState: false,
    });
    expect(router.visit).toHaveBeenNthCalledWith(2, '/users/a/edit', {
      method: 'put',
      preserveScroll: false,
      preserveState: true,
    });
    unmount();
  });

  it('executes endpoint-less actions and sends default endpoint payloads', () => {
    const onExecuted = vi.fn();
    const { result, unmount } = mountHook(() => useActions(table, { onExecuted }));
    const noEndpoint: TableAction = { key: 'local', label: 'Local', type: 'action' };
    const customWithEndpoint: TableAction = {
      key: 'custom',
      label: 'Custom',
      type: 'custom',
      endpoint: '/ignored',
    };

    result.performAction(noEndpoint);
    result.performAction(customWithEndpoint);
    expect(onExecuted).toHaveBeenCalledWith({ action: noEndpoint });
    expect(onExecuted).toHaveBeenCalledWith({ action: customWithEndpoint });

    result.performAction({
      key: 'archive',
      label: 'Archive',
      type: 'action',
      endpoint: '/archive',
    });
    expect(result.isPerformingAction).toBe(true);
    expect(router.visit).toHaveBeenCalledWith(
      '/archive',
      expect.objectContaining({
        data: expect.objectContaining({ keys: [], selectionMode: 'page', data: {} }),
      }),
    );
    const visitOptions = vi.mocked(router.visit).mock.calls.at(-1)?.[1] as { onFinish: () => void };
    visitOptions.onFinish();
    expect(result.isPerformingAction).toBe(false);
    expect(onExecuted).toHaveBeenCalledWith({
      action: expect.objectContaining({ key: 'archive' }),
    });
    unmount();
  });
});

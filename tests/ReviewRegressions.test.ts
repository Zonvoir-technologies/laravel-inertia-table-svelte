import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { tick } from 'svelte';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { router } from '@inertiajs/svelte';
import NumberColumn from '../src/components/Column/NumberColumn.svelte';

import TablePagination from '../src/components/TablePagination.svelte';
import TableHeader from '../src/components/TableHeader.svelte';
import TableCell from '../src/components/TableCell.svelte';
import TableActions from '../src/components/TableActions.svelte';
import { Table, type TableRef, type TableResource, type TableRowKey } from '../src/index.js';
import { formatDateValue } from '../src/helpers/formatDateValue.js';
import { normalizeTable } from '../src/helpers/normalizeTable.js';
import { isValidFilter } from '../src/hooks/useTableFilters.svelte.js';
import { useKanban } from '../src/hooks/useKanban.svelte.js';
import { defaultTableConfiguration } from '../src/config/tableConfig.svelte.js';
import { makeTableColumn as createColumn, installTableTestHooks } from './tableTestUtils.js';
import { mountHook } from './hooks/runeBox.svelte.js';
import TableSubcomponentHost from './TableSubcomponentHost.svelte';
import type { KanbanPayload } from '../src/types/table.js';

installTableTestHooks();

describe('Code review regressions', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.history.pushState({}, '', '/items');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('C1: NumberColumn defaults decimalSeparator to a period when omitted', () => {
    const column = createColumn({ attribute: 'price', type: 'number', meta: {} });
    const { rerender } = render(NumberColumn, { props: { column, row: { id: 1, price: 1234.5 } } });
    expect(screen.getByText('1234.5')).toBeInTheDocument();

    const fixedCol = createColumn({ attribute: 'price', type: 'number', meta: { precision: 2 } });
    rerender({ column: fixedCol, row: { id: 1, price: 99.99 } });
    expect(screen.getByText('99.99')).toBeInTheDocument();
  });

  it('H1: keeps typed search draft when a late response arrives', async () => {
    vi.useFakeTimers();
    const visitCallbacks: Array<{ onFinish?: () => void }> = [];
    vi.mocked(router.visit).mockImplementation((_url, options) => {
      (options as { onStart?: () => void })?.onStart?.();
      visitCallbacks.push((options ?? {}) as { onFinish?: () => void });
    });

    const baseTable = (search: string): TableResource => ({
      name: 'users',
      columns: [{ attribute: 'name', label: 'Name' }],
      rows: [{ id: 1, name: 'Ada' }],
      state: { search },
    });

    const { container, rerender } = render(Table, { props: { table: baseTable('') } });
    const input = container.querySelector<HTMLInputElement>('input[type="search"]')!;

    fireEvent.input(input, { target: { value: 'ad' } });
    vi.advanceTimersByTime(300);
    await tick();

    fireEvent.input(input, { target: { value: 'ada l' } });
    rerender({ table: baseTable('ad') });
    await tick();

    expect(input.value).toBe('ada l');

    visitCallbacks[0]?.onFinish?.();
    await tick();
    expect(input.value).toBe('ada l');
  });

  it('discards a search draft after a blocked visit', async () => {
    vi.useFakeTimers();
    vi.mocked(router.visit).mockImplementationOnce(() => {});
    const table: TableResource = {
      name: 'users',
      columns: [{ attribute: 'name', label: 'Name' }],
      rows: [{ id: 1, name: 'Ada' }],
    };
    const { container, rerender } = render(Table, { props: { table } });
    const input = container.querySelector<HTMLInputElement>('input[type=search]')!;
    await fireEvent.input(input, { target: { value: 'blocked' } });
    vi.advanceTimersByTime(400);
    await rerender({ table: { ...table, state: { search: 'accepted' } } });
    await tick();
    expect(input.value).toBe('accepted');
  });

  it('retains pending sort when following a stale pagination link', async () => {
    const table: TableResource = {
      name: 'users',
      columns: [{ attribute: 'name', label: 'Name', sortable: true }],
      results: {
        data: [{ id: 1, name: 'Ada' }],
        current_page: 1,
        last_page: 2,
        next_page_url: '/items?users[page]=2',
        links: [
          { label: '1', url: '/items?users[page]=1', active: true, page: 1 },
          { label: '2', url: '/items?users[page]=2', active: false, page: 2 },
        ],
      },
    };
    const { component, container } = render(Table, { props: { table } });
    const ref = component as unknown as TableRef;
    vi.mocked(router.visit).mockClear();
    ref.putState({ sort: 'name', direction: 'asc' });
    await tick();
    await fireEvent.click(container.querySelectorAll('[data-test="pagination-button"]')[2]);
    const params = new URL(
      String(vi.mocked(router.visit).mock.calls.at(-1)?.[0]),
      window.location.origin,
    ).searchParams;
    expect(params.get('users[sort]')).toBe('name');
    expect(params.get('users[page]')).toBe('2');

    // A same-path page-1 link without a page query param should also preserve the pending sort.
    vi.mocked(router.visit).mockClear();
    ref.putState({ sort: 'name', direction: 'desc' });
    await tick();
    ref.getPagination().links[0].url = '/items';
    await fireEvent.click(container.querySelectorAll('[data-test="pagination-button"]')[0]);
    const page1Params = new URL(
      String(vi.mocked(router.visit).mock.calls.at(-1)?.[0]),
      window.location.origin,
    ).searchParams;
    expect(page1Params.get('users[sort]')).toBe('name');
    expect(page1Params.get('users[page]')).toBeNull();
  });

  it('H2: merges putState updates into a single visit', async () => {
    const table: TableResource = {
      name: 'users',
      columns: [
        { attribute: 'name', label: 'Name', sortable: true },
        { attribute: 'email', label: 'Email', toggleable: true },
      ],
      rows: [{ id: 1, name: 'Ada', email: 'ada@example.com' }],
      pagination: true,
    };

    const { component } = render(Table, { props: { table } });
    const ref = component as unknown as TableRef;
    vi.mocked(router.visit).mockClear();

    ref.putState({
      sort: 'name',
      direction: 'asc',
      perPage: 50,
      columns: { email: false },
    });
    await tick();

    expect(router.visit).toHaveBeenCalledTimes(1);
    const url = vi.mocked(router.visit).mock.calls[0][0] as string;
    expect(url).toContain('users%5Bsort%5D=name');
    expect(url).toContain('users%5Bdirection%5D=asc');
    expect(url).toContain('users%5BperPage%5D=50');
    expect(url).toContain('users%5Bcolumns%5D%5B0%5D=email');
  });

  it('H4: failed kanban move does not roll back a concurrent successful move', async () => {
    const payload: KanbanPayload = {
      table: 'TasksTable',
      name: 'tasks',
      groupBy: 'status',
      capabilities: { move: true, reorderCards: true, reorderColumns: true },
      state: { columns: { todo: 1, done: 1 } },
      queryString: { view: 'tasks[view]', columns: 'tasks[kanban][columns]' },
      endpoints: { move: '/zonvoir-table/kanban/move', reorder: '/zonvoir-table/kanban/reorder' },
      columns: [
        {
          key: 'todo',
          value: 'todo',
          label: 'To Do',
          metric: 2,
          pagination: { page: 1, perPage: 10, lastPage: 1, hasMore: false },
          cards: [
            { id: 1, title: 'One', group: 'todo' },
            { id: 2, title: 'Two', group: 'todo' },
          ],
        },
        {
          key: 'done',
          value: 'done',
          label: 'Done',
          metric: 0,
          pagination: { page: 1, perPage: 10, lastPage: 1, hasMore: false },
          cards: [],
        },
      ],
    };

    let rejectFirst!: (res: Response) => void;
    let resolveSecond!: (res: Response) => void;
    vi.spyOn(globalThis, 'fetch')
      .mockImplementationOnce(
        () =>
          new Promise((res) => {
            rejectFirst = res;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((res) => {
            resolveSecond = res;
          }),
      );

    const { result, unmount } = mountHook(() => useKanban(payload));

    const p1 = result.moveCard(1, 'done');
    const p2 = result.moveCard(2, 'done');

    resolveSecond({ ok: true, json: async () => ({ ok: true }) } as Response);
    await p2;

    rejectFirst({ ok: false, status: 500, json: async () => ({ message: 'Boom' }) } as Response);
    await p1;

    expect(result.columns[0].cards.map((c) => c.id)).toEqual([1]);
    expect(result.columns[1].cards.map((c) => c.id)).toEqual([2]);
    expect(result.columns[0].metric).toBe(1);
    expect(result.columns[1].metric).toBe(1);
    unmount();
  });

  it('H5 & M1: export reports fetch errors and rejects cross-origin endpoints', async () => {
    const onError = vi.fn();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 500,
      headers: new Headers(),
    } as Response);

    const table: TableResource = {
      name: 'users',
      columns: [{ attribute: 'name', label: 'Name' }],
      rows: [{ id: 1, name: 'Ada' }],
      meta: { table: 'UsersTable', exportEndpoint: '/table/export' },
      exports: [
        { key: 'csv', label: 'CSV', asDownload: true },
        { key: 'evil', label: 'Evil', asDownload: true, endpoint: 'https://evil.example/export' },
      ],
    };

    const { container } = render(Table, { props: { table, onExportError: onError } });
    const exportBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Export'),
    )!;

    // Cross-origin export should not invoke fetch
    await fireEvent.click(exportBtn);
    const items = document.body.querySelectorAll<HTMLElement>('[role="menuitem"]');
    await fireEvent.click(items[1]);
    await tick();
    expect(fetchSpy).not.toHaveBeenCalled();
    onError.mockClear();

    await fireEvent.click(exportBtn);
    await fireEvent.click(document.querySelectorAll('[role=menuitem]')[0]);
    await vi.waitFor(() =>
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({
          export: expect.objectContaining({ key: 'csv' }),
          message: expect.any(String),
        }),
      ),
    );
    expect(
      document.body.querySelector(
        '[role="alertdialog"] [data-icon="heroicons:exclamation-circle"]',
      ),
    ).toBeTruthy();
  });

  it('R9: queued export error does not call onExecuted and shows error icon', async () => {
    const onExecuted = vi.fn();
    const onError = vi.fn();
    vi.mocked(router.visit).mockImplementationOnce((_url, options) => {
      (options as { onError?: (errors: Record<string, string>) => void })?.onError?.({
        export: 'Queue unavailable',
      });
    });

    const table: TableResource = {
      name: 'users',
      columns: [{ attribute: 'name', label: 'Name' }],
      rows: [{ id: 1, name: 'Ada' }],
      meta: { table: 'UsersTable', exportEndpoint: '/table/export' },
      exports: [{ key: 'queued', label: 'Queued', queued: true }],
    };

    const { container } = render(TableSubcomponentHost, {
      props: {
        mode: 'nested-exports',
        tableData: table,
        exportsList: table.exports,
        onExecuted,
        onError,
      },
    });
    const exportBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Export'),
    )!;

    await fireEvent.click(exportBtn);
    await fireEvent.click(document.body.querySelectorAll('[role="menuitem"]')[0]);
    await tick();

    expect(onExecuted).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith({
      export: expect.objectContaining({ key: 'queued' }),
      message: 'Queue unavailable',
    });
    expect(
      document.body.querySelector(
        '[role="alertdialog"] [data-icon="heroicons:exclamation-circle"]',
      ),
    ).toBeTruthy();
  });

  it('H6: lets modified clicks on linked cells and download actions use browser navigation', () => {
    const column = createColumn({ attribute: 'name', label: 'Name' });
    const { container } = render(TableCell, {
      props: {
        column,
        row: { id: 1, name: 'Ada', _column_urls: { name: '/users/1' } },
      },
    });
    const link = container.querySelector('a')!;
    const ctrlEvent = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true });
    link.dispatchEvent(ctrlEvent);
    expect(ctrlEvent.defaultPrevented).toBe(false);
    expect(router.visit).not.toHaveBeenCalled();

    const { container: actionContainer } = render(TableActions, {
      props: {
        actions: [
          { key: 'dl', label: 'Download', type: 'link', url: { url: '/files/1', download: true } },
        ],
      },
    });
    const dlLink = actionContainer.querySelector('a')!;
    const dlEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
    dlLink.dispatchEvent(dlEvent);
    expect(dlEvent.defaultPrevented).toBe(false);
    expect(router.visit).not.toHaveBeenCalled();
  });

  it('prevents modified clicks from bypassing action methods and confirmation', async () => {
    vi.mocked(router.visit).mockClear();
    const { container } = render(TableActions, {
      props: {
        actions: [
          {
            key: 'remove',
            label: 'Remove',
            type: 'link',
            url: { url: '/remove', method: 'delete' },
          },
          {
            key: 'approve',
            label: 'Approve',
            type: 'link',
            confirm: true,
            url: { url: '/approve' },
          },
        ],
      },
    });
    const links = container.querySelectorAll('a');
    await fireEvent.click(links[0], { ctrlKey: true });
    expect(router.visit).toHaveBeenCalledWith(
      '/remove',
      expect.objectContaining({ method: 'delete' }),
    );
    await fireEvent.click(links[1], { metaKey: true });
    expect(document.querySelector('[role=alertdialog]')).toBeTruthy();
    expect(router.visit).toHaveBeenCalledTimes(1);
  });

  it('M5: sets aria-sort on sorted header and labels pagination buttons', () => {
    const col = createColumn({ attribute: 'name', label: 'Name', sortable: true });
    const { container } = render(TableHeader, {
      props: {
        columns: [col],
        sorting: { column: 'name', direction: 'asc' },
        stickyOffsets: {},
        stickySides: {},
        isColumnSticky: () => false,
      },
    });
    expect(container.querySelector('th')?.getAttribute('aria-sort')).toBe('ascending');

    const { container: pagContainer } = render(TablePagination, {
      props: {
        pagination: {
          enabled: true,
          type: 'full',
          perPage: 15,
          defaultPerPage: 15,
          perPageOptions: [15],
          currentPage: 1,
          from: 1,
          to: 15,
          total: 30,
          lastPage: 2,
          links: [],
          nextPageUrl: '/items?page=2',
          previousPageUrl: null,
          nextCursor: null,
          previousCursor: null,
          firstPageUrl: '/items?page=1',
          lastPageUrl: '/items?page=2',
        },
        selectedRows: new Set<TableRowKey>(),
      },
    });
    const buttons = pagContainer.querySelectorAll('button[data-test="pagination-button"]');
    expect(buttons[0].getAttribute('aria-label')).toBe('First page');
    expect(buttons[1].getAttribute('aria-label')).toBe('Previous page');
    expect(buttons[2].getAttribute('aria-label')).toBe('Next page');
    expect(buttons[3].getAttribute('aria-label')).toBe('Last page');
  });

  it('M9: formatDateValue falls back safely on invalid timezone', () => {
    const column = createColumn({
      attribute: 'created_at',
      type: 'datetime',
      meta: { timezone: 'Invalid/Zone' },
    });
    expect(formatDateValue(column, '2025-06-05T12:00:00Z', false)).toBe('2025-06-05T12:00:00Z');
  });

  it('L7 & N1: respects pagination.enabled false, validates datetime filters, and fixes rounded-md', () => {
    const normalized = normalizeTable({
      columns: [],
      results: { data: [], current_page: 1, per_page: 15 },
      pagination: { enabled: false },
    });
    expect(normalized.pagination.enabled).toBe(false);

    const def = {
      key: 'created_at',
      label: 'Created',
      type: 'datetime' as const,
      comparators: [{ key: 'equals', label: 'Equals', minValues: 1, maxValues: 1 }],
    };
    expect(isValidFilter(def, { comparator: 'equals', value: '2025-06-05T14:30:00Z' })).toBe(true);
    expect(isValidFilter(def, { comparator: 'equals', value: 'not-a-date' })).toBe(false);

    expect(defaultTableConfiguration.classes.root).toContain('rounded-md');
    expect(defaultTableConfiguration.classes.root).not.toContain('rounder-md');
  });
});

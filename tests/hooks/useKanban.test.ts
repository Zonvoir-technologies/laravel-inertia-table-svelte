import { flushSync } from 'svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useKanban } from '../../src/hooks/useKanban.svelte';
import type { KanbanPayload, TableColumn } from '../../src/types/table';
import { createRuneBox, mountHook } from './runeBox.svelte';

describe('useKanban hook', () => {
  const createSamplePayload = (): KanbanPayload => ({
    table: 'App\\Tables\\TasksTable',
    name: 'tasks',
    groupBy: 'status',
    capabilities: {
      move: true,
      reorderCards: true,
      reorderColumns: true,
    },
    state: {
      columns: { todo: 1, done: 1 },
    },
    queryString: {
      view: 'tasks[view]',
      columns: 'tasks[kanban][columns]',
    },
    endpoints: {
      move: '/zonvoir-table/kanban/move',
      reorder: '/zonvoir-table/kanban/reorder',
    },
    columns: [
      {
        key: 'todo',
        value: 'todo',
        label: 'To Do',
        meta: { color: 'blue' },
        metric: 8,
        pagination: { page: 1, perPage: 10, lastPage: 2, hasMore: true },
        cards: [
          {
            id: 1,
            title: 'Task 1',
            description: 'First task',
            group: 'todo',
            order: 1,
            allowed: { destinations: ['done'], reorder: true },
          },
          {
            id: 2,
            title: 'Task 2',
            description: 'Second task',
            group: 'todo',
            order: 2,
            allowed: { destinations: ['done'], reorder: true },
          },
        ],
      },
      {
        key: 'done',
        value: 'done',
        label: 'Done',
        meta: {},
        metric: 5,
        pagination: { page: 1, perPage: 10, lastPage: 1, hasMore: false },
        cards: [
          {
            id: 3,
            title: 'Task 3',
            description: 'Finished task',
            group: 'done',
            order: 1,
            allowed: { destinations: ['todo'], reorder: true },
          },
        ],
      },
    ],
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('initializes columns from payload', () => {
    const payload = createSamplePayload();
    const { result, unmount } = mountHook(() => useKanban(payload));

    expect(result.columns).toHaveLength(2);
    expect(result.columns[0].label).toBe('To Do');
    expect(result.columns[0].cards).toHaveLength(2);
    expect(result.columns[1].cards).toHaveLength(1);
    expect(result.canMove).toBe(true);
    expect(result.canReorderCards).toBe(true);
    expect(result.canReorderColumns).toBe(true);
    unmount();
  });

  it('validates allowed destination columns', () => {
    const payload = createSamplePayload();
    const { result, unmount } = mountHook(() => useKanban(payload));

    const card1 = result.columns[0].cards[0];
    expect(result.isValidDestination(card1, 'done')).toBe(true);
    expect(result.isValidDestination(card1, 'todo')).toBe(false);
    expect(result.isValidDestination(card1, 'invalid')).toBe(false);
    unmount();
  });

  it('moves a card between columns optimistically and calls move endpoint', async () => {
    const payload = createSamplePayload();
    const onCardMoved = vi.fn();
    const onStateCommitted = vi.fn();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, card: { id: 1, title: 'Task 1', group: 'done' } }),
    } as Response);

    const { result, unmount } = mountHook(() =>
      useKanban(payload, { onCardMoved, onStateCommitted }),
    );

    const movePromise = result.moveCard(1, 'done');
    expect(result.inFlightCardIds.has('1')).toBe(true);

    const res = await movePromise;
    expect(res.success).toBe(true);
    expect(result.inFlightCardIds.has('1')).toBe(false);

    expect(result.columns[0].cards).toHaveLength(1);
    expect(result.columns[0].metric).toBe(8);
    expect(result.columns[1].cards).toHaveLength(2);
    expect(result.columns[1].metric).toBe(5);
    expect(result.columns[1].cards.map((c) => c.id)).toContain(1);

    expect(fetchSpy).toHaveBeenCalledWith(
      '/zonvoir-table/kanban/move',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          table: 'App\\Tables\\TasksTable',
          name: 'tasks',
          id: 1,
          destination: 'done',
        }),
      }),
    );

    expect(onCardMoved).toHaveBeenCalledWith(
      expect.objectContaining({
        cardId: 1,
        fromColumn: 'todo',
        toColumn: 'done',
      }),
    );
    expect(onStateCommitted).toHaveBeenCalledTimes(1);
    expect(
      onStateCommitted.mock.calls[0][0][0].cards.map((card: { id: number }) => card.id),
    ).toEqual([2]);
    expect(
      onStateCommitted.mock.calls[0][0][1].cards.map((card: { id: number }) => card.id),
    ).toEqual([3, 1]);
    expect(result.statusMessage).toContain('Task 1');
    unmount();
  });

  it('rolls back card move on API error', async () => {
    const payload = createSamplePayload();
    const onError = vi.fn();
    const onStateCommitted = vi.fn();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ message: 'Forbidden movement' }),
    } as Response);

    const { result, unmount } = mountHook(() => useKanban(payload, { onError, onStateCommitted }));

    const res = await result.moveCard(1, 'done');
    expect(res.success).toBe(false);
    expect(result.errorMessage).toBe('Forbidden movement');
    expect(onError).toHaveBeenCalledWith('Forbidden movement');

    expect(result.columns[0].cards).toHaveLength(2);
    expect(result.columns[0].metric).toBe(8);
    expect(result.columns[1].cards).toHaveLength(1);
    expect(result.columns[1].metric).toBe(5);
    expect(onStateCommitted).not.toHaveBeenCalled();
    unmount();
  });

  it('prevents duplicate move mutations when already in flight', async () => {
    const payload = createSamplePayload();
    let resolveFirst: (value: Response) => void;
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve;
        }),
    );

    const { result, unmount } = mountHook(() => useKanban(payload));

    const first = result.moveCard(1, 'done');
    expect(result.inFlightCardIds.has('1')).toBe(true);

    const second = await result.moveCard(1, 'done');
    expect(second.success).toBe(false);
    expect(second.error).toBe('Card mutation already in flight');

    resolveFirst!({
      ok: true,
      json: async () => ({ ok: true }),
    } as Response);
    await first;
    unmount();
  });

  it('reorders cards within a column optimistically and persists', async () => {
    const payload = createSamplePayload();
    const onCardReordered = vi.fn();
    const onStateCommitted = vi.fn();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    } as Response);

    const { result, unmount } = mountHook(() =>
      useKanban(payload, { onCardReordered, onStateCommitted }),
    );

    const res = await result.reorderCards('todo', [2, 1]);
    expect(res.success).toBe(true);

    expect(result.columns[0].cards.map((c) => c.id)).toEqual([2, 1]);
    expect(fetchSpy).toHaveBeenCalledWith(
      '/zonvoir-table/kanban/reorder',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          table: 'App\\Tables\\TasksTable',
          name: 'tasks',
          column: 'todo',
          ids: [2, 1],
        }),
      }),
    );
    expect(onCardReordered).toHaveBeenCalledWith({ column: 'todo', ids: [2, 1] });
    expect(
      onStateCommitted.mock.calls[0][0][0].cards.map((card: { id: number }) => card.id),
    ).toEqual([2, 1]);
    unmount();
  });

  it('rolls back card reordering on server failure', async () => {
    const payload = createSamplePayload();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ message: 'Server error' }),
    } as Response);

    const { result, unmount } = mountHook(() => useKanban(payload));

    const res = await result.reorderCards('todo', [2, 1]);
    expect(res.success).toBe(false);
    expect(result.errorMessage).toBe('Server error');
    expect(result.columns[0].cards.map((c) => c.id)).toEqual([1, 2]);
    unmount();
  });

  it('updates both counts when editing the group field', () => {
    const payload = createSamplePayload();
    for (const column of payload.columns) column.count = column.cards.length;
    const { result, unmount } = mountHook(() => useKanban(payload));
    const before = result.columns.map((column) => column.cards.length);
    result.updateCard(1, { attribute: 'status' } as TableColumn, 'done');
    expect(result.columns.map((column) => column.count)).toEqual([before[0] - 1, before[1] + 1]);
    unmount();
  });

  it('reorders columns and persists preferences', async () => {
    const payload = createSamplePayload();
    const onColumnsReordered = vi.fn();
    const onStateCommitted = vi.fn();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    } as Response);

    const { result, unmount } = mountHook(() =>
      useKanban(payload, {
        table: {
          columns: [{ attribute: 'title' }, { attribute: 'status' }],
        } as import('../../src/types/table').TableDefinition,
        onColumnsReordered,
        onStateCommitted,
      }),
    );

    const res = await result.reorderColumns(['done', 'todo']);
    expect(res.success).toBe(true);

    expect(result.columns.map((c) => c.key)).toEqual(['done', 'todo']);
    expect(fetchSpy).toHaveBeenCalledWith(
      '/zonvoir-table/preferences',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          table: 'tasks',
          columns: ['title', 'status'],
          settings: {
            kanban: {
              columns: ['done', 'todo'],
            },
          },
        }),
      }),
    );
    expect(onColumnsReordered).toHaveBeenCalledWith(['done', 'todo']);
    expect(onStateCommitted.mock.calls[0][0].map((column: { key: string }) => column.key)).toEqual([
      'done',
      'todo',
    ]);
    unmount();
  });

  it('rolls back column reorder on failure', async () => {
    const payload = createSamplePayload();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ message: 'Failed to save' }),
    } as Response);

    const { result, unmount } = mountHook(() => useKanban(payload));

    const res = await result.reorderColumns(['done', 'todo']);
    expect(res.success).toBe(false);
    expect(result.columns.map((c) => c.key)).toEqual(['todo', 'done']);
    unmount();
  });

  it('appends cards on incremental page load without duplicating or affecting other columns', async () => {
    const initial = createSamplePayload();
    const onStateCommitted = vi.fn();
    const kanbanBox = createRuneBox(initial);
    const { result, unmount } = mountHook(() =>
      useKanban(() => kanbanBox.value, { onStateCommitted }),
    );

    expect(result.columns[0].cards).toHaveLength(2);
    expect(result.columns[1].cards).toHaveLength(1);

    const updatedPayload = createSamplePayload();
    updatedPayload.columns[0].pagination = { page: 2, perPage: 10, lastPage: 2, hasMore: false };
    updatedPayload.columns[0].cards = [
      { id: 4, title: 'Task 4', description: 'Page 2 task', group: 'todo' },
    ];

    kanbanBox.value = updatedPayload;
    flushSync();

    expect(result.columns[0].cards).toHaveLength(3);
    expect(result.columns[0].cards.map((c) => c.id)).toEqual([1, 2, 4]);
    expect(result.columns[1].cards).toHaveLength(1);
    expect(result.columns[1].cards[0].id).toBe(3);

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    } as Response);
    await result.moveCard(1, 'done');

    expect(
      onStateCommitted.mock.calls[0][0][0].cards.map((card: { id: number }) => card.id),
    ).toEqual([2, 4]);
    unmount();
  });

  it('preserves accumulated cards if an older page arrives for a column', () => {
    const page2 = createSamplePayload();
    page2.columns[0].pagination = { page: 2, perPage: 10, lastPage: 3, hasMore: true };
    page2.columns[0].cards = [
      { id: 1, title: 'Task 1', group: 'todo' },
      { id: 2, title: 'Task 2', group: 'todo' },
      { id: 4, title: 'Task 4', group: 'todo' },
    ];
    const kanbanBox = createRuneBox(page2);
    const { result, unmount } = mountHook(() => useKanban(() => kanbanBox.value));

    const olderPage = createSamplePayload();
    olderPage.columns[0].pagination = { page: 1, perPage: 10, lastPage: 3, hasMore: true };
    olderPage.columns[0].cards = [{ id: 1, title: 'Task 1', group: 'todo' }];

    kanbanBox.value = olderPage;
    flushSync();

    expect(result.columns[0].cards.map((c) => c.id)).toEqual([1, 2, 4]);
    expect(result.columns[0].pagination.page).toBe(2);
    unmount();
  });

  it('replaces stale cards when the dataset changes during pagination', () => {
    const initial = createSamplePayload();
    const kanbanBox = createRuneBox(initial);
    const keyBox = createRuneBox('search=old');
    const { result, unmount } = mountHook(() =>
      useKanban(
        () => kanbanBox.value,
        () => ({ dataKey: keyBox.value }),
      ),
    );

    const filteredPayload = createSamplePayload();
    filteredPayload.columns[0].pagination = { page: 2, perPage: 10, lastPage: 2, hasMore: false };
    filteredPayload.columns[0].cards = [
      { id: 4, title: 'Filtered task', description: null, group: 'todo' },
    ];
    kanbanBox.value = filteredPayload;
    keyBox.value = 'search=new';
    flushSync();

    expect(result.columns[0].cards.map((card) => card.id)).toEqual([4]);
    unmount();
  });

  it('triggers onLoadMore callback when loadMore is called', () => {
    const payload = createSamplePayload();
    const onLoadMore = vi.fn();
    const { result, unmount } = mountHook(() => useKanban(payload, { onLoadMore }));

    result.loadMore('todo');
    expect(onLoadMore).toHaveBeenCalledWith({ column: 'todo', page: 2 });

    result.loadMore('done');
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('commits inline card edits to the history snapshot', () => {
    const payload = createSamplePayload();
    payload.displayAttributes = { title: 'title', description: null, avatar: null };
    const onStateCommitted = vi.fn();
    const { result, unmount } = mountHook(() => useKanban(payload, { onStateCommitted }));
    const titleColumn = {
      attribute: 'title',
      label: 'Title',
      type: 'text',
      sortable: false,
      toggleable: true,
      visible: true,
      alignment: 'left',
      meta: {},
      editor: null,
    } as TableColumn;

    result.updateCard(1, titleColumn, 'Renamed task');

    const committedCard = onStateCommitted.mock.calls[0][0][0].cards[0];
    expect(committedCard.title).toBe('Renamed task');
    expect(committedCard.values.title).toBe('Renamed task');
    unmount();
  });

  it('updates card title and description when configured via titleColumn and descriptionColumn attributes', () => {
    const payload = createSamplePayload();
    payload.titleColumn = {
      attribute: 'task_name',
      label: 'Name',
      type: 'text',
      sortable: false,
      toggleable: true,
      visible: true,
      alignment: 'left',
      meta: {},
      editor: null,
    } as TableColumn;
    payload.descriptionColumn = {
      attribute: 'summary',
      label: 'Summary',
      type: 'text',
      sortable: false,
      toggleable: true,
      visible: true,
      alignment: 'left',
      meta: {},
      editor: null,
    } as TableColumn;

    const onStateCommitted = vi.fn();
    const { result, unmount } = mountHook(() => useKanban(payload, { onStateCommitted }));

    result.updateCard(1, payload.titleColumn!, 'Custom Title');
    result.updateCard(1, payload.descriptionColumn!, 'Custom Summary');

    const card = result.columns[0].cards[0];
    expect(card.title).toBe('Custom Title');
    expect(card.description).toBe('Custom Summary');
    expect(card.values?.task_name).toBe('Custom Title');
    expect(card.values?.summary).toBe('Custom Summary');

    const committedCard = onStateCommitted.mock.calls.at(-1)![0][0].cards[0];
    expect(committedCard.title).toBe('Custom Title');
    expect(committedCard.description).toBe('Custom Summary');
    unmount();
  });

  it('keeps all successful moves in one committed snapshot', async () => {
    const payload = createSamplePayload();
    const onStateCommitted = vi.fn();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    } as Response);
    const { result, unmount } = mountHook(() => useKanban(payload, { onStateCommitted }));

    await result.moveCard(1, 'done');
    await result.moveCard(3, 'todo');

    const latestColumns = onStateCommitted.mock.calls.at(-1)![0];
    expect(latestColumns[0].cards.map((card: { id: number }) => card.id)).toEqual([2, 3]);
    expect(latestColumns[1].cards.map((card: { id: number }) => card.id)).toEqual([1]);
    expect(latestColumns.map((column: { metric: number }) => column.metric)).toEqual([8, 5]);
    unmount();
  });
});

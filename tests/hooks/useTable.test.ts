import { flushSync } from 'svelte';
import { useTable, type TableDefinition } from '../../src';
import { createRuneBox, mountHook } from './runeBox.svelte';

const tableDefinition = (overrides: Partial<TableDefinition> = {}): TableDefinition => ({
  name: 'Users',
  columns: [
    {
      attribute: 'name',
      label: 'Name',
      sortable: true,
      toggleable: true,
      visible: true,
      alignment: 'left',
      meta: {},
    },
    {
      attribute: 'email',
      label: 'Email',
      sortable: false,
      toggleable: true,
      visible: false,
      alignment: 'left',
      meta: { defaultToSticky: true },
    },
  ],
  rows: [{ id: 1, name: 'Ada', email: 'ada@example.com' }],
  pagination: {
    enabled: true,
    type: 'full',
    perPage: 15,
    defaultPerPage: 15,
    perPageOptions: [15, 25],
    currentPage: 1,
    from: 1,
    to: 1,
    total: 1,
    lastPage: 1,
    links: [],
    nextPageUrl: null,
    previousPageUrl: null,
    nextCursor: null,
    previousCursor: null,
    firstPageUrl: null,
    lastPageUrl: null,
  },
  sorting: { column: 'name', direction: 'asc' },
  search: 'ada',
  stickyHeader: false,
  rowSelectionKey: 'id',
  selectable: true,
  persistRowSelectionAcrossPages: false,
  meta: {},
  state: {},
  actions: [],
  exports: [],
  hasActions: false,
  hasBulkActions: false,
  hasExports: false,
  hasExportsThatLimitsToSelectedRows: false,
  emptyState: false,
  ...overrides,
});

describe('useTable', () => {
  it('normalizes and exposes table state', () => {
    const { result, unmount } = mountHook(() => useTable(tableDefinition()));

    expect(result.rows).toEqual([{ id: 1, name: 'Ada', email: 'ada@example.com' }]);
    expect(result.visibleColumns.map((column) => column.attribute)).toEqual(['name']);
    expect(result.hideableColumns.map((column) => column.attribute)).toEqual(['name', 'email']);
    expect(result.pagination.perPage).toBe(15);
    expect(result.sorting).toEqual({ column: 'name', direction: 'asc' });
    expect(result.search).toBe('ada');
    unmount();
  });

  it('toggles loading, column visibility, and sticky columns', () => {
    const { result, unmount } = mountHook(() => useTable(tableDefinition()));

    result.setLoading(true);
    expect(result.loading).toBe(true);

    result.toggleColumnVisibility('email');
    expect(result.isColumnVisible('email')).toBe(true);
    expect(result.visibleColumns.map((column) => column.attribute)).toEqual(['name', 'email']);

    result.setColumnVisibility('name', false);
    expect(result.visibleColumns.map((column) => column.attribute)).toEqual(['email']);

    expect(result.isColumnSticky('email')).toBe(true);
    result.toggleColumnSticky('email');
    expect(result.isColumnSticky('email')).toBe(false);
    unmount();
  });

  it('syncs when the source table changes without mutating the input', () => {
    const initial = tableDefinition();
    const box = createRuneBox(initial);
    const { result, unmount } = mountHook(() => useTable(() => box.value));

    const updated = tableDefinition({
      rows: [{ id: 2, name: 'Grace' }],
      search: 'grace',
      sorting: { column: null, direction: null },
    });
    box.value = updated;
    flushSync();

    expect(result.rows).toEqual([{ id: 2, name: 'Grace' }]);
    expect(result.search).toBe('grace');
    expect(result.sorting).toEqual({ column: null, direction: null });
    expect(initial.columns[0].visible).toBe(true);
    unmount();
  });

  it('applies backend column visibility and sticky state from table state', () => {
    const { result, unmount } = mountHook(() =>
      useTable(
        tableDefinition({
          state: {
            columns: { name: false, email: true },
            sticky: ['name'],
          },
        }),
      ),
    );

    expect(result.visibleColumns.map((column) => column.attribute)).toEqual(['email']);
    expect(result.isColumnSticky('name')).toBe(true);
    expect(result.isColumnSticky('email')).toBe(false);
    unmount();
  });

  it('leaves unknown, non-toggleable, and non-stickable columns unchanged', () => {
    const { result, unmount } = mountHook(() =>
      useTable(
        tableDefinition({
          columns: [
            {
              attribute: 'locked',
              label: 'Locked',
              sortable: false,
              toggleable: false,
              visible: true,
              stickable: false,
              alignment: 'left',
              meta: {},
            },
          ],
        }),
      ),
    );

    expect(result.columns.map((column) => column.attribute)).toEqual(['locked']);
    result.setColumnVisibility('locked', false);
    result.toggleColumnVisibility('missing');
    expect(result.isColumnVisible('locked')).toBe(true);

    result.setColumnSticky('locked', true);
    result.setColumnSticky('missing', true);
    result.toggleColumnSticky('missing');
    expect(result.isColumnSticky('locked')).toBe(false);
    unmount();
  });
});

import { untrack } from 'svelte';
import { SvelteSet } from 'svelte/reactivity';
import type { TableRow, TableRowKey } from '../types/table.js';

export type SelectionMode = 'page' | 'all';

export function useRowSelection<T extends TableRow = TableRow>(
  options: () => {
    rows: T[];
    rowSelectionKey: string | null;
    selectable: boolean;
    persistRowSelectionAcrossPages: boolean;
    search: string;
    filtersKey: string;
  },
) {
  let selectedRowSet = $state.raw<Set<TableRowKey>>(new SvelteSet<TableRowKey>());
  let selectionMode = $state<SelectionMode>('page');

  const clearSelection = (): void => {
    selectedRowSet = new SvelteSet<TableRowKey>();
    selectionMode = 'page';
  };

  const rowKey = (row: T): TableRowKey | null => {
    const key = options().rowSelectionKey;
    if (!key) {
      return null;
    }
    const value = row[key];
    return typeof value === 'string' || typeof value === 'number' ? value : null;
  };

  const selectableRows = $derived(
    options().rows.filter((row: T): boolean => row._selectable !== false && rowKey(row) !== null),
  );

  const hasSelectableRows = $derived(options().selectable && selectableRows.length > 0);
  const selectedRowKeys = $derived<TableRowKey[]>(Array.from(selectedRowSet));

  const allVisibleRowsSelected = $derived(
    hasSelectableRows &&
      selectableRows.every((row: T): boolean => {
        const key = rowKey(row);
        return key !== null && selectedRowSet.has(key);
      }),
  );

  const toggleRowSelection = (row: T): void => {
    const key = rowKey(row);
    if (key === null) return;

    const next = new SvelteSet(selectedRowSet);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    selectedRowSet = next;
  };

  const toggleAllVisibleRows = (): void => {
    const next = new SvelteSet(selectedRowSet);
    if (allVisibleRowsSelected) {
      selectableRows.forEach((row: T): void => {
        const key = rowKey(row);
        if (key !== null) next.delete(key);
      });
    } else {
      selectableRows.forEach((row: T): void => {
        const key = rowKey(row);
        if (key !== null) next.add(key);
      });
    }
    selectedRowSet = next;
  };

  const rowsSignature = $derived(
    options()
      .rows.map((row: T): TableRowKey | null => rowKey(row))
      .join('\u001f'),
  );
  let prevRowsSignature = untrack(() => rowsSignature);
  let lastSearchSnapshot = untrack(() => options().search);
  let lastFiltersSnapshot = untrack(() => options().filtersKey);

  $effect(() => {
    const {
      persistRowSelectionAcrossPages,
      search: currentSearch,
      filtersKey: currentFilters,
    } = options();
    const sig = rowsSignature;

    const searchChanged = currentSearch !== lastSearchSnapshot;
    const filtersChanged = currentFilters !== lastFiltersSnapshot;

    if (searchChanged || filtersChanged) {
      clearSelection();
      lastSearchSnapshot = currentSearch;
      lastFiltersSnapshot = currentFilters;
      prevRowsSignature = sig;
      return;
    }

    if (prevRowsSignature === sig) {
      return;
    }
    prevRowsSignature = sig;

    if (!persistRowSelectionAcrossPages) {
      clearSelection();
    }
  });

  return {
    get selectedRowSet() {
      return selectedRowSet;
    },
    get selectionMode() {
      return selectionMode;
    },
    get selectableRows() {
      return selectableRows;
    },
    get hasSelectableRows() {
      return hasSelectableRows;
    },
    get selectedRowKeys() {
      return selectedRowKeys;
    },
    get allVisibleRowsSelected() {
      return allVisibleRowsSelected;
    },
    rowKey,
    clearSelection,
    toggleRowSelection,
    toggleAllVisibleRows,
  };
}

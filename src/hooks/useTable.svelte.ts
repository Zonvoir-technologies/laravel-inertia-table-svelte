import { SvelteMap } from 'svelte/reactivity';
import { normalizeTable } from '../helpers/normalizeTable';
import type {
  TableColumn,
  TableDefinition,
  TablePagination,
  TableResource,
  TableRow,
  TableSorting,
} from '../types/table';

export type TableState<T extends TableRow = TableRow> = {
  rows: T[];
  columns: TableDefinition<T>['columns'];
  loading: boolean;
  columnVisibility: Record<string, boolean>;
  pagination: TablePagination;
  sorting: TableSorting;
  search: string;
};

export type TableApi<T extends TableRow = TableRow> = {
  readonly state: Readonly<TableState<T>>;
  readonly rows: T[];
  readonly columns: TableDefinition<T>['columns'];
  readonly visibleColumns: TableDefinition<T>['columns'];
  readonly hideableColumns: TableDefinition<T>['columns'];
  readonly loading: boolean;
  readonly pagination: TablePagination;
  readonly sorting: TableSorting;
  readonly search: string;
  setLoading: (isLoading: boolean) => void;
  setSearch: (value: string) => void;
  setSort: (column: string | null, direction?: 'asc' | 'desc' | null) => void;
  setPerPage: (value: number) => void;
  isColumnVisible: (attribute: string) => boolean;
  setColumnVisibility: (attribute: string, visible: boolean) => void;
  toggleColumnVisibility: (attribute: string) => void;
  isColumnSticky: (attribute: string) => boolean;
  setColumnSticky: (attribute: string, sticky: boolean) => void;
  toggleColumnSticky: (attribute: string) => void;
  reorderColumns: (order: string[]) => void;
};

function isTableDefinition<T extends TableRow>(
  table: TableResource<T> | TableDefinition<T>,
): table is TableDefinition<T> {
  return (
    Array.isArray((table as TableDefinition<T>).rows) &&
    Array.isArray((table as TableDefinition<T>).columns) &&
    typeof (table as TableDefinition<T>).pagination === 'object' &&
    typeof (table as TableDefinition<T>).sorting === 'object'
  );
}

type DeepEqualValue = object | string | number | boolean | bigint | symbol | null | undefined;
type DeepEqualRecord = Record<string, DeepEqualValue>;

function deepEqual(a: DeepEqualValue, b: DeepEqualValue): boolean {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i] as DeepEqualValue, b[i] as DeepEqualValue)) return false;
    }
    return true;
  }
  const keysA = Object.keys(a as DeepEqualRecord);
  const keysB = Object.keys(b as DeepEqualRecord);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
    if (!deepEqual((a as DeepEqualRecord)[key], (b as DeepEqualRecord)[key])) return false;
  }
  return true;
}

function buildStateFromTable<T extends TableRow>(
  nextTable: TableResource<T> | TableDefinition<T>,
  columnVisibilityOverrides: Record<string, boolean>,
  isLoading: boolean,
): TableState<T> {
  const tableDefinition: TableDefinition<T> = isTableDefinition(nextTable)
    ? nextTable
    : normalizeTable(nextTable);

  const nextColumns: TableDefinition<T>['columns'] = tableDefinition.columns.map((column: TableColumn): TableColumn => ({
    ...column,
    meta: { ...column.meta },
  }));
  const stateColumns = tableDefinition.state.columns;
  const tableVisibility: Record<string, boolean> =
    stateColumns && typeof stateColumns === 'object' && !Array.isArray(stateColumns)
      ? (stateColumns as Record<string, boolean>)
      : {};

  const stickyColumns: string[] | null = Array.isArray(tableDefinition.state.sticky)
    ? tableDefinition.state.sticky
    : null;

  const columns = nextColumns.map((column: TableColumn): TableColumn => ({
    ...column,
    sticky: stickyColumns
      ? stickyColumns.includes(column.attribute)
      : Boolean(column.sticky ?? column.meta.defaultToSticky),
    stickable: column.stickable ?? true,
    visible:
      typeof columnVisibilityOverrides[column.attribute] === 'boolean'
        ? columnVisibilityOverrides[column.attribute]
        : typeof tableVisibility[column.attribute] === 'boolean'
          ? tableVisibility[column.attribute]
          : column.visible,
  }));

  const columnVisibility = Object.fromEntries(
    columns.map((column: TableColumn): [string, boolean] => [column.attribute, column.visible]),
  );

  return {
    rows: [...tableDefinition.rows],
    columns,
    loading: isLoading,
    columnVisibility,
    pagination: {
      ...tableDefinition.pagination,
      perPageOptions: [...tableDefinition.pagination.perPageOptions],
      links: [...tableDefinition.pagination.links],
    },
    sorting: { ...tableDefinition.sorting },
    search: tableDefinition.search,
  };
}

export function useTable<T extends TableRow = TableRow>(
  table: TableDefinition<T> | (() => TableDefinition<T>),
): TableApi<T>;
export function useTable<T extends TableRow = TableRow>(
  table: TableResource<T> | (() => TableResource<T>),
): TableApi<T>;
export function useTable<T extends TableRow = TableRow>(
  table: TableResource<T> | TableDefinition<T> | (() => TableResource<T> | TableDefinition<T>),
): TableApi<T> {
  const getTable = (): TableResource<T> | TableDefinition<T> =>
    typeof table === 'function' ? table() : table;

  const columnVisibilityOverrides: Record<string, boolean> = {};
  let loadingValue = false;
  let prevTable = getTable();

  let state = $state<TableState<T>>(buildStateFromTable(prevTable, {}, false));

  try {
    $effect(() => {
      const nextTable = getTable();
      if (!deepEqual(prevTable, nextTable)) {
        prevTable = nextTable;
        state = buildStateFromTable(nextTable, columnVisibilityOverrides, loadingValue);
      }
    });
  } catch {
    // Allow calling useTable outside a component effect root in unit tests.
  }

  const setLoading = (isLoading: boolean): void => {
    loadingValue = isLoading;
    if (state.loading === isLoading) return;
    state = { ...state, loading: isLoading };
  };

  const setSearch = (value: string): void => {
    state = { ...state, search: value };
  };

  const setSort = (column: string | null, direction: 'asc' | 'desc' | null = null): void => {
    state = {
      ...state,
      sorting: { column, direction },
    };
  };

  const setPerPage = (value: number): void => {
    state = {
      ...state,
      pagination: {
        ...state.pagination,
        perPage: value,
      },
    };
  };

  const isColumnVisible = (attribute: string): boolean => {
    return state.columnVisibility[attribute] ?? true;
  };

  const setColumnVisibility = (attribute: string, visible: boolean): void => {
    const column = state.columns.find((currentColumn: TableColumn): boolean => currentColumn.attribute === attribute);
    if (!column || !column.toggleable) {
      return;
    }
    columnVisibilityOverrides[attribute] = visible;
    state = {
      ...state,
      columnVisibility: {
        ...state.columnVisibility,
        [attribute]: visible,
      },
    };
  };

  const toggleColumnVisibility = (attribute: string): void => {
    const column = state.columns.find((currentColumn: TableColumn): boolean => currentColumn.attribute === attribute);
    if (!column || !column.toggleable) {
      return;
    }
    const nextVisible = !(state.columnVisibility[attribute] ?? true);
    columnVisibilityOverrides[attribute] = nextVisible;
    state = {
      ...state,
      columnVisibility: {
        ...state.columnVisibility,
        [attribute]: nextVisible,
      },
    };
  };

  const isColumnSticky = (attribute: string): boolean => {
    const column = state.columns.find((currentColumn: TableColumn): boolean => currentColumn.attribute === attribute);
    return Boolean(column?.sticky ?? column?.meta.defaultToSticky);
  };

  const setColumnSticky = (attribute: string, sticky: boolean): void => {
    const column = state.columns.find((currentColumn: TableColumn): boolean => currentColumn.attribute === attribute);
    if (!column || !(column.stickable ?? true)) {
      return;
    }
    state = {
      ...state,
      columns: state.columns.map((currentColumn: TableColumn): TableColumn =>
        currentColumn.attribute === attribute
          ? {
              ...currentColumn,
              sticky,
              stickable: true,
            }
          : currentColumn,
      ),
    };
  };

  const toggleColumnSticky = (attribute: string): void => {
    const column = state.columns.find((currentColumn: TableColumn): boolean => currentColumn.attribute === attribute);
    if (!column || !(column.stickable ?? true)) {
      return;
    }
    const nextSticky = !(column.sticky ?? column.meta.defaultToSticky);
    state = {
      ...state,
      columns: state.columns.map((currentColumn: TableColumn): TableColumn =>
        currentColumn.attribute === attribute
          ? {
              ...currentColumn,
              sticky: nextSticky,
              stickable: true,
            }
          : currentColumn,
      ),
    };
  };

  const reorderColumns = (order: string[]): void => {
    const columnMap = new SvelteMap(state.columns.map((c: TableColumn): [string, TableColumn] => [c.attribute, c]));
    const reordered: TableColumn[] = [];

    for (const attr of order) {
      const col = columnMap.get(attr);
      if (col) {
        reordered.push(col);
        columnMap.delete(attr);
      }
    }

    for (const col of columnMap.values()) {
      reordered.push(col);
    }

    state = {
      ...state,
      columns: reordered,
    };
  };

  const visibleColumns = $derived(
    state.columns.filter((column: TableColumn): boolean => state.columnVisibility[column.attribute] ?? column.visible),
  );

  const hideableColumns = $derived(
    state.columns.filter((column: TableColumn): boolean => column.toggleable),
  );

  return {
    get state() {
      return state;
    },
    get rows() {
      return state.rows;
    },
    get columns() {
      return state.columns;
    },
    get visibleColumns() {
      return visibleColumns;
    },
    get hideableColumns() {
      return hideableColumns;
    },
    get loading() {
      return state.loading;
    },
    get pagination() {
      return state.pagination;
    },
    get sorting() {
      return state.sorting;
    },
    get search() {
      return state.search;
    },
    setLoading,
    setSearch,
    setSort,
    setPerPage,
    isColumnVisible,
    setColumnVisibility,
    toggleColumnVisibility,
    isColumnSticky,
    setColumnSticky,
    toggleColumnSticky,
    reorderColumns,
  };
}

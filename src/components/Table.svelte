<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type {
    CardColumnUpdatedPayload,
    CellUpdatedPayload,
    KanbanCardClickPayload,
    KanbanCardColumnClickPayload,
    KanbanCardPayload,
    KanbanColumnPayload,
    KanbanPayload,
    TableAction,
    TableCellValue,
    TableColumn,
    TableDefinition,
    TableEmptyState,
    TableExport,
    TableFilterLayout,
    TablePagination,
    TableResource,
    TableRow,
    TableRowKey,
    TableSorting,
    TableState,
  } from '../types/table';
  import type { TableApi, TableState as UseTableState } from '../hooks/useTable.svelte';
  import type {
    CustomActionHandler,
    UseActionsApi,
  } from '../hooks/useActions.svelte';
  import type {
    CustomFilterComponentMap,
    CustomFilterRenderer,
  } from '../hooks/useTableContext.svelte';
  import type { ScreenBreakpoint } from '../hooks/useScreenSize.svelte';
  import type { ActiveFilterState } from '../hooks/useTableFilters.svelte';
  import type { TableConfiguration } from '../config/tableConfig.svelte';
  import type { CellClickPayload } from './TableCell.svelte';
  import type { KanbanCardSlotProps } from './kanban/KanbanCardList.svelte';

  export type SelectionMode = 'page' | 'all';
  export type SortPayload = { column: TableColumn; direction: 'asc' | 'desc' };

  export type TableSlots<T extends TableRow = TableRow> = {
    toolbar?: Snippet<[{ table: TableDefinition<T>; tableApi: TableApi<T> }]>;
    beforeSearch?: Snippet;
    afterSearch?: Snippet;
    beforeActions?: Snippet;
    afterActions?: Snippet;
    'column-toggle'?: Snippet<[{ tableApi: TableApi<T> }]>;
    exports?: Snippet<[{ table: TableDefinition<T>; selectedKeys: TableRowKey[]; state: TableState }]>;
    actions?: Snippet<[{ table: TableDefinition<T>; tableApi: TableApi<T> }]>;
    'filter-button'?: Snippet<[{ table: TableDefinition<T>; open: boolean; toggle: () => void; tableApi: TableApi<T> }]>;
    'filter-header'?: Snippet<[{ table: TableDefinition<T>; open: boolean; close: () => void; tableApi: TableApi<T> }]>;
    filters?: Snippet<
      [
        {
          table: TableDefinition<T>;
          open: boolean;
          close: () => void;
          layout: TableFilterLayout;
          isLargeScreen: boolean;
          tableApi: TableApi<T>;
        },
      ]
    >;
    'filter-panel'?: Snippet<
      [
        {
          table: TableDefinition<T>;
          open: boolean;
          close: () => void;
          isLargeScreen: boolean;
          tableApi: TableApi<T>;
        },
      ]
    >;
    table?: Snippet<[{ columns: TableColumn[]; rows: T[]; table: TableDefinition<T>; tableApi: TableApi<T> }]>;
    thead?: Snippet<
      [
        {
          columns: TableColumn[];
          sorting: TableSorting;
          sticky: boolean;
          stickyOffsets: Record<string, number>;
          stickySides: Record<string, 'left' | 'right'>;
          isColumnSticky: (column: TableColumn) => boolean;
          sortColumn: (payload: SortPayload) => void;
          toggleColumnSticky: (column: TableColumn) => Promise<void>;
          hideColumn: (column: TableColumn) => void;
          selectable: boolean;
          allVisibleRowsSelected: boolean;
          hasSelectableRows: boolean;
          toggleAllVisibleRows: () => void;
        },
      ]
    >;
    header?: Snippet<[{ column: TableColumn }]>;
    loadingState?: Snippet<
      [
        {
          table: TableDefinition<T>;
          tableApi: TableApi<T>;
          columns: TableColumn[];
          colspan: number;
        },
      ]
    >;
    tbody?: Snippet<
      [
        {
          columns: TableColumn[];
          rows: T[];
          table: TableDefinition<T>;
          tableApi: TableApi<T>;
          stickyOffsets: Record<string, number>;
          stickySides: Record<string, 'left' | 'right'>;
          rowNumberStart: number;
          autoVisit: boolean;
          hasCellClickListener: boolean;
          handleRowClick: (row: T, column: TableColumn | null, event: MouseEvent) => void;
          handleCellClick: (payload: CellClickPayload<T>) => void;
          selectable: boolean;
          rowKey: (row: T) => TableRowKey | null;
          selectedRows: Set<TableRowKey>;
          toggleRowSelection: (row: T) => void;
        },
      ]
    >;
    row?: Snippet<
      [
        {
          row: T;
          rowIndex: number;
          columns: TableColumn[];
          table: TableDefinition<T>;
          tableApi: TableApi<T>;
        },
      ]
    >;
    emptyState?: Snippet<
      [
        {
          table: TableDefinition<T>;
          tableApi: TableApi<T>;
          emptyState: TableEmptyState;
          action: TableAction | null;
          columns: TableColumn[];
          rows: T[];
          colspan: number;
        },
      ]
    >;
    pagination?: Snippet<
      [
        {
          pagination: TablePagination;
          table: TableDefinition<T>;
          tableApi: TableApi<T>;
        },
      ]
    >;
    'view-switcher'?: Snippet<
      [
        {
          activeView: string;
          availableViews: string[];
          setView: (view: string) => void;
        },
      ]
    >;
    kanban?: Snippet<
      [
        {
          kanban: KanbanPayload | undefined;
          table: TableDefinition<T>;
          tableApi: TableApi<T>;
        },
      ]
    >;
    'kanban-column'?: Snippet<[{ column: KanbanColumnPayload }]>;
    'kanban-header'?: Snippet<[{ column: KanbanColumnPayload }]>;
    'kanban-card'?: Snippet<[KanbanCardSlotProps]>;
    'kanban-empty'?: Snippet<[{ column: KanbanColumnPayload; emptyState: TableEmptyState }]>;
    'kanban-footer'?: Snippet<[{ column: KanbanColumnPayload }]>;
    [key: `header(${string})`]: Snippet<[{ column: TableColumn }]> | undefined;
    [key: `cell(${string})`]:
      | Snippet<[{ column: TableColumn; row: T; rowIndex: number; value: TableCellValue }]>
      | undefined;
    [key: `filter(${string})`]: CustomFilterRenderer | undefined;
  };

  export type TableProps<T extends TableRow = TableRow> = {
    table?: TableResource<T> | TableDefinition<T> | null;
    loading?: boolean;
    showColumnToggle?: boolean;
    selectable?: boolean;
    autoVisit?: boolean;
    searchDebounce?: number;
    config?: TableConfiguration;
    reorderable?: boolean;
    filterBreakpoint?: ScreenBreakpoint | number;
    defaultView?: string;
    filterComponents?: CustomFilterComponentMap;
    slots?: TableSlots<T>;
    renderToolbar?: TableSlots<T>['toolbar'];
    beforeSearch?: Snippet;
    afterSearch?: Snippet;
    beforeActions?: Snippet;
    afterActions?: Snippet;
    renderViewSwitcher?: TableSlots<T>['view-switcher'];
    renderColumnToggle?: TableSlots<T>['column-toggle'];
    renderExports?: TableSlots<T>['exports'];
    renderActions?: TableSlots<T>['actions'];
    renderFilterButton?: TableSlots<T>['filter-button'];
    renderFilterHeader?: TableSlots<T>['filter-header'];
    renderFilters?: TableSlots<T>['filters'];
    renderFilterPanel?: TableSlots<T>['filter-panel'];
    renderKanban?: TableSlots<T>['kanban'];
    renderKanbanColumn?: TableSlots<T>['kanban-column'];
    renderKanbanHeader?: TableSlots<T>['kanban-header'];
    renderKanbanCard?: TableSlots<T>['kanban-card'];
    renderKanbanEmpty?: TableSlots<T>['kanban-empty'];
    renderKanbanFooter?: TableSlots<T>['kanban-footer'];
    renderTable?: TableSlots<T>['table'];
    renderThead?: TableSlots<T>['thead'];
    renderHeader?: TableSlots<T>['header'];
    renderHeaders?: Record<string, Snippet<[{ column: TableColumn }]> | undefined>;
    renderLoadingState?: TableSlots<T>['loadingState'];
    renderTbody?: TableSlots<T>['tbody'];
    renderRow?: TableSlots<T>['row'];
    renderCells?: Record<
      string,
      Snippet<[{ column: TableColumn; row: T; rowIndex: number; value: TableCellValue }]> | undefined
    >;
    renderEmptyState?: TableSlots<T>['emptyState'];
    renderPagination?: TableSlots<T>['pagination'];
    renderFilter?: Record<string, CustomFilterRenderer | undefined>;
    onCustomAction?: CustomActionHandler;
    onRowClick?: (row: T, column: TableColumn | null, event: MouseEvent) => void;
    onCellClick?: (payload: CellClickPayload<T>) => void;
    onCellUpdated?: (payload: CellUpdatedPayload<T>) => void;
    onEditError?: (message: string) => void;
    onSearchChange?: (value: string) => void;
    onPerPageChange?: (value: number) => void;
    onPageClick?: (url: string | null) => void;
    onFilterChange?: (filters: ActiveFilterState[]) => void;
    onReorder?: (columns: string[]) => void;
    onViewChange?: (view: string) => void;
    onCardMove?: (payload: { cardId: string | number; fromColumn: string; toColumn: string; card?: KanbanCardPayload }) => void;
    onCardReorder?: (payload: { column: string; ids: Array<string | number> }) => void;
    onCardClick?: (payload: KanbanCardClickPayload) => void;
    onCardColumnClick?: (payload: KanbanCardColumnClickPayload) => void;
    onCardColumnUpdated?: (payload: CardColumnUpdatedPayload) => void;
    onColumnReorder?: (columnKeys: string[]) => void;
    onKanbanError?: (error: string) => void;
    onRetry?: () => void;
  };

  export type TableRef<T extends TableRow = TableRow> = {
    tableApi: TableApi<T>;
    actionsApi: UseActionsApi;
    getState: () => Readonly<UseTableState<T>>;
    getRows: () => T[];
    getColumns: () => TableDefinition<T>['columns'];
    getVisibleColumns: () => TableColumn[];
    getHideableColumns: () => TableColumn[];
    getPagination: () => TablePagination;
    getSorting: () => TableSorting;
    getSearch: () => string;
    getActiveView: () => string;
    switchView: (view: string) => void;
    getAvailableViews: () => string[];
    getHasBulkActions: () => boolean;
    getHasFilters: () => boolean;
    getIsFiltersOpen: () => boolean;
    getIsLargeScreen: () => boolean;
    toggleFilters: () => void;
    closeFilters: () => void;
    getHasSelectableRows: () => boolean;
    getSelectedItems: () => TableRowKey[];
    getSelectedRows: () => TableRowKey[];
    getAllItemsAreSelected: () => boolean;
    getIsNavigating: () => boolean;
    getIsPerformingAction: () => boolean;
    setSearch: (value: string) => void;
    setPerPage: (value: number) => void;
    setSort: (column: TableColumn | string | null, direction?: 'asc' | 'desc' | null) => void;
    toggleColumn: (column: TableColumn | string) => void;
    toggleColumnVisibility: (attribute: string) => void;
    setColumnSticky: (column: TableColumn | string, sticky: boolean) => Promise<void>;
    makeSticky: (column: TableColumn | string) => Promise<void>;
    removeSticky: (column: TableColumn | string) => Promise<void>;
    reorderColumns: (order: string[]) => void;
    putState: (nextState: Partial<TableDefinition<T>['state']>) => void;
    toggleItem: (key: TableRowKey | '*') => void;
    clearSelection: () => void;
    performAction: (action: TableAction, keys?: TableRowKey[]) => void;
  };

  export type { CellClickPayload };
</script>

<script lang="ts" generics="T extends TableRow = TableRow">
  import { untrack } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import { twMerge } from 'tailwind-merge';
  import { useTable } from '../hooks/useTable.svelte';
  import { useActions, type CustomActionContext } from '../hooks/useActions.svelte';
  import {
    provideCustomActionHandler,
    provideCustomFilterComponents,
    provideFilterSlots,
    provideTableContext,
    type FilterSlotsMap,
  } from '../hooks/useTableContext.svelte';
  import { normalizeTable } from '../helpers/normalizeTable';
  import { visitUrl } from '../helpers/visitUrl';
  import { safeNavigationUrl } from '../helpers/safeUrl';
  import { useScreenSize } from '../hooks/useScreenSize.svelte';
  import type {
    TableErrorState as TableErrorStateConfig,
    TableMetaValue,
    TableUrl,
    TableUrlValue,
  } from '../types/table';
  import {
    provideTableConfiguration,
    useTableDarkMode,
  } from '../config/tableConfig.svelte';
  import EmptyState from './EmptyState.svelte';
  import LoadingState from './LoadingState.svelte';
  import TableErrorState from './TableErrorState.svelte';
  import CellValue from './CellValue.svelte';
  import EditableValue from './EditableValue.svelte';
  import TablePaginationComponent from './TablePagination.svelte';
  import TableBody from './TableBody.svelte';
  import TableCell from './TableCell.svelte';
  import TableHeader from './TableHeader.svelte';
  import ToggleColumnsDropdown from './ToggleColumnsDropdown.svelte';
  import CommonCheckbox from './Common/CommonCheckbox.svelte';
  import TableBulkActions from './TableBulkActions.svelte';
  import TableExports from './TableExports.svelte';
  import CommonIcon from './Common/CommonIcon.svelte';
  import TableFilterButton from './TableFilterButton.svelte';
  import TableFilterHeader from './TableFilterHeader.svelte';
  import TableFilterPanel from './TableFilterPanel.svelte';
  import TableFilterDrawer from './TableFilterDrawer.svelte';
  import KanbanViewSwitcher from './kanban/KanbanViewSwitcher.svelte';
  import KanbanBoard from './kanban/KanbanBoard.svelte';

  type QueryStateKey = 'columns' | 'cursor' | 'direction' | 'page' | 'perPage' | 'search' | 'sort' | 'sticky' | 'view';
  type QueryValue = string | number | string[] | null;

  const isTableDefinition = <R extends TableRow>(
    val: TableResource<R> | TableDefinition<R> | null | undefined,
  ): val is TableDefinition<R> =>
    Boolean(val) &&
    Array.isArray((val as TableDefinition<R>).rows) &&
    Array.isArray((val as TableDefinition<R>).columns) &&
    typeof (val as TableDefinition<R>).pagination === 'object' &&
    typeof (val as TableDefinition<R>).sorting === 'object';

  const isStickyColumn = (column: TableColumn): boolean =>
    Boolean(column.sticky ?? column.meta?.defaultToSticky);

  const columnSelector = (attribute: string): string => {
    const escapedAttribute: string =
      typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(attribute)
        : attribute.replace(/"/g, '\\"');

    return `th[data-column="${escapedAttribute}"]`;
  };

  const normalizeUrl = (value: TableUrlValue | undefined): TableUrl | null => {
    if (!value) {
      return null;
    }

    const normalized = typeof value === 'string' ? { url: value, target: null } : value;
    const url = safeNavigationUrl(normalized.url);
    return url ? { ...normalized, url } : null;
  };

  const currentUrl = (): string =>
    typeof window === 'undefined' ? '/' : `${window.location.pathname}${window.location.search}`;

  const columnAttribute = (column: TableColumn | string): string =>
    typeof column === 'string' ? column : column.attribute || column.key || column.name || '';

  const hasEditor = (row: TableRow, column: TableColumn): boolean =>
    Boolean(column.editor || row._column_editing?.[columnAttribute(column)]);

  let {
    table: tableProp = undefined,
    loading = false,
    showColumnToggle = true,
    selectable: selectableProp = true,
    autoVisit = true,
    searchDebounce = 300,
    config,
    reorderable,
    filterBreakpoint,
    defaultView: defaultViewProp,
    filterComponents,
    slots,
    renderToolbar,
    beforeSearch,
    afterSearch,
    beforeActions,
    afterActions,
    renderViewSwitcher,
    renderColumnToggle,
    renderExports,
    renderActions,
    renderFilterButton,
    renderFilterHeader,
    renderFilters,
    renderFilterPanel,
    renderKanban,
    renderKanbanColumn,
    renderKanbanHeader,
    renderKanbanCard,
    renderKanbanEmpty,
    renderKanbanFooter,
    renderTable,
    renderThead,
    renderHeader,
    renderHeaders,
    renderLoadingState,
    renderTbody,
    renderRow,
    renderCells,
    renderEmptyState,
    renderPagination,
    renderFilter,
    onCustomAction,
    onRowClick,
    onCellClick,
    onCellUpdated,
    onEditError,
    onSearchChange,
    onPerPageChange,
    onPageClick,
    onFilterChange,
    onReorder,
    onViewChange,
    onCardMove,
    onCardReorder,
    onCardClick,
    onCardColumnClick,
    onCardColumnUpdated,
    onColumnReorder,
    onKanbanError,
    onRetry,
  }: TableProps<T> = $props();

  const tableConfigStore = provideTableConfiguration(() => config);
  const tableConfig = $derived(tableConfigStore.value);
  const darkMode = useTableDarkMode(() => tableConfigStore.value);

  const tableRootClasses = $derived(
    twMerge(tableConfig.classes.root, darkMode.isDark ? tableConfig.classes.rootDark : ''),
  );

  const tableDefinition = $derived<TableDefinition<T>>(
    isTableDefinition(tableProp) ? tableProp : normalizeTable<T>(tableProp ?? {}),
  );

  const handleCustomAction = (
    action: TableAction,
    keys: TableRowKey[],
    onFinish: () => void,
    context?: CustomActionContext,
    hasChildListener = false,
  ): void => {
    onCustomAction?.(action, keys, onFinish, context);
    if (!hasChildListener && !onCustomAction) {
      onFinish();
    }
  };

  export const tableApi = useTable<T>(() => tableDefinition);
  let tableElement = $state<HTMLTableElement | null>(null);
  let stickyOffsets = $state<Record<string, number>>({});
  let stickySides = $state<Record<string, 'left' | 'right'>>({});
  let selectedRowSet = $state<Set<TableRowKey>>(new Set<TableRowKey>());
  let selectionMode = $state<SelectionMode>('page');
  let isFiltersOpen = $state(false);

  const clearSelection = (): void => {
    selectedRowSet = new Set<TableRowKey>();
    selectionMode = 'page';
  };

  const localSearch = $derived(tableApi.search);
  let searchTimeoutId: ReturnType<typeof setTimeout> | undefined;

  const screenSize = useScreenSize(() => ({
    largeScreenBreakpoint: filterBreakpoint ?? 'lg',
  }));
  const isLargeScreen = $derived(screenSize.isLargeScreen);

  const tableFilterLayout: TableFilterLayout = $derived(tableDefinition.filterLayout || 'drawer');

  export const toggleFilters = (): void => {
    isFiltersOpen = !isFiltersOpen;
  };

  export const closeFilters = (): void => {
    isFiltersOpen = false;
  };

  const tableHasFilters = $derived.by(() => {
    const def = tableDefinition || tableProp;
    if (def?.hasFilters === false) {
      return false;
    }
    return Boolean(def?.hasFilters || (Array.isArray(def?.filters) && def.filters.length > 0));
  });

  const canReorderColumns = $derived.by(() => {
    if (typeof reorderable === 'boolean') {
      return reorderable;
    }
    const def = tableDefinition || tableProp;
    return Boolean(def?.reorderable ?? def?.meta?.reorderable);
  });

  const handleReorder = (order: string[]): void => {
    tableApi.reorderColumns(order);
    onReorder?.(order);
  };

  const stickyHeader = $derived(Boolean(tableDefinition.stickyHeader));
  const rows = $derived(tableApi.rows);
  const columns = $derived(tableApi.columns);
  const visibleColumns = $derived(tableApi.visibleColumns);
  const hideableColumns = $derived(tableApi.hideableColumns);
  const pagination = $derived(tableApi.pagination);
  const rowNumberStart = $derived(pagination.from ?? 1);
  const sorting = $derived(tableApi.sorting);
  const isLoading = $derived(tableApi.loading);
  const hasRows = $derived(rows.length > 0);
  const hasTablePayload = $derived(tableProp !== null && typeof tableProp !== 'undefined');

  const tableError: TableErrorStateConfig | null = $derived(
    !hasTablePayload
      ? {
          title: tableConfig.labels.errorTitle,
          message: tableConfig.labels.errorMessage,
          icon: 'error',
          retry: true,
        }
      : null,
  );

  const emptyState: TableEmptyState = $derived(tableDefinition.emptyState || {});

  const rowSelectionKey = $derived(tableDefinition.rowSelectionKey);
  const selectable = $derived(selectableProp && tableDefinition.selectable);
  const persistRowSelectionAcrossPages = $derived(tableDefinition.persistRowSelectionAcrossPages);

  const rowKey = (row: T): TableRowKey | null => {
    if (!rowSelectionKey) {
      return null;
    }

    const value = row[rowSelectionKey];
    return typeof value === 'string' || typeof value === 'number' ? value : null;
  };

  const selectableRows = $derived(
    rows.filter((row: T): boolean => row._selectable !== false && rowKey(row) !== null),
  );

  const hasSelectableRows = $derived(selectable && selectableRows.length > 0);
  const selectedRowKeys: TableRowKey[] = $derived(Array.from(selectedRowSet));

  const bulkActions = $derived(
    tableDefinition.actions.filter((action: TableAction): boolean => Boolean(action.bulk) && !action.hidden),
  );

  const exportActions = $derived(
    tableDefinition.exports.filter((exportAction: TableExport): boolean => !exportAction.hidden),
  );

  const actionsApi = useActions<T>(
    () => tableDefinition,
    () => ({
      onCustomAction: handleCustomAction,
      selectedKeys: selectedRowKeys,
      selectionMode,
    }),
  );

  const visibleColumnCount = $derived(Math.max(visibleColumns.length + (selectable ? 1 : 0), 1));

  const availableViews = $derived<string[]>(tableDefinition.views?.available ?? ['table']);
  let activeView = $state<string>(
    untrack(() => tableDefinition.views?.active ?? defaultViewProp ?? tableDefinition.views?.default ?? 'table'),
  );
  let prevActiveViewProp: string | undefined = untrack(() => tableDefinition.views?.active);

  $effect(() => {
    const incomingActive = tableDefinition.views?.active;
    if (incomingActive && incomingActive !== prevActiveViewProp) {
      prevActiveViewProp = incomingActive;
      activeView = incomingActive;
    }
  });

  const hasMultipleViews = $derived(availableViews.length > 1);

  const allVisibleRowsSelected = $derived(
    hasSelectableRows &&
      selectableRows.every((row: T): boolean => {
        const key: TableRowKey | null = rowKey(row);
        return key !== null && selectedRowSet.has(key);
      }),
  );

  const stickySideFor = (column: TableColumn): 'left' | 'right' => {
    const index: number = visibleColumns.findIndex(
      (visibleColumn: TableColumn): boolean => visibleColumn.attribute === column.attribute,
    );
    return index >= visibleColumns.length / 2 ? 'right' : 'left';
  };

  const isColumnSticky = (column: TableColumn): boolean => tableApi.isColumnSticky(column.attribute);

  const measureStickyOffsets = async (): Promise<void> => {
    const tableEl = tableElement;

    if (!tableEl) {
      stickyOffsets = {};
      stickySides = {};
      return;
    }

    const offsets: Record<string, number> = {};
    const sides: Record<string, 'left' | 'right'> = {};
    let leftOffset = 0;
    let rightOffset = 0;

    for (const column of visibleColumns) {
      if (!isStickyColumn(column) || stickySideFor(column) !== 'left') {
        continue;
      }

      offsets[column.attribute] = leftOffset;
      sides[column.attribute] = 'left';

      const headerCell = tableEl.querySelector<HTMLElement>(columnSelector(column.attribute));
      leftOffset += headerCell?.offsetWidth ?? 0;
    }

    for (const column of [...visibleColumns].reverse()) {
      if (!isStickyColumn(column) || stickySideFor(column) !== 'right') {
        continue;
      }

      offsets[column.attribute] = rightOffset;
      sides[column.attribute] = 'right';

      const headerCell = tableEl.querySelector<HTMLElement>(columnSelector(column.attribute));
      rightOffset += headerCell?.offsetWidth ?? 0;
    }

    stickyOffsets = offsets;
    stickySides = sides;
  };

  $effect(() => {
    tableApi.setLoading(loading);
  });

  const stickySignature = $derived(
    visibleColumns
      .map((column: TableColumn): string => `${column.attribute}:${isStickyColumn(column) ? 'sticky' : 'static'}`)
      .join('|'),
  );

  $effect(() => {
    void stickySignature;
    void tableElement;
    void measureStickyOffsets();
  });

  const rowsSignature = $derived(rows.map((row: T): TableRowKey | null => rowKey(row)).join('\u001f'));
  let prevRowsSignature = untrack(() => rowsSignature);
  let lastSearchSnapshot = untrack(() => tableApi.search);

  $effect(() => {
    const sig = rowsSignature;
    const currentSearch = tableApi.search;
    if (prevRowsSignature === sig) {
      return;
    }
    prevRowsSignature = sig;

    if (!persistRowSelectionAcrossPages || currentSearch !== lastSearchSnapshot) {
      clearSelection();
    }
    lastSearchSnapshot = currentSearch;
  });

  $effect(() => {
    const tableEl = tableElement;
    void measureStickyOffsets();

    if (typeof ResizeObserver === 'undefined' || !tableEl) {
      return;
    }

    const observer = new ResizeObserver((): void => {
      void measureStickyOffsets();
    });
    observer.observe(tableEl);

    return () => {
      observer.disconnect();
    };
  });

  $effect(() => {
    return () => {
      if (searchTimeoutId) {
        clearTimeout(searchTimeoutId);
      }
    };
  });

  const hasRowClickListener = $derived(Boolean(onRowClick));
  const hasCellClickListener = $derived(Boolean(onCellClick));

  const visitResolvedUrl = (value: TableUrlValue | undefined, event: MouseEvent): void => {
    const link: TableUrl | null = normalizeUrl(value);

    if (!link?.url || !autoVisit || event.defaultPrevented) {
      return;
    }

    if (link.target) {
      return;
    }

    visitUrl(link.url, {
      preserveScroll: link.preserveScroll ?? false,
      preserveState: link.preserveState ?? false,
    });
  };

  const handleRowClick = (row: T, column: TableColumn | null, event: MouseEvent): void => {
    onRowClick?.(row, column, event);

    if (hasRowClickListener) {
      return;
    }

    visitResolvedUrl(row._url, event);
  };

  const handleCellClick = (payload: CellClickPayload<T>): void => {
    onCellClick?.(payload);
  };

  const handleForwardedCellClick = (payload: CellClickPayload<TableRow>): void => {
    handleCellClick(payload as CellClickPayload<T>);
  };

  const retryTable = (): void => {
    onRetry?.();

    if (autoVisit) {
      visitUrl(currentUrl());
    }
  };

  const queryKey = (key: QueryStateKey): string => {
    if (key === 'view') {
      const kanbanViewKey = tableDefinition.kanban?.queryString?.view;
      if (typeof kanbanViewKey === 'string' && kanbanViewKey !== '') {
        return kanbanViewKey;
      }
    }

    const queryString: TableMetaValue = tableDefinition.meta.queryString;

    if (queryString && typeof queryString === 'object' && !Array.isArray(queryString)) {
      const configuredKey = queryString[key];

      if (typeof configuredKey === 'string') {
        return configuredKey;
      }
    }

    return tableDefinition.name ? `${tableDefinition.name}[${key}]` : key;
  };

  const queryKeyAliases = (key: QueryStateKey): string[] => {
    const keys: string[] = [queryKey(key), key];

    if (tableDefinition.name) {
      keys.push(`${tableDefinition.name}[${key}]`);
    }

    if (key === 'view' && tableDefinition.kanban?.queryString?.view) {
      keys.push(tableDefinition.kanban.queryString.view);
    }

    return [...new Set(keys)];
  };

  const visitWithQuery = (updates: Record<string, QueryValue>): void => {
    const url: URL = new URL(
      currentUrl(),
      typeof window === 'undefined' ? 'http://localhost' : window.location.origin,
    );

    Object.entries(updates).forEach(([key, value]: [string, QueryValue]): void => {
      const stateKey: QueryStateKey = key as QueryStateKey;
      const normalizedKey: string = queryKey(stateKey);

      queryKeyAliases(stateKey).forEach((alias: string): void => {
        url.searchParams.delete(alias);

        [...url.searchParams.keys()]
          .filter((currentKey: string): boolean => currentKey.startsWith(`${alias}[`))
          .forEach((currentKey: string): void => url.searchParams.delete(currentKey));
      });

      if (value === null || value === '') {
        return;
      }

      if (Array.isArray(value) && value.length === 0) {
        if (stateKey === 'sticky') {
          url.searchParams.set(normalizedKey, '');
        }

        return;
      }

      if (Array.isArray(value)) {
        value.forEach((item: string, index: number): void =>
          url.searchParams.append(`${normalizedKey}[${index}]`, item),
        );
        return;
      }

      url.searchParams.set(normalizedKey, String(value));
    });

    visitUrl(`${url.pathname}${url.search}`);
  };

  export const switchView = (view: string): void => {
    activeView = view;
    onViewChange?.(view);

    if (autoVisit) {
      visitWithQuery({ view });
    }
  };

  const updateSearch = (value: string): void => {
    clearSelection();
    tableApi.setSearch(value);
    onSearchChange?.(value);

    if (!autoVisit) {
      return;
    }

    if (searchTimeoutId) {
      clearTimeout(searchTimeoutId);
    }

    searchTimeoutId = setTimeout((): void => {
      visitWithQuery({ search: value, page: null, cursor: null });
    }, searchDebounce);
  };

  const updatePerPage = (value: number): void => {
    tableApi.setPerPage(value);
    onPerPageChange?.(value);

    if (autoVisit) {
      visitWithQuery({
        perPage: value === pagination.defaultPerPage ? null : value,
        page: null,
        cursor: null,
      });
    }
  };

  const sortColumn = (payload: SortPayload): void => {
    tableApi.setSort(payload.column.attribute, payload.direction);

    if (!autoVisit) {
      return;
    }

    visitWithQuery({
      sort: payload.column.attribute,
      direction: payload.direction,
      page: null,
      cursor: null,
    });
  };

  const currentQueryValue = (key: QueryStateKey): string | null => {
    if (typeof window === 'undefined') {
      return null;
    }

    const url: URL = new URL(currentUrl(), window.location.origin);

    for (const alias of queryKeyAliases(key)) {
      const value: string | null = url.searchParams.get(alias);

      if (value) {
        return value;
      }
    }

    return null;
  };

  const currentDirection = (): 'asc' | 'desc' | null => {
    const value: string | null = sorting.direction ?? currentQueryValue('direction');

    return value === 'asc' || value === 'desc' ? value : null;
  };

  const visitPage = (url: string | null): void => {
    onPageClick?.(url);

    if (autoVisit && url) {
      visitUrl(url);
    }
  };

  const hiddenColumnAttributes = (overrideColumns?: TableColumn[]): string[] => {
    const activeVisible = overrideColumns ?? visibleColumns;
    return tableDefinition.columns
      .filter(
        (column: TableColumn): boolean =>
          !activeVisible.some((visibleColumn: TableColumn): boolean => visibleColumn.attribute === column.attribute),
      )
      .map((column: TableColumn): string => column.attribute);
  };

  const stickyColumnAttributes = (): string[] =>
    visibleColumns
      .filter((column: TableColumn): boolean => tableApi.isColumnSticky(column.attribute))
      .map((column: TableColumn): string => column.attribute);

  const currentExportState = (): TableState => {
    const exportState: TableState = {
      page: pagination.currentPage,
      perPage: pagination.perPage,
      cursor: null,
      search: localSearch,
      sort: sorting.column,
      direction: currentDirection(),
      columns: hiddenColumnAttributes(),
      sticky: stickyColumnAttributes(),
    };

    const stateFilters = tableDefinition.state?.filters;
    if (stateFilters !== undefined && stateFilters !== null) {
      exportState.filters = stateFilters;
    }

    return exportState;
  };

  const syncColumnsQuery = (overrideColumns?: TableColumn[]): void => {
    if (!autoVisit) {
      return;
    }

    const cols: string[] = hiddenColumnAttributes(overrideColumns);

    visitWithQuery({
      columns: cols.length === 0 ? null : cols,
    });
  };

  export const toggleColumnVisibility = (attribute: string): void => {
    const nextVisible = tableApi.columns.filter((c) => {
      if (c.attribute === attribute && c.toggleable) {
        return !tableApi.isColumnVisible(attribute);
      }
      return tableApi.isColumnVisible(c.attribute);
    });
    tableApi.toggleColumnVisibility(attribute);
    syncColumnsQuery(nextVisible);
  };

  const hideColumn = (column: TableColumn): void => {
    if (!tableApi.isColumnVisible(column.attribute)) {
      return;
    }

    const nextVisible = visibleColumns.filter((c) => c.attribute !== column.attribute);
    tableApi.setColumnVisibility(column.attribute, false);
    syncColumnsQuery(nextVisible);
  };

  const toggleColumnSticky = async (column: TableColumn): Promise<void> => {
    const nextSticky = !tableApi.isColumnSticky(column.attribute);
    tableApi.toggleColumnSticky(column.attribute);

    if (autoVisit) {
      const nextStickies = visibleColumns
        .filter((c) => (c.attribute === column.attribute ? nextSticky : tableApi.isColumnSticky(c.attribute)))
        .map((c) => c.attribute);
      visitWithQuery({
        sticky: nextStickies,
      });
    }
  };

  const toggleRowSelection = (row: T): void => {
    const key: TableRowKey | null = rowKey(row);

    if (key === null) {
      return;
    }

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

  const setSearch = (value: string): void => updateSearch(value);
  const setPerPage = (value: number): void => updatePerPage(value);

  const setSort = (column: TableColumn | string | null, direction: 'asc' | 'desc' | null = 'asc'): void => {
    const attribute: string | null = column === null ? null : columnAttribute(column);
    tableApi.setSort(attribute, direction);

    if (!autoVisit) {
      return;
    }

    visitWithQuery({
      sort: attribute,
      direction: attribute === null ? null : direction,
      page: null,
      cursor: null,
    });
  };

  const toggleColumn = (column: TableColumn | string): void => {
    toggleColumnVisibility(columnAttribute(column));
  };

  const setColumnSticky = async (column: TableColumn | string, sticky: boolean): Promise<void> => {
    const attr = columnAttribute(column);
    tableApi.setColumnSticky(attr, sticky);
    await measureStickyOffsets();

    if (autoVisit) {
      const nextStickies = visibleColumns
        .filter((c) => (c.attribute === attr ? sticky : tableApi.isColumnSticky(c.attribute)))
        .map((c) => c.attribute);
      visitWithQuery({
        sticky: nextStickies,
      });
    }
  };

  const makeSticky = (column: TableColumn | string): Promise<void> => setColumnSticky(column, true);
  const removeSticky = (column: TableColumn | string): Promise<void> => setColumnSticky(column, false);

  const reorderColumns = (order: string[]): void => {
    tableApi.reorderColumns(order);
  };

  const putState = (nextState: Partial<TableDefinition<T>['state']>): void => {
    if (typeof nextState.search === 'string') {
      setSearch(nextState.search);
    }

    if (typeof nextState.perPage === 'number') {
      setPerPage(nextState.perPage);
    }

    if (typeof nextState.sort === 'string' || nextState.sort === null) {
      const direction: 'asc' | 'desc' | null =
        nextState.direction === 'asc' || nextState.direction === 'desc' ? nextState.direction : null;
      setSort(nextState.sort, direction);
    }

    if (nextState.columns && typeof nextState.columns === 'object' && !Array.isArray(nextState.columns)) {
      Object.entries(nextState.columns).forEach(([attribute, visible]: [string, boolean]): void => {
        if (typeof visible === 'boolean') {
          tableApi.setColumnVisibility(attribute, visible);
        }
      });
      syncColumnsQuery();
    }

    if (Array.isArray(nextState.sticky)) {
      tableDefinition.columns.forEach((column: TableColumn): void => {
        tableApi.setColumnSticky(column.attribute, nextState.sticky?.includes(column.attribute) ?? false);
      });
      void measureStickyOffsets();

      if (autoVisit) {
        visitWithQuery({
          sticky: nextState.sticky,
        });
      }
    }
  };

  const toggleItem = (key: TableRowKey | '*'): void => {
    if (key === '*') {
      toggleAllVisibleRows();
      return;
    }

    const row: T | undefined = rows.find((currentRow: T): boolean => rowKey(currentRow) === key);

    if (row) {
      toggleRowSelection(row);
    }
  };

  const performAction = (action: TableAction, keys?: TableRowKey[]): void => {
    actionsApi.performAction(action, keys ?? selectedRowKeys, selectionMode);
  };

  const cellValueFor = (row: T, column: TableColumn, rowIndex: number): TableCellValue =>
    (column.type === 'serial-number' ? rowNumberStart + rowIndex : row[columnAttribute(column)]) as TableCellValue;

  const resolvedHeaderRenderers = $derived.by(() => {
    const map: Record<string, Snippet<[{ column: TableColumn }]> | undefined> = {
      ...(renderHeaders ?? {}),
    };
    if (slots) {
      for (const [key, val] of Object.entries(slots)) {
        if (key.startsWith('header(') && key.endsWith(')') && typeof val === 'function') {
          map[key] = val as Snippet<[{ column: TableColumn }]>;
        }
      }
    }
    return map;
  });

  const resolvedCellRenderers = $derived.by(() => {
    const map: Record<
      string,
      Snippet<[{ column: TableColumn; row: T; rowIndex: number; value: TableCellValue }]> | undefined
    > = {
      ...(renderCells ?? {}),
    };
    if (slots) {
      for (const [key, val] of Object.entries(slots)) {
        if (key.startsWith('cell(') && key.endsWith(')') && typeof val === 'function') {
          map[key] = val as Snippet<[{ column: TableColumn; row: T; rowIndex: number; value: TableCellValue }]>;
        }
      }
    }
    return map;
  });

  const resolvedFilterSlots = $derived.by<FilterSlotsMap>(() => {
    const map: FilterSlotsMap = { ...(renderFilter ?? {}) };
    if (slots) {
      for (const [key, val] of Object.entries(slots)) {
        if ((key.startsWith('filter(') || key.startsWith('filter-')) && typeof val === 'function') {
          map[key] = val as CustomFilterRenderer;
        }
      }
    }
    return map;
  });

  const toolbarRenderer = $derived(renderToolbar ?? slots?.toolbar);
  const beforeSearchSlot = $derived(beforeSearch ?? slots?.beforeSearch);
  const afterSearchSlot = $derived(afterSearch ?? slots?.afterSearch);
  const beforeActionsSlot = $derived(beforeActions ?? slots?.beforeActions);
  const afterActionsSlot = $derived(afterActions ?? slots?.afterActions);
  const viewSwitcherRenderer = $derived(renderViewSwitcher ?? slots?.['view-switcher']);
  const columnToggleRenderer = $derived(renderColumnToggle ?? slots?.['column-toggle']);
  const exportsRenderer = $derived(renderExports ?? slots?.exports);
  const actionsRenderer = $derived(renderActions ?? slots?.actions);
  const filterButtonRenderer = $derived(renderFilterButton ?? slots?.['filter-button']);
  const filterHeaderRenderer = $derived(renderFilterHeader ?? slots?.['filter-header']);
  const filtersRenderer = $derived(renderFilters ?? slots?.filters);
  const filterPanelRenderer = $derived(renderFilterPanel ?? slots?.['filter-panel']);
  const kanbanRenderer = $derived(renderKanban ?? slots?.kanban);
  const kanbanColumnRenderer = $derived(renderKanbanColumn ?? slots?.['kanban-column']);
  const kanbanHeaderRenderer = $derived(renderKanbanHeader ?? slots?.['kanban-header']);
  const kanbanCardRenderer = $derived(renderKanbanCard ?? slots?.['kanban-card']);
  const kanbanEmptyRenderer = $derived(renderKanbanEmpty ?? slots?.['kanban-empty']);
  const kanbanFooterRenderer = $derived(renderKanbanFooter ?? slots?.['kanban-footer']);
  const tableRenderer = $derived(renderTable ?? slots?.table);
  const theadRenderer = $derived(renderThead ?? slots?.thead);
  const headerRenderer = $derived(renderHeader ?? slots?.header);
  const loadingStateRenderer = $derived(renderLoadingState ?? slots?.loadingState);
  const tbodyRenderer = $derived(renderTbody ?? slots?.tbody);
  const rowRenderer = $derived(renderRow ?? slots?.row);
  const emptyStateRenderer = $derived(renderEmptyState ?? slots?.emptyState);
  const paginationRenderer = $derived(renderPagination ?? slots?.pagination);

  const filterComponentsMap = $derived<CustomFilterComponentMap>(filterComponents ?? {});

  provideTableContext(() => tableDefinition);
  provideCustomActionHandler(() => handleCustomAction);
  provideFilterSlots(() => resolvedFilterSlots);
  provideCustomFilterComponents(() => filterComponentsMap);

  const getState = (): Readonly<UseTableState<T>> => tableApi.state;
  const getRows = (): T[] => rows;
  const getColumns = (): TableDefinition<T>['columns'] => columns;
  const getVisibleColumns = (): TableColumn[] => visibleColumns;
  const getHideableColumns = (): TableColumn[] => hideableColumns;
  const getPagination = (): TablePagination => pagination;
  const getSorting = (): TableSorting => sorting;
  const getSearch = (): string => localSearch;
  const getActiveView = (): string => activeView;
  const getAvailableViews = (): string[] => availableViews;
  const getHasBulkActions = (): boolean => bulkActions.length > 0;
  const getHasFilters = (): boolean => Boolean(tableDefinition.hasFilters);
  const getIsFiltersOpen = (): boolean => isFiltersOpen;
  const getIsLargeScreen = (): boolean => isLargeScreen;
  const getHasSelectableRows = (): boolean => hasSelectableRows;
  const getSelectedItems = (): TableRowKey[] => selectedRowKeys;
  const getSelectedRows = (): TableRowKey[] => selectedRowKeys;
  const getAllItemsAreSelected = (): boolean => allVisibleRowsSelected;
  const getIsNavigating = (): boolean => isLoading;
  const getIsPerformingAction = (): boolean => actionsApi.isPerformingAction;

  export {
    actionsApi,
    getState,
    getRows,
    getColumns,
    getVisibleColumns,
    getHideableColumns,
    getPagination,
    getSorting,
    getSearch,
    getActiveView,
    getAvailableViews,
    getHasBulkActions,
    getHasFilters,
    getIsFiltersOpen,
    getIsLargeScreen,
    getHasSelectableRows,
    getSelectedItems,
    getSelectedRows,
    getAllItemsAreSelected,
    getIsNavigating,
    getIsPerformingAction,
    setSearch,
    setPerPage,
    setSort,
    toggleColumn,
    setColumnSticky,
    makeSticky,
    removeSticky,
    reorderColumns,
    putState,
    toggleItem,
    clearSelection,
    performAction,
  };
</script>

{#snippet selectionHeaderPrefix()}
  {#if selectable}
    <th class={tableConfig.classes.selectionHeader}>
      <CommonCheckbox
        checked={allVisibleRowsSelected}
        disabled={!hasSelectableRows}
        ariaLabel={tableConfig.labels.selectAllRows}
        onChange={toggleAllVisibleRows}
      />
    </th>
  {/if}
{/snippet}

<div class="flex w-full min-w-0 gap-4">
  <div class="min-w-0 flex-1 overflow-x-auto">
    <section
      class={tableRootClasses}
      data-dark-mode={darkMode.isDark ? 'enabled' : 'disabled'}
      data-dark-class={tableConfig.darkMode.class}
      data-dark-attribute={tableConfig.darkMode.attribute}
      data-test="zonvoir-table"
    >
      <div class="zonvoir-table-wrapper flex w-full items-start overflow-hidden">
        <div class="flex min-w-0 flex-1 flex-col transition-all duration-300">
          <header class={tableConfig.classes.toolbar}>
            <h2 class="sr-only">{tableDefinition.name}</h2>

            {#if toolbarRenderer}
              {@render toolbarRenderer({ table: tableDefinition, tableApi })}
            {:else}
              <div class={tableConfig.classes.toolbarContent}>
                <div class={tableConfig.classes.toolbarSearch}>
                  {@render beforeSearchSlot?.()}
                  <label class={[tableConfig.classes.search, 'group'].join(' ')}>
                    <span class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400 transition-colors group-focus-within:text-[var(--zt-primary,#64748b)]">
                      <CommonIcon icon="search" class="h-4 w-4" />
                    </span>
                    <input
                      name="search"
                      value={localSearch}
                      type="search"
                      autocomplete="off"
                      class={tableConfig.classes.searchInput}
                      placeholder={tableConfig.labels.search}
                      oninput={(e) => updateSearch(e.currentTarget.value)}
                    />
                  </label>
                  {@render afterSearchSlot?.()}
                </div>

                <div class={tableConfig.classes.toolbarActions}>
                  {@render beforeActionsSlot?.()}

                  {#if viewSwitcherRenderer}
                    {@render viewSwitcherRenderer({
                      activeView,
                      availableViews,
                      setView: switchView,
                    })}
                  {:else if hasMultipleViews}
                    <KanbanViewSwitcher
                      {activeView}
                      {availableViews}
                      onUpdateActiveView={switchView}
                    />
                  {/if}

                  {#if columnToggleRenderer}
                    {@render columnToggleRenderer({ tableApi })}
                  {:else if activeView === 'table' && showColumnToggle && hideableColumns.length > 0}
                    <ToggleColumnsDropdown
                      columns={hideableColumns}
                      allColumns={tableApi.columns ?? tableDefinition.columns}
                      isColumnVisible={tableApi.isColumnVisible}
                      reorderable={canReorderColumns}
                      table={tableDefinition}
                      {tableApi}
                      onToggle={toggleColumnVisibility}
                      onReorder={handleReorder}
                    />
                  {/if}

                  {#if exportsRenderer}
                    {@render exportsRenderer({
                      table: tableDefinition,
                      selectedKeys: selectedRowKeys,
                      state: currentExportState(),
                    })}
                  {:else}
                    <TableExports
                      exports={exportActions}
                      selectedKeys={selectedRowKeys}
                      state={currentExportState()}
                    />
                  {/if}

                  {#if actionsRenderer}
                    {@render actionsRenderer({ table: tableDefinition, tableApi })}
                  {:else if bulkActions.length > 0}
                    <div class={tableConfig.classes.bulkActions} data-test="bulk-actions">
                      <TableBulkActions
                        actions={bulkActions}
                        table={tableDefinition}
                        selectedKeys={selectedRowKeys}
                        {selectionMode}
                      />
                    </div>
                  {/if}

                  {@render afterActionsSlot?.()}

                  {#if filterButtonRenderer}
                    {@render filterButtonRenderer({
                      table: tableDefinition,
                      open: isFiltersOpen,
                      toggle: toggleFilters,
                      tableApi,
                    })}
                  {:else if tableHasFilters}
                    <TableFilterButton
                      open={isFiltersOpen}
                      table={tableDefinition}
                      onToggle={toggleFilters}
                    />
                  {/if}
                </div>
              </div>
            {/if}
          </header>

          {#if (isFiltersOpen && tableFilterLayout === 'header') || filterHeaderRenderer}
            {#if filterHeaderRenderer}
              {@render filterHeaderRenderer({
                table: tableDefinition,
                open: isFiltersOpen,
                close: closeFilters,
                tableApi,
              })}
            {:else if tableHasFilters && isFiltersOpen && tableFilterLayout === 'header'}
              <TableFilterHeader
                open={isFiltersOpen}
                table={tableDefinition}
                {autoVisit}
                onClose={closeFilters}
                onFilterChange={(filters) => onFilterChange?.(filters)}
              />
            {/if}
          {/if}

          {#if activeView === 'kanban'}
            <div class="p-4" data-test="kanban-view-container">
              {#if kanbanRenderer}
                {@render kanbanRenderer({
                  kanban: tableDefinition.kanban,
                  table: tableDefinition,
                  tableApi,
                })}
              {:else if tableDefinition.kanban}
                <KanbanBoard
                  kanban={tableDefinition.kanban}
                  table={tableDefinition}
                  {autoVisit}
                  renderColumn={kanbanColumnRenderer}
                  renderHeader={kanbanHeaderRenderer}
                  renderCard={kanbanCardRenderer}
                  renderEmpty={kanbanEmptyRenderer}
                  renderFooter={kanbanFooterRenderer}
                  {onCardMove}
                  {onCardReorder}
                  {onCardClick}
                  {onCardColumnClick}
                  {onCardColumnUpdated}
                  {onColumnReorder}
                  {onEditError}
                  onError={onKanbanError}
                />
              {/if}
            </div>
          {:else}
            <div class={tableConfig.classes.scroll} data-test="table-scroll-container">
              {#if tableRenderer}
                {@render tableRenderer({
                  columns: visibleColumns,
                  rows,
                  table: tableDefinition,
                  tableApi,
                })}
              {:else}
                <table bind:this={tableElement} class={tableConfig.classes.table}>
                  {#if theadRenderer}
                    {@render theadRenderer({
                      columns: visibleColumns,
                      sorting,
                      sticky: stickyHeader,
                      stickyOffsets,
                      stickySides,
                      isColumnSticky,
                      sortColumn,
                      toggleColumnSticky,
                      hideColumn,
                      selectable,
                      allVisibleRowsSelected,
                      hasSelectableRows,
                      toggleAllVisibleRows,
                    })}
                  {:else}
                    <TableHeader
                      columns={visibleColumns}
                      allColumns={tableApi.columns ?? tableDefinition.columns}
                      {sorting}
                      sticky={stickyHeader}
                      {stickyOffsets}
                      {stickySides}
                      {isColumnSticky}
                      reorderable={canReorderColumns}
                      table={tableDefinition}
                      {tableApi}
                      renderHeader={headerRenderer}
                      headerRenderers={resolvedHeaderRenderers}
                      onSort={sortColumn}
                      onStick={toggleColumnSticky}
                      onHide={hideColumn}
                      onReorder={handleReorder}
                      prefix={selectable ? selectionHeaderPrefix : undefined}
                    />
                  {/if}

                  {#if isLoading && loadingStateRenderer}
                    <tbody>
                      {@render loadingStateRenderer({
                        table: tableDefinition,
                        tableApi,
                        columns: visibleColumns,
                        colspan: visibleColumnCount,
                      })}
                    </tbody>
                  {:else if isLoading}
                    <LoadingState colspan={visibleColumnCount} message={tableConfig.labels.loading} />
                  {:else if tableError}
                    <TableErrorState
                      title={tableError.title}
                      message={tableError.message}
                      icon={tableError.icon}
                      retry={tableError.retry}
                      action={tableError.action ?? null}
                      colspan={visibleColumnCount}
                      onRetry={retryTable}
                    />
                  {:else if hasRows}
                    {#if tbodyRenderer}
                      {@render tbodyRenderer({
                        columns: visibleColumns,
                        rows,
                        table: tableDefinition,
                        tableApi,
                        stickyOffsets,
                        stickySides,
                        rowNumberStart,
                        autoVisit,
                        hasCellClickListener,
                        handleRowClick,
                        handleCellClick,
                        selectable,
                        rowKey,
                        selectedRows: selectedRowSet,
                        toggleRowSelection,
                      })}
                    {:else}
                      <TableBody
                        columns={visibleColumns}
                        {rows}
                        table={tableDefinition}
                        {stickyOffsets}
                        {stickySides}
                        {rowNumberStart}
                        {autoVisit}
                        {hasCellClickListener}
                        onRowClick={handleRowClick}
                        onCellClick={handleCellClick}
                        {onCellUpdated}
                        {onEditError}
                      >
                        {#snippet renderRow({ row, rowIndex, columns: bodyCols })}
                          {#if rowRenderer}
                            {@render rowRenderer({
                              row,
                              rowIndex,
                              columns: bodyCols,
                              table: tableDefinition,
                              tableApi,
                            })}
                          {:else}
                            {#if selectable}
                              <td
                                class={[
                                  tableConfig.classes.selectionCell,
                                  rowKey(row) !== null && selectedRowSet.has(rowKey(row)!)
                                    ? 'shadow-[inset_4px_0_0_0_rgb(209_213_219)]'
                                    : '',
                                ]
                                  .filter(Boolean)
                                  .join(' ')}
                              >
                                <CommonCheckbox
                                  checked={rowKey(row) !== null && selectedRowSet.has(rowKey(row)!)}
                                  disabled={row._selectable === false || rowKey(row) === null}
                                  ariaLabel={tableConfig.labels.selectRow}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={() => toggleRowSelection(row)}
                                />
                              </td>
                            {/if}
                            {#each visibleColumns as column (column.attribute)}
                              {@const value = cellValueFor(row, column, rowIndex)}
                              {@const cellRenderer =
                                resolvedCellRenderers[column.attribute] ??
                                resolvedCellRenderers[`cell(${column.attribute})`]}
                              <TableCell
                                {column}
                                {row}
                                {value}
                                clickable
                                {autoVisit}
                                hasClickListener={hasCellClickListener}
                                stickyOffset={stickyOffsets[column.attribute]}
                                stickySide={stickySides[column.attribute]}
                                onClick={handleForwardedCellClick}
                              >
                                {#if cellRenderer}
                                  {@render cellRenderer({ column, row, rowIndex, value })}
                                {:else if hasEditor(row, column)}
                                  <EditableValue
                                    {column}
                                    {row}
                                    tableClass={typeof tableDefinition.meta.table === 'string' ? tableDefinition.meta.table : null}
                                    tableName={tableDefinition.name}
                                    {autoVisit}
                                    onInteraction={(event) =>
                                      handleForwardedCellClick({
                                        name:
                                          row._column_editing?.[columnAttribute(column)]?.emit ??
                                          column.editor?.emit ??
                                          'cell-click',
                                        row,
                                        column,
                                        value,
                                        event: event as MouseEvent,
                                      })}
                                    onUpdated={(payload) => onCellUpdated?.({ row, column, ...payload })}
                                    onError={(message) => onEditError?.(message)}
                                  >
                                    {#snippet children({ row: editedRow })}
                                      <CellValue
                                        {column}
                                        row={editedRow}
                                        {rowIndex}
                                        {rowNumberStart}
                                      />
                                    {/snippet}
                                  </EditableValue>
                                {:else}
                                  <CellValue
                                    {column}
                                    {row}
                                    {rowIndex}
                                    {rowNumberStart}
                                  />
                                {/if}
                              </TableCell>
                            {/each}
                          {/if}
                        {/snippet}
                      </TableBody>
                    {/if}
                  {:else if emptyStateRenderer}
                    <EmptyState colspan={visibleColumnCount}>
                      {@render emptyStateRenderer({
                        table: tableDefinition,
                        tableApi,
                        emptyState,
                        action: emptyState.action ?? null,
                        columns: visibleColumns,
                        rows,
                        colspan: visibleColumnCount,
                      })}
                    </EmptyState>
                  {:else}
                    <EmptyState
                      title={emptyState.title}
                      message={emptyState.message}
                      icon={emptyState.icon}
                      action={emptyState.action ?? null}
                      colspan={visibleColumnCount}
                    />
                  {/if}
                </table>
              {/if}
            </div>

            {#if pagination.enabled}
              <footer class={tableConfig.classes.paginationContainer}>
                {#if paginationRenderer}
                  {@render paginationRenderer({ pagination, table: tableDefinition, tableApi })}
                {:else}
                  <TablePaginationComponent
                    {selectable}
                    selectedRows={selectedRowSet}
                    {pagination}
                    onPerPageChange={updatePerPage}
                    onPageClick={visitPage}
                  />
                {/if}
              </footer>
            {/if}
          {/if}
        </div>
      </div>
    </section>
  </div>

  {#if (isFiltersOpen && tableFilterLayout !== 'header') || filtersRenderer || filterPanelRenderer}
    {#if filtersRenderer}
      {@render filtersRenderer({
        table: tableDefinition,
        open: isFiltersOpen,
        close: closeFilters,
        layout: tableFilterLayout,
        isLargeScreen,
        tableApi,
      })}
    {:else if filterPanelRenderer}
      {@render filterPanelRenderer({
        table: tableDefinition,
        open: isFiltersOpen,
        close: closeFilters,
        isLargeScreen,
        tableApi,
      })}
    {:else if isFiltersOpen && tableHasFilters && tableFilterLayout !== 'header'}
      {#if (tableFilterLayout === 'drawer' || tableFilterLayout === 'panel') && isLargeScreen}
        <div class="w-[320px] rounded-lg shrink-0 ml-2">
          <TableFilterPanel
            open={isFiltersOpen}
            table={tableDefinition}
            {autoVisit}
            onClose={closeFilters}
            onFilterChange={(filters) => onFilterChange?.(filters)}
          />
        </div>
      {:else if tableFilterLayout === 'drawer' || tableFilterLayout === 'panel'}
        <TableFilterDrawer
          open={isFiltersOpen}
          table={tableDefinition}
          {autoVisit}
          onClose={closeFilters}
          onFilterChange={(filters) => onFilterChange?.(filters)}
        />
      {/if}
    {/if}
  {/if}
</div>

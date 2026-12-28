<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { UseKanbanReturn } from '../../hooks/useKanban.svelte.js';
  import type {
    CardColumnUpdatedPayload,
    KanbanCardClickPayload,
    KanbanCardColumnClickPayload,
    KanbanCardPayload,
    KanbanColumnPayload,
    KanbanPayload,
    TableDefinition,
    TableEmptyState,
  } from '../../types/table.js';
  import type { KanbanCardSlotProps } from './KanbanCardList.svelte';

  export interface KanbanBoardProps {
    kanban: KanbanPayload;
    table?: TableDefinition;
    autoVisit?: boolean;
    renderColumn?: Snippet<[{ column: KanbanColumnPayload }]>;
    renderHeader?: Snippet<[{ column: KanbanColumnPayload }]>;
    renderCard?: Snippet<[KanbanCardSlotProps]>;
    renderEmpty?: Snippet<[{ column: KanbanColumnPayload; emptyState: TableEmptyState }]>;
    renderFooter?: Snippet<[{ column: KanbanColumnPayload }]>;
    onCardMove?: (payload: {
      cardId: string | number;
      fromColumn: string;
      toColumn: string;
      card?: KanbanCardPayload;
    }) => void;
    onCardReorder?: (payload: { column: string; ids: Array<string | number> }) => void;
    onCardClick?: (payload: KanbanCardClickPayload) => void;
    onCardColumnClick?: (payload: KanbanCardColumnClickPayload) => void;
    onCardColumnUpdated?: (payload: CardColumnUpdatedPayload) => void;
    onColumnReorder?: (columnKeys: string[]) => void;
    onLoadMore?: (payload: { column: string; page: number }) => void;
    onEditError?: (message: string) => void;
    onError?: (error: string) => void;
  }

  export type KanbanBoardRef = Pick<
    UseKanbanReturn,
    | 'moveCard'
    | 'reorderCards'
    | 'reorderColumns'
    | 'updateCard'
    | 'loadMore'
    | 'appendCards'
    | 'clearError'
  > & {
    kanbanApi: UseKanbanReturn;
    getColumns: () => KanbanColumnPayload[];
  };
</script>

<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity';
  import { useTableConfiguration } from '../../config/tableConfig.svelte.js';
  import { useKanban } from '../../hooks/useKanban.svelte.js';
  import { normalizeTable } from '../../helpers/normalizeTable.js';
  import { syncKanbanHistory } from '../../helpers/syncKanbanHistory.js';
  import { openExternalUrl, safeNavigationUrl } from '../../helpers/safeUrl.js';
  import { visitUrl } from '../../helpers/visitUrl.js';
  import KanbanColumn from './KanbanColumn.svelte';
  import CommonIcon from '../Common/CommonIcon.svelte';

  function currentUrl(): string {
    return typeof window === 'undefined'
      ? '/'
      : `${window.location.pathname}${window.location.search}`;
  }

  let {
    kanban,
    table,
    autoVisit = true,
    renderColumn,
    renderHeader,
    renderCard,
    renderEmpty,
    renderFooter,
    onCardMove,
    onCardReorder,
    onCardClick,
    onCardColumnClick,
    onCardColumnUpdated,
    onColumnReorder,
    onLoadMore,
    onEditError,
    onError,
  }: KanbanBoardProps = $props();

  const tableConfig = $derived(useTableConfiguration());
  let historySyncChain: Promise<void> = Promise.resolve();

  const resolvedTable: TableDefinition = $derived.by(() => {
    if (table) return table;
    return normalizeTable({
      name: kanban.name ?? '',
      columns: kanban.cardColumns ?? [],
      kanban,
      meta: { table: kanban.table },
    });
  });

  const kanbanDatasetKey = $derived.by(() => {
    const url = new URL(
      currentUrl(),
      typeof window === 'undefined' ? 'http://localhost' : window.location.origin,
    );
    const columnsQueryBase = kanban.queryString?.columns ?? 'kanban[columns]';
    for (const key of [...url.searchParams.keys()]) {
      if (key.startsWith(`${columnsQueryBase}[`)) url.searchParams.delete(key);
    }
    return url.searchParams.toString();
  });

  let loadingColumns = $state<Set<string>>(new Set());
  const pendingColumnLoads: Array<{ column: string; page: number }> = [];
  let activeColumnLoad: { column: string; page: number } | null = null;

  let activeDragCardId = $state<string | number | null>(null);
  let activeDragSourceColumn = $state<string | null>(null);
  let activeDragCard = $state<KanbanCardPayload | null>(null);
  let activeDragColumnKey = $state<string | null>(null);

  const queueHistorySync = (nextColumns: KanbanColumnPayload[]): Promise<void> => {
    historySyncChain = historySyncChain
      .catch(() => undefined)
      .then(() => syncKanbanHistory(kanban, resolvedTable, nextColumns))
      .catch(() => undefined);
    return historySyncChain;
  };

  const setColumnLoading = (columnKey: string, loading: boolean): void => {
    if (loading) {
      if (loadingColumns.has(columnKey)) return;
      const next = new SvelteSet(loadingColumns);
      next.add(columnKey);
      loadingColumns = next;
    } else {
      if (!loadingColumns.has(columnKey)) return;
      const next = new SvelteSet(loadingColumns);
      next.delete(columnKey);
      loadingColumns = next;
    }
  };

  const visitNextColumnPage = (): void => {
    if (activeColumnLoad !== null) {
      return;
    }

    const payload = pendingColumnLoads.shift();
    if (!payload) {
      return;
    }

    const column = columns.find((item) => item.key === payload.column);
    if (!column || !column.pagination.hasMore || column.pagination.page >= payload.page) {
      visitNextColumnPage();
      return;
    }

    activeColumnLoad = payload;
    setColumnLoading(payload.column, true);

    const url = new URL(
      currentUrl(),
      typeof window === 'undefined' ? 'http://localhost' : window.location.origin,
    );
    const columnsQueryBase = kanban.queryString?.columns ?? 'kanban[columns]';
    url.searchParams.set(`${columnsQueryBase}[${payload.column}][page]`, String(payload.page));

    visitUrl(`${url.pathname}${url.search}`, {
      preserveState: true,
      preserveScroll: true,
      preserveUrl: true,
      onFinish: () => {
        setColumnLoading(payload.column, false);
        activeColumnLoad = null;
        visitNextColumnPage();
      },
    });
  };

  const handleLoadMore = (payload: { column: string; page: number }): void => {
    if (
      (activeColumnLoad?.column === payload.column && activeColumnLoad.page === payload.page) ||
      pendingColumnLoads.some((item) => item.column === payload.column)
    ) {
      return;
    }

    onLoadMore?.(payload);

    if (!autoVisit) {
      return;
    }

    pendingColumnLoads.push(payload);
    visitNextColumnPage();
  };

  const kanbanApi = useKanban(
    () => kanban,
    () => ({
      labels: tableConfig.labels,
      table: resolvedTable,
      useInertia: autoVisit,
      dataKey: kanbanDatasetKey,
      onCardMoved: (payload) => onCardMove?.(payload),
      onCardReordered: (payload) => onCardReorder?.(payload),
      onColumnsReordered: (columnKeys) => onColumnReorder?.(columnKeys),
      onHistorySnapshot: (committedColumns) => queueHistorySync(committedColumns),
      onLoadMore: (payload) => handleLoadMore(payload),
      onError: (error) => onError?.(error),
    }),
  );

  const columns = $derived(kanbanApi.columns);
  const inFlightCardIds = $derived(kanbanApi.inFlightCardIds);
  const errorMessage = $derived(kanbanApi.errorMessage);
  const statusMessage = $derived(kanbanApi.statusMessage);
  const canMove = $derived(kanbanApi.canMove);
  const canReorderCards = $derived(kanbanApi.canReorderCards);
  const canReorderColumns = $derived(kanbanApi.canReorderColumns);
  const isValidDestination = (card: KanbanCardPayload, destKey: string): boolean =>
    kanbanApi.isValidDestination(card, destKey);
  const updateCard: UseKanbanReturn['updateCard'] = (...args) => kanbanApi.updateCard(...args);
  const moveCard: UseKanbanReturn['moveCard'] = (...args) => kanbanApi.moveCard(...args);
  const reorderCards: UseKanbanReturn['reorderCards'] = (...args) =>
    kanbanApi.reorderCards(...args);
  const reorderColumns: UseKanbanReturn['reorderColumns'] = (...args) =>
    kanbanApi.reorderColumns(...args);
  const appendCards: UseKanbanReturn['appendCards'] = (...args) => kanbanApi.appendCards(...args);
  const loadMore: UseKanbanReturn['loadMore'] = (...args) => kanbanApi.loadMore(...args);
  const clearError: UseKanbanReturn['clearError'] = () => kanbanApi.clearError();
  const handleDismissError = (): void => {
    clearError();
  };
  const getColumns = (): KanbanColumnPayload[] => kanbanApi.columns;

  const isColumnValidDropTarget = (column: KanbanColumnPayload): boolean => {
    if (!activeDragCard) {
      return false;
    }

    if (activeDragSourceColumn === column.key) {
      return canReorderCards && activeDragCard.allowed?.reorder !== false;
    }

    return canMove && isValidDestination(activeDragCard, column.key);
  };

  const handleCardDragStart = (card: KanbanCardPayload, sourceColumnKey: string): void => {
    activeDragCardId = card.id;
    activeDragSourceColumn = sourceColumnKey;
    activeDragCard = card;
  };

  const handleCardDragEnd = (): void => {
    activeDragCardId = null;
    activeDragSourceColumn = null;
    activeDragCard = null;
  };

  const handleCardClick = async (payload: KanbanCardClickPayload): Promise<void> => {
    onCardClick?.(payload);

    if (payload.event.defaultPrevented || !autoVisit) {
      return;
    }

    const configuredUrl = typeof payload.url === 'string' ? { url: payload.url } : payload.url;

    const safeUrl = safeNavigationUrl(configuredUrl?.url);
    if (!configuredUrl || !safeUrl || configuredUrl.disabled || configuredUrl.hidden) {
      return;
    }

    if (configuredUrl.target) {
      openExternalUrl(safeUrl, configuredUrl.target);
      return;
    }

    await historySyncChain;

    visitUrl(safeUrl, {
      method: configuredUrl.method ?? 'get',
      preserveScroll: configuredUrl.preserveScroll ?? false,
      preserveState: configuredUrl.preserveState ?? false,
    });
  };

  const handleCardColumnUpdated = (payload: CardColumnUpdatedPayload): void => {
    const card = updateCard(payload.card.id, payload.column, payload.value, payload.image);
    if (card) onCardColumnUpdated?.({ ...payload, card });
  };

  const handleCardMove = async (
    cardId: string | number,
    destinationColumnKey: string,
    targetIndex?: number,
  ): Promise<void> => {
    await moveCard(cardId, destinationColumnKey, targetIndex);
    handleCardDragEnd();
  };

  const handleCardReorder = async (
    columnKey: string,
    newOrderIds: Array<string | number>,
  ): Promise<void> => {
    await reorderCards(columnKey, newOrderIds);
    handleCardDragEnd();
  };

  const handleColumnDragStart = (_event: DragEvent, columnKey: string): void => {
    activeDragColumnKey = columnKey;
  };

  const handleColumnDragEnd = (): void => {
    activeDragColumnKey = null;
  };

  const computeInsertIndex = (
    fromIndex: number,
    targetIndex: number,
    position: 'left' | 'right',
  ): number => {
    if (position === 'right' && fromIndex > targetIndex) return targetIndex + 1;
    if (position === 'left' && fromIndex < targetIndex) return targetIndex - 1;
    return targetIndex;
  };

  const handleColumnDrop = async (
    targetColumnKey: string,
    position: 'left' | 'right',
  ): Promise<void> => {
    const sourceKey = activeDragColumnKey;
    activeDragColumnKey = null;

    if (!sourceKey || sourceKey === targetColumnKey) {
      return;
    }

    const currentKeys = columns.map((c) => c.key);
    const fromIndex = currentKeys.indexOf(sourceKey);
    const targetIndex = currentKeys.indexOf(targetColumnKey);

    if (fromIndex === -1 || targetIndex === -1) {
      return;
    }

    const toIndex = computeInsertIndex(fromIndex, targetIndex, position);
    const newKeys = [...currentKeys];
    const [removed] = newKeys.splice(fromIndex, 1);
    newKeys.splice(toIndex, 0, removed);

    await reorderColumns(newKeys);
  };

  export {
    kanbanApi,
    getColumns,
    moveCard,
    reorderCards,
    reorderColumns,
    updateCard,
    loadMore,
    appendCards,
    clearError,
  };
</script>

<div class="relative w-full" data-test="kanban-board">
  <div role="status" aria-live="polite" aria-atomic="true" class="sr-only">
    {statusMessage}
  </div>

  {#if errorMessage}
    <div
      class="mb-3 flex items-center justify-between rounded-md bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:border-rose-900/60 dark:text-rose-300"
      data-test="kanban-error-banner"
      role="alert"
    >
      <div class="flex items-center gap-2">
        <CommonIcon icon="heroicons:exclamation-circle" class="h-4 w-4 flex-shrink-0" />
        <span>{errorMessage}</span>
      </div>
      <button
        type="button"
        class="ml-2 font-semibold hover:underline cursor-pointer"
        aria-label={tableConfig.labels.dismissError}
        onclick={handleDismissError}
      >
        {tableConfig.labels.dismiss}
      </button>
    </div>
  {/if}

  <div
    class={tableConfig.classes.kanbanBoard}
    role="region"
    aria-label={tableConfig.labels.kanbanBoardLabel}
    data-test="kanban-board-columns"
  >
    {#each columns as column (column.key)}
      {#if renderColumn}
        <div>{@render renderColumn({ column })}</div>
      {:else}
        <KanbanColumn
          {column}
          allColumns={columns}
          table={resolvedTable}
          emptyState={kanban.emptyState}
          {canMove}
          {canReorderCards}
          {canReorderColumns}
          isValidDropTarget={isColumnValidDropTarget(column)}
          {activeDragCardId}
          {inFlightCardIds}
          isDraggingColumn={activeDragColumnKey === column.key}
          isLoadingMore={loadingColumns.has(column.key)}
          paginationMode={kanban.paginationMode ?? 'infinite'}
          {autoVisit}
          {renderHeader}
          {renderCard}
          {renderEmpty}
          {renderFooter}
          onCardMove={(cardId, destKey, targetIdx) => {
            void handleCardMove(cardId, destKey, targetIdx);
          }}
          onCardReorder={(ids) => {
            void handleCardReorder(column.key, ids);
          }}
          onCardDragStart={handleCardDragStart}
          onCardDragEnd={handleCardDragEnd}
          onCardClick={(payload) => {
            void handleCardClick(payload);
          }}
          {onCardColumnClick}
          onCardColumnUpdated={handleCardColumnUpdated}
          {onEditError}
          onColumnDrop={(targetKey, pos) => {
            void handleColumnDrop(targetKey, pos);
          }}
          onColumnDragStart={handleColumnDragStart}
          onColumnDragEnd={handleColumnDragEnd}
          onLoadMore={() => loadMore(column.key)}
        />
      {/if}
    {/each}
  </div>
</div>

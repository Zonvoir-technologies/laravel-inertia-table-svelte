<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type {
    CardColumnUpdatedPayload,
    KanbanCardClickPayload,
    KanbanCardColumnClickPayload,
    KanbanCardPayload,
    KanbanColumnPayload,
    KanbanPaginationMode,
    TableDefinition,
    TableEmptyState,
  } from '../../types/table.js';
  import type { KanbanCardSlotProps } from './KanbanCardList.svelte';

  export interface KanbanColumnProps {
    column: KanbanColumnPayload;
    allColumns?: KanbanColumnPayload[];
    table?: TableDefinition;
    emptyState?: false | TableEmptyState;
    canMove?: boolean;
    canReorderCards?: boolean;
    canReorderColumns?: boolean;
    isValidDropTarget?: boolean;
    activeDragCardId?: string | number | null;
    inFlightCardIds?: Set<string>;
    isDraggingColumn?: boolean;
    isLoadingMore?: boolean;
    paginationMode?: KanbanPaginationMode;
    autoVisit?: boolean;
    renderHeader?: Snippet<[{ column: KanbanColumnPayload }]>;
    renderCard?: Snippet<[KanbanCardSlotProps]>;
    renderEmpty?: Snippet<[{ column: KanbanColumnPayload; emptyState: TableEmptyState }]>;
    renderFooter?: Snippet<[{ column: KanbanColumnPayload }]>;
    onCardMove?: (cardId: string | number, destinationKey: string, targetIndex?: number) => void;
    onCardReorder?: (cardIds: Array<string | number>) => void;
    onCardDragStart?: (card: KanbanCardPayload, columnKey: string) => void;
    onCardDragEnd?: () => void;
    onCardClick?: (payload: KanbanCardClickPayload) => void;
    onCardColumnClick?: (payload: KanbanCardColumnClickPayload) => void;
    onCardColumnUpdated?: (payload: CardColumnUpdatedPayload) => void;
    onEditError?: (message: string) => void;
    onColumnDrop?: (targetColumnKey: string, position: 'left' | 'right') => void;
    onColumnDragStart?: (event: DragEvent, columnKey: string) => void;
    onColumnDragEnd?: (event: DragEvent) => void;
    onLoadMore?: () => void;
  }
</script>

<script lang="ts">
  import { useTableConfiguration } from '../../config/tableConfig.svelte.js';
  import KanbanCardList from './KanbanCardList.svelte';
  import CommonIcon from '../Common/CommonIcon.svelte';
  import CommonBadge from '../Common/CommonBadge.svelte';

  let {
    column,
    allColumns = [],
    table,
    emptyState = false,
    canMove = true,
    canReorderCards = false,
    canReorderColumns = false,
    isValidDropTarget = false,
    activeDragCardId = null,
    inFlightCardIds = new Set<string>(),
    isDraggingColumn = false,
    isLoadingMore = false,
    paginationMode = 'infinite',
    autoVisit = true,
    renderHeader,
    renderCard,
    renderEmpty,
    renderFooter,
    onCardMove,
    onCardReorder,
    onCardDragStart,
    onCardDragEnd,
    onCardClick,
    onCardColumnClick,
    onCardColumnUpdated,
    onEditError,
    onColumnDrop,
    onColumnDragStart,
    onColumnDragEnd,
    onLoadMore,
  }: KanbanColumnProps = $props();

  const tableConfig = $derived(useTableConfiguration());
  let columnDropPosition = $state<'left' | 'right' | null>(null);

  const metaBadges = $derived.by(() => {
    if (!column.meta || typeof column.meta !== 'object') {
      return [];
    }
    return Object.entries(column.meta)
      .filter(([, val]) => val !== null && val !== undefined && val !== '')
      .map(([key, value]) => ({
        key,
        value: typeof value === 'object' ? JSON.stringify(value) : String(value),
      }));
  });

  const handleHeaderDragStart = (event: DragEvent): void => {
    if (!canReorderColumns) {
      event.preventDefault();
      return;
    }
    event.stopPropagation();
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('application/x-zonvoir-kanban-column', column.key);
    }
    onColumnDragStart?.(event, column.key);
  };

  const handleHeaderDragEnd = (event: DragEvent): void => {
    onColumnDragEnd?.(event);
  };

  const handleColumnDragOver = (event: DragEvent): void => {
    if (!canReorderColumns) {
      return;
    }

    const isColumnDrag = event.dataTransfer?.types.includes('application/x-zonvoir-kanban-column');
    if (!isColumnDrag) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';

    const colElement = event.currentTarget as HTMLElement | null;
    if (colElement) {
      const rect = colElement.getBoundingClientRect();
      const midX = rect.left + rect.width / 2;
      columnDropPosition = event.clientX < midX ? 'left' : 'right';
    }
  };

  const handleColumnDragLeave = (event: DragEvent): void => {
    const currentTarget = event.currentTarget as HTMLElement | null;
    const relatedTarget = event.relatedTarget as Node | null;
    if (!currentTarget || (relatedTarget && currentTarget.contains(relatedTarget))) {
      return;
    }
    columnDropPosition = null;
  };

  const handleColumnDrop = (event: DragEvent): void => {
    const sourceColumnKey = event.dataTransfer?.getData('application/x-zonvoir-kanban-column');
    if (!sourceColumnKey || sourceColumnKey === column.key) {
      columnDropPosition = null;
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    const position = columnDropPosition || 'right';
    columnDropPosition = null;

    onColumnDrop?.(column.key, position);
  };
</script>

<div
  class={[
    tableConfig.classes.kanbanColumn,
    isDraggingColumn ? tableConfig.classes.kanbanColumnDragging : '',
    columnDropPosition === 'left' ? 'border-l-4 border-l-[var(--zt-primary,#64748b)]' : '',
    columnDropPosition === 'right' ? 'border-r-4 border-r-[var(--zt-primary,#64748b)]' : '',
  ]
    .filter(Boolean)
    .join(' ')}
  data-column-key={column.key}
  data-test={`kanban-column-${column.key}`}
  role="region"
  aria-label={`${column.label} column, metric ${column.metric}`}
  ondragover={handleColumnDragOver}
  ondragleave={handleColumnDragLeave}
  ondrop={handleColumnDrop}
>
  {#if renderHeader}
    {@render renderHeader({ column })}
  {:else}
    <div
      class={tableConfig.classes.kanbanColumnHeader}
      draggable={canReorderColumns}
      data-test="kanban-column-header"
      role="presentation"
      ondragstart={handleHeaderDragStart}
      ondragend={handleHeaderDragEnd}
    >
      <div class={tableConfig.classes.kanbanColumnTitle}>
        {#if canReorderColumns && tableConfig.icons.columnDragHandle}
          <CommonIcon
            icon={tableConfig.icons.columnDragHandle}
            class="h-4 w-4 cursor-grab text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            data-test="column-drag-handle"
            aria-hidden="true"
          />
        {/if}
        <span class="truncate">{column.label}</span>
        <span
          class={tableConfig.classes.kanbanColumnCount}
          data-test="column-metric"
        >
          {column.metric}
        </span>
      </div>

      {#if metaBadges.length > 0}
        <div class="flex items-center gap-1">
          {#each metaBadges as meta (meta.key)}
            <CommonBadge
              size="xs"
              variant="outline"
              data-test={`col-meta-${meta.key}`}
            >
              {meta.value}
            </CommonBadge>
          {/each}
        </div>
      {/if}
    </div>
  {/if}

  <KanbanCardList
    {column}
    {allColumns}
    {table}
    {emptyState}
    {canMove}
    canReorder={canReorderCards}
    {isValidDropTarget}
    {activeDragCardId}
    {inFlightCardIds}
    {isLoadingMore}
    {paginationMode}
    {autoVisit}
    {renderCard}
    {renderEmpty}
    {onCardMove}
    {onCardReorder}
    {onCardDragStart}
    {onCardDragEnd}
    {onCardClick}
    {onCardColumnClick}
    {onCardColumnUpdated}
    {onEditError}
    {onLoadMore}
  />

  {@render renderFooter?.({ column })}
</div>

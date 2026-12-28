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

  export type KanbanCardSlotProps = {
    card: KanbanCardPayload;
    column: KanbanColumnPayload;
    allColumns: KanbanColumnPayload[];
    table?: TableDefinition;
    draggable: boolean;
    isDragging: boolean;
    isInFlight: boolean;
    onDragStart: (event: DragEvent) => void;
    onDragEnd: () => void;
    onDragOver: (event: DragEvent) => void;
    onDragLeave: (event: DragEvent) => void;
    dragProps: {
      draggable: boolean;
      onDragStart: (event: DragEvent) => void;
      onDragEnd: () => void;
    };
    onClick: (event: MouseEvent | KeyboardEvent) => void;
  };

  export interface KanbanCardListProps {
    column: KanbanColumnPayload;
    allColumns?: KanbanColumnPayload[];
    table?: TableDefinition;
    emptyState?: false | TableEmptyState;
    canMove?: boolean;
    canReorder?: boolean;
    isValidDropTarget?: boolean;
    activeDragCardId?: string | number | null;
    inFlightCardIds?: Set<string>;
    isLoadingMore?: boolean;
    paginationMode?: KanbanPaginationMode;
    autoVisit?: boolean;
    renderCard?: Snippet<[KanbanCardSlotProps]>;
    renderEmpty?: Snippet<[{ column: KanbanColumnPayload; emptyState: TableEmptyState }]>;
    onCardMove?: (cardId: string | number, destinationKey: string, targetIndex?: number) => void;
    onCardReorder?: (cardIds: Array<string | number>) => void;
    onCardDragStart?: (card: KanbanCardPayload, columnKey: string) => void;
    onCardDragEnd?: () => void;
    onCardClick?: (payload: KanbanCardClickPayload) => void;
    onCardColumnClick?: (payload: KanbanCardColumnClickPayload) => void;
    onCardColumnUpdated?: (payload: CardColumnUpdatedPayload) => void;
    onEditError?: (message: string) => void;
    onLoadMore?: () => void;
  }
</script>

<script lang="ts">
  import { useTableConfiguration } from '../../config/tableConfig.svelte.js';
  import KanbanCard from './KanbanCard.svelte';
  import KanbanEmptyState from './KanbanEmptyState.svelte';
  import CommonIcon from '../Common/CommonIcon.svelte';

  let {
    column,
    allColumns = [],
    table,
    emptyState = false,
    canMove = true,
    canReorder = false,
    isValidDropTarget = false,
    activeDragCardId = null,
    inFlightCardIds = new Set<string>(),
    isLoadingMore = false,
    paginationMode = 'infinite',
    autoVisit = true,
    renderCard,
    renderEmpty,
    onCardMove,
    onCardReorder,
    onCardDragStart,
    onCardDragEnd,
    onCardClick,
    onCardColumnClick,
    onCardColumnUpdated,
    onEditError,
    onLoadMore,
  }: KanbanCardListProps = $props();

  const tableConfig = $derived(useTableConfiguration());
  let isDragOverList = $state(false);
  let dropTargetCardId = $state<string | number | null>(null);
  let dropPosition = $state<'top' | 'bottom' | null>(null);

  let cardListEl = $state<HTMLDivElement | null>(null);
  let sentinelEl = $state<HTMLDivElement | null>(null);
  let infiniteLoadRequested = false;
  let prevPage: number | undefined;

  const cards = $derived(column.cards || []);
  const hasCards = $derived(cards.length > 0);
  const configuredEmptyState: TableEmptyState = $derived(emptyState || {});
  const currentPage = $derived(column.pagination?.page);
  const hasMore = $derived(Boolean(column.pagination?.hasMore));

  $effect(() => {
    if (currentPage !== prevPage) {
      prevPage = currentPage;
      infiniteLoadRequested = false;
    }
  });

  $effect(() => {
    const sentinel = sentinelEl;
    const loading = isLoadingMore;
    const mode = paginationMode;
    const more = hasMore;

    if (
      mode !== 'infinite' ||
      !more ||
      !sentinel ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const isIntersecting = entries.some((entry) => entry.isIntersecting);
        if (!isIntersecting) {
          infiniteLoadRequested = false;
          return;
        }

        if (!loading && !infiniteLoadRequested) {
          infiniteLoadRequested = true;
          onLoadMore?.();
        }
      },
      {
        root: cardListEl,
        rootMargin: '0px 0px 200px 0px',
        threshold: 0.01,
      },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  });

  const isColumnDrag = (event: DragEvent): boolean =>
    Boolean(event.dataTransfer?.types.includes('application/x-zonvoir-kanban-column'));

  const handleListDragOver = (event: DragEvent): void => {
    if (isColumnDrag(event) || !isValidDropTarget) {
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    isDragOverList = true;
  };

  const handleListDragLeave = (event: DragEvent): void => {
    const currentTarget = event.currentTarget as HTMLElement | null;
    const relatedTarget = event.relatedTarget as Node | null;
    if (!currentTarget || (relatedTarget && currentTarget.contains(relatedTarget))) {
      return;
    }
    isDragOverList = false;
    dropTargetCardId = null;
    dropPosition = null;
  };

  const handleCardDragOver = (event: DragEvent, targetCard: KanbanCardPayload): void => {
    if (!isValidDropTarget) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';

    dropTargetCardId = targetCard.id;

    const cardElement = event.currentTarget as HTMLElement | null;
    if (cardElement) {
      const rect = cardElement.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      dropPosition = event.clientY < midY ? 'top' : 'bottom';
    }
  };

  const handleCardDragLeave = (_event: DragEvent, targetCard: KanbanCardPayload): void => {
    if (dropTargetCardId === targetCard.id) {
      dropTargetCardId = null;
      dropPosition = null;
    }
  };

  const computeCardInsertIndex = (fromIndex: number, targetIndex: number, position: 'top' | 'bottom' | null): number => {
    if (position === 'bottom' && fromIndex > targetIndex) return targetIndex + 1;
    if (position === 'top' && fromIndex < targetIndex) return targetIndex - 1;
    return targetIndex;
  };

  const handleDrop = (event: DragEvent): void => {
    // Allow column reorder drops to bubble up to KanbanColumn.
    if (isColumnDrag(event)) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    isDragOverList = false;

    const resetDropState = (): void => {
      dropTargetCardId = null;
      dropPosition = null;
    };

    if (!isValidDropTarget) {
      resetDropState();
      return;
    }

    const transferredCardId = event.dataTransfer?.getData('text/plain');
    const cardId = transferredCardId !== undefined && transferredCardId !== ''
      ? transferredCardId
      : activeDragCardId;

    if (cardId === null || cardId === undefined || cardId === '') {
      resetDropState();
      return;
    }

    if (activeDragCardId !== null && String(activeDragCardId) !== String(cardId)) {
      resetDropState();
      return;
    }

    if (inFlightCardIds.has(String(cardId))) {
      resetDropState();
      return;
    }

    const rawCardMeta = event.dataTransfer?.getData('application/x-zonvoir-kanban-card');
    let sourceColumn = column.key;
    if (rawCardMeta) {
      try {
        const parsed = JSON.parse(rawCardMeta);
        sourceColumn = parsed.sourceColumn || sourceColumn;
      } catch {
        // ignore
      }
    }

    const isSameColumn = sourceColumn === column.key;

    if (isSameColumn) {
      if (canReorder && dropTargetCardId !== null && String(dropTargetCardId) !== String(cardId)) {
        const currentIds = cards.map((c) => c.id);
        const fromIndex = currentIds.findIndex((id) => String(id) === String(cardId));
        const targetIndex = currentIds.findIndex((id) => String(id) === String(dropTargetCardId));

        if (fromIndex !== -1 && targetIndex !== -1) {
          const toIndex = computeCardInsertIndex(fromIndex, targetIndex, dropPosition);
          const newOrder = [...currentIds];
          const [removed] = newOrder.splice(fromIndex, 1);
          newOrder.splice(toIndex, 0, removed);

          onCardReorder?.(newOrder);
        }
      }
    } else {
      let targetIndex: number | undefined;
      if (dropTargetCardId !== null) {
        const idx = cards.findIndex((c) => String(c.id) === String(dropTargetCardId));
        if (idx !== -1) {
          targetIndex = dropPosition === 'bottom' ? idx + 1 : idx;
        }
      }

      onCardMove?.(cardId, column.key, targetIndex);
    }

    resetDropState();
  };

  const handleMoveCardUp = (cardIndex: number): void => {
    if (cardIndex <= 0) return;
    const currentIds = cards.map((c) => c.id);
    const newOrder = [...currentIds];
    const [card] = newOrder.splice(cardIndex, 1);
    newOrder.splice(cardIndex - 1, 0, card);
    onCardReorder?.(newOrder);
  };

  const handleMoveCardDown = (cardIndex: number): void => {
    if (cardIndex >= cards.length - 1) return;
    const currentIds = cards.map((c) => c.id);
    const newOrder = [...currentIds];
    const [card] = newOrder.splice(cardIndex, 1);
    newOrder.splice(cardIndex + 1, 0, card);
    onCardReorder?.(newOrder);
  };

  const handleCardDragStart = (event: DragEvent, card: KanbanCardPayload): void => {
    if (inFlightCardIds.has(String(card.id))) {
      event.preventDefault();
      return;
    }

    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(card.id));
      event.dataTransfer.setData(
        'application/x-zonvoir-kanban-card',
        JSON.stringify({
          id: card.id,
          sourceColumn: column.key,
        }),
      );
    }

    onCardDragStart?.(card, column.key);
  };

  const handleCardDragEnd = (): void => {
    dropTargetCardId = null;
    dropPosition = null;
    onCardDragEnd?.();
  };
</script>

<div
  bind:this={cardListEl}
  class={[
    tableConfig.classes.kanbanCardList,
    isDragOverList && isValidDropTarget ? tableConfig.classes.kanbanCardListDropTarget : '',
  ]
    .filter(Boolean)
    .join(' ')}
  data-test="kanban-card-list"
  role="presentation"
  ondragover={handleListDragOver}
  ondragleave={handleListDragLeave}
  ondrop={handleDrop}
>
  {#if hasCards}
    {#each cards as card, index (String(card.id))}
      {@const cardInFlight = inFlightCardIds.has(String(card.id))}
      {@const cardDraggable = (canMove || canReorder) && !cardInFlight}
      {@const isCardDragging = String(activeDragCardId) === String(card.id)}

      {#if renderCard}
        <div>
          {@render renderCard({
            card,
            column,
            allColumns,
            table,
            draggable: cardDraggable,
            isDragging: isCardDragging,
            isInFlight: cardInFlight,
            onDragStart: (event) => handleCardDragStart(event, card),
            onDragEnd: handleCardDragEnd,
            onDragOver: (event) => handleCardDragOver(event, card),
            onDragLeave: (event) => handleCardDragLeave(event, card),
            dragProps: {
              draggable: cardDraggable,
              onDragStart: (event) => handleCardDragStart(event, card),
              onDragEnd: handleCardDragEnd,
            },
            onClick: (event) =>
              onCardClick?.({
                row: card,
                cardId: card.id,
                columnId: column.key,
                url: card._url ?? null,
                event,
              }),
          })}
        </div>
      {:else}
        <KanbanCard
          {card}
          {column}
          {allColumns}
          {table}
          {autoVisit}
          draggable={canMove || canReorder}
          isDragging={isCardDragging}
          isDropTop={String(dropTargetCardId) === String(card.id) && dropPosition === 'top'}
          isDropBottom={String(dropTargetCardId) === String(card.id) && dropPosition === 'bottom'}
          {canReorder}
          isInFlight={cardInFlight}
          onDragStart={(event) => handleCardDragStart(event, card)}
          onDragEnd={handleCardDragEnd}
          onDragOver={(event) => handleCardDragOver(event, card)}
          onDragLeave={(event) => handleCardDragLeave(event, card)}
          onMoveTo={(destKey) => onCardMove?.(card.id, destKey, undefined)}
          onMoveUp={() => handleMoveCardUp(index)}
          onMoveDown={() => handleMoveCardDown(index)}
          onClick={(event) =>
            onCardClick?.({
              row: card,
              cardId: card.id,
              columnId: column.key,
              url: card._url ?? null,
              event,
            })}
          onColumnClick={onCardColumnClick}
          onColumnUpdated={onCardColumnUpdated}
          {onEditError}
        />
      {/if}
    {/each}
  {:else if renderEmpty}
    {@render renderEmpty({ column, emptyState: configuredEmptyState })}
  {:else}
    <KanbanEmptyState
      title={configuredEmptyState.title}
      message={configuredEmptyState.message}
      icon={configuredEmptyState.icon}
      action={configuredEmptyState.action}
      {table}
    />
  {/if}

  {#if paginationMode === 'infinite' && hasMore}
    <div
      bind:this={sentinelEl}
      class="flex min-h-8 items-center justify-center py-2 text-xs text-slate-500 dark:text-slate-400"
      data-test="kanban-infinite-scroll-sentinel"
      aria-live="polite"
    >
      {#if isLoadingMore}
        <span class="inline-flex items-center gap-1.5">
          <CommonIcon icon="heroicons:arrow-path" class="h-3 w-3 animate-spin" />
          {tableConfig.labels.loadingCards ?? 'Loading cards...'}
        </span>
      {/if}
    </div>
  {/if}

  {#if paginationMode === 'load-more' && hasMore}
    <button
      type="button"
      class={tableConfig.classes.kanbanLoadMoreButton}
      disabled={isLoadingMore}
      data-test="kanban-load-more"
      onclick={() => onLoadMore?.()}
    >
      {#if isLoadingMore}
        <span class="inline-flex items-center gap-1.5">
          <CommonIcon icon="heroicons:arrow-path" class="h-3 w-3 animate-spin" />
          {tableConfig.labels.loadingCards ?? 'Loading cards...'}
        </span>
      {:else}
        <span class="inline-flex items-center gap-1.5">
          <CommonIcon icon="heroicons:arrow-down" class="h-3 w-3" />
          {tableConfig.labels.loadMore ?? 'Load more'}
        </span>
      {/if}
    </button>
  {/if}
</div>

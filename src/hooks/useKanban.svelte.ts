import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import { router } from '@inertiajs/svelte';
import type {
  ImageConfig,
  KanbanCardPayload,
  KanbanColumnPagination,
  KanbanColumnPayload,
  KanbanPayload,
  TableCellValue,
  TableColumn,
  TableDefinition,
} from '../types/table';
import { jsonRequestHeaders } from '../helpers/requestHeaders';
import { sameOriginUrl } from '../helpers/safeUrl';

export interface UseKanbanOptions {
  table?: TableDefinition;
  useInertia?: boolean;
  dataKey?: string;
  preferenceEndpoint?: string;
  onCardMoved?: (payload: { cardId: string | number; fromColumn: string; toColumn: string; card?: KanbanCardPayload }) => void;
  onCardReordered?: (payload: { column: string; ids: Array<string | number> }) => void;
  onColumnsReordered?: (columnKeys: string[]) => void;
  onStateCommitted?: (columns: KanbanColumnPayload[]) => void | Promise<void>;
  onLoadMore?: (payload: { column: string; page: number }) => void;
  onError?: (error: string) => void;
}

type KanbanMutationResponse = {
  ok?: boolean;
  card?: KanbanCardPayload;
};

const mutationEndpoint = (value: string): string => {
  const endpoint = sameOriginUrl(value);
  if (!endpoint) throw new Error('Mutation endpoint must use the same origin');
  return endpoint;
};

const safeCardPatch = (value: KanbanCardPayload): Partial<KanbanCardPayload> =>
  Object.fromEntries(
    Object.entries(value).filter(([key]) => !['__proto__', 'prototype', 'constructor'].includes(key)),
  ) as Partial<KanbanCardPayload>;

const arraysEqual = <T extends string | number>(left: T[], right: T[]): boolean =>
  left.length === right.length && left.every((value, index) => String(value) === String(right[index]));

const cloneColumn = (column: KanbanColumnPayload): KanbanColumnPayload => ({
  ...column,
  meta: { ...(column.meta ?? {}) },
  cards: column.cards.map((card) => ({
    ...card,
    values: card.values ? { ...card.values } : undefined,
    allowed: card.allowed ? { ...card.allowed, destinations: [...(card.allowed.destinations ?? [])] } : undefined,
    actions: card.actions ? [...card.actions] : undefined,
  })),
  pagination: { ...column.pagination },
});

const cloneColumns = (source: KanbanColumnPayload[]): KanbanColumnPayload[] => source.map(cloneColumn);

const mergeColumnsFromPayload = (
  payload: KanbanPayload,
  existingColumns: KanbanColumnPayload[],
  sameDataSet: boolean,
): KanbanColumnPayload[] => {
  const existingMap = new Map(existingColumns.map((column) => [column.key, column]));

  return payload.columns.map((newColumn) => {
    const existing = existingMap.get(newColumn.key);
    const isIncremental = existing
      && sameDataSet
      && newColumn.pagination.page === existing.pagination.page + 1;

    const isOlderPage = existing
      && sameDataSet
      && newColumn.pagination.page < existing.pagination.page;

    if (isIncremental) {
      const existingCardIds = new Set(existing.cards.map((card) => String(card.id)));
      return {
        ...newColumn,
        cards: [
          ...existing.cards,
          ...newColumn.cards.filter((card) => !existingCardIds.has(String(card.id))),
        ],
        metric: newColumn.metric,
        pagination: { ...newColumn.pagination },
      };
    }

    if (isOlderPage) {
      return {
        ...newColumn,
        cards: existing.cards,
        pagination: { ...existing.pagination },
      };
    }

    return cloneColumn(newColumn);
  });
};

const findCardIn = (
  sourceColumns: KanbanColumnPayload[],
  cardId: string | number,
): { card: KanbanCardPayload; column: KanbanColumnPayload; index: number } | null => {
  for (const column of sourceColumns) {
    const index = column.cards.findIndex((c) => String(c.id) === String(cardId));
    if (index !== -1) {
      return { card: column.cards[index], column, index };
    }
  }
  return null;
};

export function useKanban(
  kanbanSource: KanbanPayload | undefined | (() => KanbanPayload | undefined),
  options: UseKanbanOptions | (() => UseKanbanOptions) = {},
) {
  const getKanban = () => (typeof kanbanSource === 'function' ? kanbanSource() : kanbanSource);
  const getOptions = () => (typeof options === 'function' ? options() : options);

  const initialSource = getKanban();
  const initialColumns = initialSource?.columns ? mergeColumnsFromPayload(initialSource, [], true) : [];

  let columns = $state<KanbanColumnPayload[]>(initialColumns);
  let committedColumns: KanbanColumnPayload[] = cloneColumns(initialColumns);
  const inFlightCardIds = new SvelteSet<string>();
  const inFlightColumnKeys = new SvelteSet<string>();
  let errorMessage = $state<string | null>(null);
  let statusMessage = $state<string | null>(null);

  let prevKanban = initialSource;
  let prevDataKey = getOptions().dataKey;

  const syncColumnsFromPayload = (
    payload: KanbanPayload | undefined,
    dataKey = getOptions().dataKey,
  ): void => {
    if (!payload?.columns) {
      committedColumns = [];
      columns = [];
      return;
    }

    const sameDataSet = prevDataKey === undefined || dataKey === prevDataKey;
    const nextCols = mergeColumnsFromPayload(payload, columns, sameDataSet);
    const nextCommitted = mergeColumnsFromPayload(payload, committedColumns, sameDataSet);
    committedColumns = nextCommitted;
    columns = nextCols;
    prevDataKey = dataKey;
  };

  try {
    $effect(() => {
      const nextKanban = getKanban();
      const nextDataKey = getOptions().dataKey;
      if (prevKanban !== nextKanban || prevDataKey !== nextDataKey) {
        prevKanban = nextKanban;
        syncColumnsFromPayload(nextKanban, nextDataKey);
      }
    });
  } catch {
    // Allow calling outside component effect root in unit tests.
  }

  const canMove = $derived(Boolean(getKanban()?.capabilities?.move));
  const canReorderCards = $derived(Boolean(getKanban()?.capabilities?.reorderCards));
  const canReorderColumns = $derived(Boolean(getKanban()?.capabilities?.reorderColumns));

  const findColumn = (key: string): KanbanColumnPayload | undefined =>
    columns.find((c) => c.key === key);

  const findCard = (
    cardId: string | number,
  ): { card: KanbanCardPayload; column: KanbanColumnPayload; index: number } | null =>
    findCardIn(columns, cardId);

  const commitState = async (): Promise<void> => {
    try {
      await getOptions().onStateCommitted?.(cloneColumns(committedColumns));
    } catch {
      // History synchronization must never roll back a mutation already accepted by the server.
    }
  };

  const isValidDestination = (card: KanbanCardPayload, targetColumnKey: string): boolean => {
    const currentKanban = getKanban();
    if (!currentKanban?.capabilities?.move) {
      return false;
    }

    const source = findCardIn(columns, card.id)?.column.key;
    if (source === targetColumnKey) {
      return false;
    }

    const targetCol = columns.find((c) => c.key === targetColumnKey);
    if (!targetCol) {
      return false;
    }

    if (card.allowed?.destinations) {
      return card.allowed.destinations.includes(targetColumnKey);
    }

    return true;
  };

  const updateCardIn = (
    sourceColumns: KanbanColumnPayload[],
    cardId: string | number,
    column: TableColumn,
    value: TableCellValue,
    image?: ImageConfig | null,
  ): { nextColumns: KanbanColumnPayload[]; updatedCard: KanbanCardPayload | null } => {
    const cardInfo = findCardIn(sourceColumns, cardId);
    if (!cardInfo) return { nextColumns: sourceColumns, updatedCard: null };

    const nextColumns = cloneColumns(sourceColumns);
    const nextInfo = findCardIn(nextColumns, cardId);
    if (!nextInfo) return { nextColumns: sourceColumns, updatedCard: null };

    const { card, column: sourceColumn, index } = nextInfo;
    const attribute = column.attribute || column.key || column.name || '';

    const updatedCard: KanbanCardPayload = {
      ...card,
      values: { ...(card.values ?? {}), [attribute]: value },
    };

    const currentKanban = getKanban();
    const displayAttributes = currentKanban?.displayAttributes;
    const titleColumnAttr = currentKanban?.titleColumn?.attribute || currentKanban?.titleColumn?.key || currentKanban?.titleColumn?.name;
    const descColumnAttr = currentKanban?.descriptionColumn?.attribute || currentKanban?.descriptionColumn?.key || currentKanban?.descriptionColumn?.name;
    const titleAttr = displayAttributes?.title ?? (typeof currentKanban?.title === 'string' ? currentKanban.title : titleColumnAttr);
    const descAttr = displayAttributes?.description ?? (typeof currentKanban?.description === 'string' ? currentKanban.description : descColumnAttr);
    const avatarAttr = displayAttributes?.avatar ?? (typeof currentKanban?.avatar === 'string' ? currentKanban.avatar : undefined);
    const avatarColumnAttr = currentKanban?.avatarColumn?.attribute || currentKanban?.avatarColumn?.key || currentKanban?.avatarColumn?.name;

    if (attribute === titleAttr || attribute === titleColumnAttr) updatedCard.title = value == null ? null : String(value);
    if (attribute === descAttr || attribute === descColumnAttr) updatedCard.description = value == null ? null : String(value);
    if (attribute === avatarAttr || (attribute === avatarColumnAttr && image === undefined)) updatedCard.avatar = value == null ? null : String(value);
    if (attribute === avatarColumnAttr && image !== undefined) {
      updatedCard.avatar = image?.url ?? null;
      const images = { ...(updatedCard._column_images ?? {}) };
      if (image) images[attribute] = image;
      else delete images[attribute];
      updatedCard._column_images = images;
    }

    if (attribute === currentKanban?.groupBy) {
      updatedCard.group = value as KanbanCardPayload['group'];
      const destination = nextColumns.find(
        (item) => String(item.value) === String(value) || String(item.key) === String(value),
      );

      if (destination && destination !== sourceColumn) {
        sourceColumn.cards.splice(index, 1);
        destination.cards.unshift(updatedCard);
        return { nextColumns, updatedCard };
      }
    }

    sourceColumn.cards.splice(index, 1, updatedCard);
    return { nextColumns, updatedCard };
  };

  const updateCard = (
    cardId: string | number,
    column: TableColumn,
    value: TableCellValue,
    image?: ImageConfig | null,
  ): KanbanCardPayload | null => {
    const result = updateCardIn(columns, cardId, column, value, image);
    if (!result.updatedCard) return null;

    columns = result.nextColumns;
    const committedResult = updateCardIn(committedColumns, cardId, column, value, image);
    committedColumns = committedResult.nextColumns;
    void commitState();

    return result.updatedCard;
  };

  const moveCard = async (
    cardId: string | number,
    destinationColumnKey: string,
    targetIndex?: number,
  ): Promise<{ success: boolean; card?: KanbanCardPayload; error?: string }> => {
    const cardKey = String(cardId);
    if (inFlightCardIds.has(cardKey)) {
      return { success: false, error: 'Card mutation already in flight' };
    }

    const cardInfo = findCardIn(columns, cardId);
    if (!cardInfo) {
      return { success: false, error: 'Card not found' };
    }

    const { card, column: sourceCol } = cardInfo;

    if (!isValidDestination(card, destinationColumnKey)) {
      return { success: false, error: 'Invalid destination column' };
    }

    const destCol = columns.find((c) => c.key === destinationColumnKey);
    if (!destCol) {
      return { success: false, error: 'Destination column not found' };
    }

    const snapshotColumns = cloneColumns(columns);

    inFlightCardIds.add(cardKey);
    errorMessage = null;

    const nextColumns = cloneColumns(columns);
    const nextSource = nextColumns.find((c) => c.key === sourceCol.key);
    const nextDest = nextColumns.find((c) => c.key === destinationColumnKey);
    const movedCard: KanbanCardPayload = {
      ...card,
      group: destCol.value,
    };

    if (nextSource && nextDest) {
      const idx = nextSource.cards.findIndex((c) => String(c.id) === cardKey);
      if (idx !== -1) nextSource.cards.splice(idx, 1);

      if (typeof targetIndex === 'number' && targetIndex >= 0 && targetIndex <= nextDest.cards.length) {
        nextDest.cards.splice(targetIndex, 0, movedCard);
      } else {
        nextDest.cards.push(movedCard);
      }
      columns = nextColumns;
    }

    statusMessage = `Moving card "${card.title || cardId}" to ${destCol.label}...`;

    const currentKanban = getKanban();
    const currentOptions = getOptions();
    const configuredEndpoint = currentKanban?.endpoints?.move ?? '/zonvoir-table/kanban/move';
    const table = currentOptions.table;
    const payload = {
      table: currentKanban?.table ?? table?.meta?.table ?? '',
      name: currentKanban?.name ?? table?.name ?? null,
      id: cardId,
      destination: destinationColumnKey,
    };

    try {
      const endpoint = mutationEndpoint(configuredEndpoint);
      const usesInertia = Boolean(currentOptions.useInertia);
      const data = usesInertia
        ? await new Promise<KanbanMutationResponse>((resolve, reject) => {
            let settled = false;
            const finish = (callback: () => void): void => {
              if (settled) return;
              settled = true;
              callback();
            };

            router.visit(endpoint, {
              method: 'post',
              data: payload,
              preserveScroll: true,
              preserveState: false,
              onSuccess: (): void => finish(() => resolve({ ok: true })),
              onError: (errors: Record<string, string | string[]>): void => {
                const firstError = Object.values(errors)[0];
                const message = Array.isArray(firstError) ? firstError[0] : firstError;
                finish(() => reject(new Error(message || 'Failed to move card')));
              },
              onCancel: (): void => finish(() => reject(new Error('Card movement was cancelled'))),
              onFinish: (): void => finish(() => reject(new Error('Failed to move card'))),
            });
          })
        : await (async (): Promise<KanbanMutationResponse> => {
            const response = await fetch(endpoint, {
              method: 'POST',
              headers: jsonRequestHeaders(),
              credentials: 'same-origin',
              body: JSON.stringify(payload),
            });

            if (!response.ok) {
              const errorData = await response.json().catch(() => null);
              const message = errorData?.message ?? `Failed to move card (status ${response.status})`;
              throw new Error(message);
            }

            return response.json().catch(() => ({ ok: true }));
          })();

      let finalMovedCard = movedCard;
      if (data?.card) {
        const patch = safeCardPatch(data.card);
        finalMovedCard = { ...movedCard, ...patch };
        const refreshed = cloneColumns(columns);
        const info = findCardIn(refreshed, cardId);
        if (info) {
          info.column.cards.splice(info.index, 1, finalMovedCard);
          columns = refreshed;
        }
      }

      if (!usesInertia) {
        const nextCommitted = cloneColumns(committedColumns);
        const committedCardInfo = findCardIn(nextCommitted, cardId);
        const committedDestination = nextCommitted.find((column) => column.key === destinationColumnKey);
        if (committedCardInfo && committedDestination) {
          committedCardInfo.column.cards.splice(committedCardInfo.index, 1);
          const committedCard = {
            ...committedCardInfo.card,
            ...(data?.card ? safeCardPatch(data.card) : {}),
            group: committedDestination.value,
          };
          if (typeof targetIndex === 'number' && targetIndex >= 0 && targetIndex <= committedDestination.cards.length) {
            committedDestination.cards.splice(targetIndex, 0, committedCard);
          } else {
            committedDestination.cards.push(committedCard);
          }
        }
        committedColumns = nextCommitted;
        await commitState();
      }

      statusMessage = `Card "${card.title || cardId}" moved to ${destCol.label}`;
      getOptions().onCardMoved?.({
        cardId,
        fromColumn: sourceCol.key,
        toColumn: destinationColumnKey,
        card: finalMovedCard,
      });

      return { success: true, card: finalMovedCard };
    } catch (err) {
      columns = snapshotColumns;

      const message = err instanceof Error ? err.message : 'Failed to move card';
      errorMessage = message;
      statusMessage = `Failed to move card: ${message}`;
      getOptions().onError?.(message);

      return { success: false, error: message };
    } finally {
      inFlightCardIds.delete(cardKey);
    }
  };

  const reorderCards = async (
    columnKey: string,
    newCardIds: Array<string | number>,
  ): Promise<{ success: boolean; error?: string }> => {
    const currentKanban = getKanban();
    if (!currentKanban?.capabilities?.reorderCards) {
      return { success: false, error: 'Card reordering is disabled' };
    }

    const column = columns.find((c) => c.key === columnKey);
    if (!column) {
      return { success: false, error: 'Column not found' };
    }

    if (inFlightColumnKeys.has(columnKey)) {
      return { success: false, error: 'Reordering already in progress' };
    }

    const currentIds = column.cards.map((c) => c.id);
    if (arraysEqual(currentIds, newCardIds)) {
      return { success: true };
    }

    const snapshotColumns = cloneColumns(columns);
    inFlightColumnKeys.add(columnKey);
    errorMessage = null;

    const nextColumns = cloneColumns(columns);
    const targetCol = nextColumns.find((c) => c.key === columnKey);
    if (targetCol) {
      const cardMap = new SvelteMap(targetCol.cards.map((c) => [String(c.id), c]));
      const reordered: KanbanCardPayload[] = [];

      for (const id of newCardIds) {
        const card = cardMap.get(String(id));
        if (card) {
          reordered.push(card);
          cardMap.delete(String(id));
        }
      }

      for (const remaining of cardMap.values()) {
        reordered.push(remaining);
      }

      targetCol.cards = reordered;
      columns = nextColumns;
    }

    statusMessage = `Reordering cards in ${column.label}...`;

    const currentOptions = getOptions();
    const configuredEndpoint = currentKanban?.endpoints?.reorder ?? '/zonvoir-table/kanban/reorder';
    const table = currentOptions.table;
    const payload = {
      table: currentKanban?.table ?? table?.meta?.table ?? '',
      name: currentKanban?.name ?? table?.name ?? null,
      column: columnKey,
      ids: newCardIds,
    };

    try {
      const endpoint = mutationEndpoint(configuredEndpoint);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: jsonRequestHeaders(),
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        const message = errorData?.message ?? `Failed to reorder cards (status ${response.status})`;
        throw new Error(message);
      }

      const nextCommitted = cloneColumns(committedColumns);
      const committedColumn = nextCommitted.find((item) => item.key === columnKey);
      if (committedColumn) {
        const committedCardMap = new SvelteMap(committedColumn.cards.map((card) => [String(card.id), card]));
        committedColumn.cards = [
          ...newCardIds.flatMap((id) => {
            const committedCard = committedCardMap.get(String(id));
            if (!committedCard) return [];
            committedCardMap.delete(String(id));
            return [committedCard];
          }),
          ...committedCardMap.values(),
        ];
      }
      committedColumns = nextCommitted;
      await commitState();

      statusMessage = `Cards reordered in ${column.label}`;
      getOptions().onCardReordered?.({ column: columnKey, ids: newCardIds });

      return { success: true };
    } catch (err) {
      columns = snapshotColumns;
      const message = err instanceof Error ? err.message : 'Failed to reorder cards';
      errorMessage = message;
      statusMessage = `Failed to reorder cards: ${message}`;
      getOptions().onError?.(message);

      return { success: false, error: message };
    } finally {
      inFlightColumnKeys.delete(columnKey);
    }
  };

  const reorderColumns = async (
    newColumnKeys: string[],
  ): Promise<{ success: boolean; error?: string }> => {
    const currentKanban = getKanban();
    if (!currentKanban?.capabilities?.reorderColumns) {
      return { success: false, error: 'Column reordering is disabled' };
    }

    const currentKeys = columns.map((c) => c.key);
    if (arraysEqual(currentKeys, newColumnKeys)) {
      return { success: true };
    }

    const snapshotColumns = cloneColumns(columns);
    errorMessage = null;

    const colMap = new SvelteMap(columns.map((c) => [c.key, c]));
    const reordered: KanbanColumnPayload[] = [];

    for (const key of newColumnKeys) {
      const col = colMap.get(key);
      if (col) {
        reordered.push(col);
        colMap.delete(key);
      }
    }

    for (const remaining of colMap.values()) {
      reordered.push(remaining);
    }

    columns = reordered;
    statusMessage = 'Reordered columns';

    const currentOptions = getOptions();
    const table = currentOptions.table;
    const configuredEndpoint =
      currentOptions.preferenceEndpoint ?? (table?.meta?.preferenceEndpoint as string | undefined) ?? '/zonvoir-table/preferences';
    const tableName =
      currentKanban?.name || currentKanban?.table || table?.name || (table?.meta?.table as string | undefined) || '';

    try {
      const endpoint = mutationEndpoint(configuredEndpoint);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: jsonRequestHeaders(),
        credentials: 'same-origin',
        body: JSON.stringify({
          table: tableName,
          columns: [],
          settings: {
            kanban: {
              columns: newColumnKeys,
            },
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        const message = errorData?.message ?? `Failed to save column order (status ${response.status})`;
        throw new Error(message);
      }

      const nextCommitted = cloneColumns(committedColumns);
      const committedColumnMap = new SvelteMap(nextCommitted.map((column) => [column.key, column]));
      committedColumns = [
        ...newColumnKeys.flatMap((key) => {
          const committedColumn = committedColumnMap.get(key);
          if (!committedColumn) return [];
          committedColumnMap.delete(key);
          return [committedColumn];
        }),
        ...committedColumnMap.values(),
      ];
      await commitState();

      getOptions().onColumnsReordered?.(newColumnKeys);
      return { success: true };
    } catch (err) {
      columns = snapshotColumns;
      const message = err instanceof Error ? err.message : 'Failed to save column order';
      errorMessage = message;
      statusMessage = `Failed to save column order: ${message}`;
      getOptions().onError?.(message);

      return { success: false, error: message };
    }
  };

  const appendCards = (
    columnKey: string,
    newCards: KanbanCardPayload[],
    pagination: KanbanColumnPagination,
  ): void => {
    const nextColumns = cloneColumns(columns);
    const column = nextColumns.find((c) => c.key === columnKey);
    if (!column) {
      return;
    }

    const existingIds = new SvelteSet(column.cards.map((c) => String(c.id)));
    const toAppend = newCards.filter((c) => !existingIds.has(String(c.id)));

    column.cards.push(...toAppend);
    column.pagination = { ...pagination };
    columns = nextColumns;
  };

  const loadMore = (columnKey: string): void => {
    const column = columns.find((c) => c.key === columnKey);
    if (!column || !column.pagination.hasMore) {
      return;
    }

    const nextPage = column.pagination.page + 1;
    statusMessage = `Loading more cards for ${column.label}...`;
    getOptions().onLoadMore?.({ column: columnKey, page: nextPage });
  };

  const clearError = (): void => {
    errorMessage = null;
  };

  return {
    get columns() {
      return columns;
    },
    get inFlightCardIds() {
      return inFlightCardIds;
    },
    get inFlightColumnKeys() {
      return inFlightColumnKeys;
    },
    get errorMessage() {
      return errorMessage;
    },
    get statusMessage() {
      return statusMessage;
    },
    get canMove() {
      return canMove;
    },
    get canReorderCards() {
      return canReorderCards;
    },
    get canReorderColumns() {
      return canReorderColumns;
    },
    findColumn,
    findCard,
    isValidDestination,
    updateCard,
    moveCard,
    reorderCards,
    reorderColumns,
    appendCards,
    loadMore,
    clearError,
    syncColumnsFromPayload,
  };
}

export type UseKanbanReturn = ReturnType<typeof useKanban>;

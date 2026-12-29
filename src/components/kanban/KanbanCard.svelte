<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type {
    CardColumnUpdatedPayload,
    KanbanCardColumnClickPayload,
    KanbanCardPayload,
    KanbanColumnPayload,
    TableDefinition,
  } from '../../types/table.js';

  export interface KanbanCardProps {
    card: KanbanCardPayload;
    column: KanbanColumnPayload;
    allColumns?: KanbanColumnPayload[];
    table?: TableDefinition;
    draggable?: boolean;
    isDragging?: boolean;
    isDropTop?: boolean;
    isDropBottom?: boolean;
    canReorder?: boolean;
    isInFlight?: boolean;
    autoVisit?: boolean;
    onMoveTo?: (destinationKey: string) => void;
    onMoveUp?: () => void;
    onMoveDown?: () => void;
    onDragStart?: (event: DragEvent) => void;
    onDragEnd?: (event: DragEvent) => void;
    onDragOver?: (event: DragEvent) => void;
    onDragLeave?: (event: DragEvent) => void;
    onDrop?: (event: DragEvent) => void;
    onClick?: (event: MouseEvent | KeyboardEvent) => void;
    onColumnClick?: (payload: KanbanCardColumnClickPayload) => void;
    onColumnUpdated?: (payload: CardColumnUpdatedPayload) => void;
    onEditError?: (message: string) => void;
    children?: Snippet;
  }
</script>

<script lang="ts">
  import { useTableConfiguration } from '../../config/tableConfig.svelte.js';
  import type { ImageConfig, TableCellValue, TableColumn, TableRow } from '../../types/table.js';
  import CommonIcon from '../Common/CommonIcon.svelte';
  import CommonDropdown from '../Common/CommonDropdown.svelte';
  import TableActions from '../TableActions.svelte';
  import CellValue from '../CellValue.svelte';
  import EditableValue from '../EditableValue.svelte';
  import KanbanCardMovementMenu from './KanbanCardMovementMenu.svelte';
  import { safeImageUrl } from '../../helpers/safeUrl.js';

  const unsafeRowKeys = new Set([
    '__proto__',
    'prototype',
    'constructor',
    '_edit_key',
    '_primary_key',
    '_column_editing',
    '_column_images',
    '_actions',
  ]);

  const safeAttribute = (value: string): string | null =>
    value && !unsafeRowKeys.has(value) ? value : null;
  const columnKey = (col: TableColumn): string => col.attribute || col.key || col.name || '';

  const fallbackColumn = (key: string): TableColumn => ({
    attribute: key,
    label: key.replace(/[_-]+/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase()),
    type: 'text',
    sortable: false,
    toggleable: false,
    visible: true,
    alignment: 'left',
    meta: {},
  });

  const fieldIcon = (col: TableColumn): string | null => {
    if (col.type === 'date' || col.type === 'date-time') return 'heroicons:calendar-days';
    if (col.type === 'boolean') return 'heroicons:check-circle';
    if (col.type === 'numeric') return 'heroicons:chart-bar';
    return typeof col.meta?.icon === 'string' ? col.meta.icon : null;
  };

  const isInteractiveTarget = (event: { target: EventTarget | null }): boolean =>
    event.target instanceof Element &&
    Boolean(event.target.closest('a, button, input, select, textarea, [role="menuitem"]'));

  let {
    card,
    column,
    allColumns = [],
    table,
    draggable = false,
    isDragging = false,
    isDropTop = false,
    isDropBottom = false,
    canReorder = false,
    isInFlight = false,
    autoVisit = true,
    onMoveTo,
    onMoveUp,
    onMoveDown,
    onDragStart,
    onDragEnd,
    onDragOver,
    onDragLeave,
    onDrop,
    onClick,
    onColumnClick,
    onColumnUpdated,
    onEditError,
    children,
  }: KanbanCardProps = $props();

  const tableConfig = $derived(useTableConfiguration());
  let failedAvatarUrl = $state<string | null>(null);
  let wasDragged = false;
  let clearDraggedTimer: ReturnType<typeof setTimeout> | null = null;

  $effect(() => {
    return () => {
      if (clearDraggedTimer) {
        clearTimeout(clearDraggedTimer);
        clearDraggedTimer = null;
      }
    };
  });

  const safeAvatarUrl = $derived<string | null>(
    safeImageUrl(card.avatar == null ? null : String(card.avatar)),
  );
  const avatarFailed = $derived(Boolean(safeAvatarUrl && failedAvatarUrl === safeAvatarUrl));

  const displayTitle = $derived.by(() => {
    const title = String(card.title ?? '').trim();
    return title || `Card ${card.id}`;
  });

  const avatarInitials = $derived(
    displayTitle
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase(),
  );

  const clickable = $derived(Boolean(card._url));
  const titleColumn = $derived(table?.kanban?.titleColumn ?? null);
  const descriptionColumn = $derived(table?.kanban?.descriptionColumn ?? null);
  const avatarColumn = $derived(table?.kanban?.avatarColumn ?? null);
  const titleAttribute = $derived(titleColumn ? safeAttribute(columnKey(titleColumn)) : null);
  const descriptionAttribute = $derived(
    descriptionColumn ? safeAttribute(columnKey(descriptionColumn)) : null,
  );
  const avatarAttribute = $derived(avatarColumn ? safeAttribute(columnKey(avatarColumn)) : null);

  const cardValues = $derived<Record<string, TableCellValue>>(
    Object.fromEntries(
      Object.entries(card.values ?? {}).filter(([key]) => !unsafeRowKeys.has(key)),
    ),
  );

  const cardAsRow = $derived.by<TableRow>(() => {
    const row: TableRow = {
      id: card.id,
      _edit_key: card._edit_key ?? card.id,
      ...cardValues,
      title: card.title,
      description: card.description,
      avatar: card.avatar,
      group: card.group,
      _primary_key: card._edit_key ?? card.id,
      _url: card._url,
      _column_images: card._column_images ?? {},
      _column_editing: card._column_editing ?? {},
      _actions: card.actions ?? [],
    };
    if (titleAttribute && !Object.prototype.hasOwnProperty.call(cardValues, titleAttribute)) {
      row[titleAttribute] = card.title ?? null;
    }
    if (
      descriptionAttribute &&
      !Object.prototype.hasOwnProperty.call(cardValues, descriptionAttribute)
    ) {
      row[descriptionAttribute] = card.description ?? null;
    }
    if (avatarAttribute && !Object.prototype.hasOwnProperty.call(cardValues, avatarAttribute)) {
      row[avatarAttribute] = card.avatar ?? null;
    }
    return row;
  });

  const availableDestinations = $derived.by<KanbanColumnPayload[]>(() => {
    const allowed = card.allowed?.destinations;
    const currentKey = column.key;

    return (allColumns || []).filter((col) => {
      if (col.key === currentKey) {
        return false;
      }
      if (allowed) {
        return allowed.includes(col.key);
      }
      return true;
    });
  });

  const hasMovementOptions = $derived(
    availableDestinations.length > 0 || (canReorder && card.allowed?.reorder !== false),
  );
  const hasRowActions = $derived(Boolean(card.actions && card.actions.length > 0));

  const cardFields = $derived.by(() => {
    const configured = table?.kanban?.cardColumns ?? [];
    const columns =
      configured.length > 0
        ? configured
        : Object.keys(cardValues).map(
            (key) => table?.columns.find((col) => columnKey(col) === key) ?? fallbackColumn(key),
          );

    return columns
      .map((col) => ({ key: columnKey(col), column: col }))
      .filter(
        ({ key }) =>
          key !== '' &&
          key !== titleAttribute &&
          key !== descriptionAttribute &&
          key !== avatarAttribute &&
          cardValues[key] !== null &&
          cardValues[key] !== undefined &&
          cardValues[key] !== '',
      );
  });

  const tableClass = $derived(
    table?.kanban?.table ?? (typeof table?.meta?.table === 'string' ? table.meta.table : null),
  );

  const handleDragStart = (event: DragEvent): void => {
    if (!draggable || isInFlight) {
      event.preventDefault();
      return;
    }

    if (clearDraggedTimer) {
      clearTimeout(clearDraggedTimer);
      clearDraggedTimer = null;
    }
    wasDragged = true;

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

    onDragStart?.(event);
  };

  const handleDragEnd = (event: DragEvent): void => {
    if (clearDraggedTimer) {
      clearTimeout(clearDraggedTimer);
    }
    clearDraggedTimer = setTimeout(() => {
      clearDraggedTimer = null;
      wasDragged = false;
    }, 0);
    onDragEnd?.(event);
  };

  const handleClick = (event: MouseEvent): void => {
    if (wasDragged) {
      wasDragged = false;
      event.preventDefault();
      return;
    }

    if (!isInteractiveTarget(event)) {
      onClick?.(event);
    }
  };

  const handleKeyDown = (event: KeyboardEvent): void => {
    if ((event.key === 'Enter' || event.key === ' ') && !isInteractiveTarget(event)) {
      event.preventDefault();
      onClick?.(event);
    }
  };

  const handleDisplayColumnInteraction = (
    targetColumn: TableColumn | null,
    event: MouseEvent | KeyboardEvent,
    fallbackValue: TableCellValue,
  ): void => {
    if (!targetColumn) return;
    const attribute = columnKey(targetColumn);
    onColumnClick?.({
      name: card._column_editing?.[attribute]?.emit ?? targetColumn.editor?.emit ?? 'column-click',
      row: card,
      cardId: card.id,
      columnId: column.key,
      attribute,
      value: cardValues[attribute] ?? fallbackValue,
      column: targetColumn,
      event,
    });
  };

  const handleDisplayColumnUpdated = (
    targetColumn: TableColumn | null,
    payload: { value: TableCellValue; previousValue: TableCellValue; image?: ImageConfig | null },
  ): void => {
    if (targetColumn) onColumnUpdated?.({ card, column: targetColumn, ...payload });
  };
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
  class={[
    tableConfig.classes.kanbanCard,
    draggable && !isInFlight ? 'cursor-grab active:cursor-grabbing' : '',
    clickable && !draggable ? 'cursor-pointer' : '',
    isDragging ? tableConfig.classes.kanbanCardDragging : '',
    isDropTop ? tableConfig.classes.kanbanCardDropTop : '',
    isDropBottom ? tableConfig.classes.kanbanCardDropBottom : '',
    isInFlight ? 'opacity-60 pointer-events-none' : '',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--zt-primary,#64748b)]',
  ]
    .filter(Boolean)
    .join(' ')}
  draggable={draggable && !isInFlight}
  data-card-id={card.id}
  data-test={`kanban-card-${card.id}`}
  role="article"
  tabindex={0}
  aria-label={displayTitle}
  aria-busy={isInFlight || undefined}
  ondragstart={handleDragStart}
  ondragend={handleDragEnd}
  ondragover={onDragOver}
  ondragleave={onDragLeave}
  ondrop={onDrop}
  onclick={handleClick}
  onkeydown={handleKeyDown}
>
  <div class="flex items-start justify-between gap-3">
    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-1.5">
        {#if draggable && tableConfig.icons.cardDragHandle}
          <CommonIcon
            icon={tableConfig.icons.cardDragHandle}
            class="h-3.5 w-3.5 flex-shrink-0 text-slate-400 dark:text-slate-500 cursor-grab"
            aria-hidden="true"
          />
        {/if}

        {#if titleColumn}
          <EditableValue
            column={titleColumn}
            row={cardAsRow}
            {tableClass}
            tableName={table?.name}
            source="kanban"
            {autoVisit}
            inlineInputClass="text-sm font-medium leading-5"
            onInteraction={(event) =>
              handleDisplayColumnInteraction(titleColumn, event, card.title)}
            onUpdated={(payload) => handleDisplayColumnUpdated(titleColumn, payload)}
            onError={(message) => onEditError?.(message)}
          >
            <h4 class="truncate text-sm font-medium leading-5 text-slate-800 dark:text-slate-100">
              {displayTitle}
            </h4>
          </EditableValue>
        {:else}
          <h4 class="truncate text-sm font-medium leading-5 text-slate-800 dark:text-slate-100">
            {displayTitle}
          </h4>
        {/if}
      </div>
    </div>

    {#if card.avatar || avatarColumn}
      <EditableValue
        column={avatarColumn ?? fallbackColumn('avatar')}
        row={cardAsRow}
        {tableClass}
        tableName={table?.name}
        source="kanban"
        {autoVisit}
        onInteraction={(event) => {
          if (avatarColumn) {
            onColumnClick?.({
              name:
                card._column_editing?.[columnKey(avatarColumn)]?.emit ??
                avatarColumn.editor?.emit ??
                'column-click',
              row: card,
              cardId: card.id,
              columnId: column.key,
              attribute: columnKey(avatarColumn),
              value: card.avatar,
              column: avatarColumn,
              event,
            });
          }
        }}
        onUpdated={(payload) =>
          onColumnUpdated?.({ card, column: avatarColumn ?? fallbackColumn('avatar'), ...payload })}
        onError={(message) => onEditError?.(message)}
      >
        <div
          class="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200 dark:bg-slate-700 dark:text-slate-200 dark:ring-slate-600"
        >
          {#if safeAvatarUrl && !avatarFailed}
            <img
              src={safeAvatarUrl}
              alt={`${displayTitle} avatar`}
              class="size-full object-cover"
              onerror={() => {
                failedAvatarUrl = safeAvatarUrl;
              }}
            />
          {:else}
            <span aria-hidden="true">{avatarInitials}</span>
          {/if}
        </div>
      </EditableValue>
    {/if}

    {#if hasMovementOptions || hasRowActions}
      <div
        class="flex items-center gap-1 flex-shrink-0"
        role="presentation"
        onclick={(e) => e.stopPropagation()}
        onkeydown={(e) => e.stopPropagation()}
      >
        {#if hasRowActions}
          <TableActions
            actions={card.actions ?? []}
            {table}
            row={cardAsRow}
            dropdown
            triggerDataTest="card-move-trigger"
            scrollLockSelector=".zt-kanban-card-list"
          >
            {#snippet renderAfter({ close })}
              {#if hasMovementOptions}
                <div class="my-1 border-t border-slate-100 dark:border-slate-800"></div>
                <KanbanCardMovementMenu
                  destinations={availableDestinations}
                  canReorder={canReorder && card.allowed?.reorder !== false}
                  onMoveTo={(dest) => {
                    onMoveTo?.(dest);
                    close();
                  }}
                  onMoveUp={() => {
                    onMoveUp?.();
                    close();
                  }}
                  onMoveDown={() => {
                    onMoveDown?.();
                    close();
                  }}
                />
              {/if}
            {/snippet}
          </TableActions>
        {:else if hasMovementOptions}
          <CommonDropdown
            ariaLabel={tableConfig.labels.moveCard ?? 'Move card'}
            scrollLockSelector=".zt-kanban-card-list"
          >
            {#snippet renderTrigger({ toggle })}
              <button
                type="button"
                class="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700/60 dark:hover:text-slate-200 cursor-pointer"
                aria-label={tableConfig.labels.moveCard ?? 'Move card'}
                title={tableConfig.labels.moveCard ?? 'Move card'}
                data-test="card-move-trigger"
                onclick={(e) => {
                  e.stopPropagation();
                  toggle();
                }}
              >
                <CommonIcon
                  icon={tableConfig.icons.cardActionMenu ?? 'heroicons:ellipsis-vertical'}
                  class="h-3.5 w-3.5"
                  aria-hidden="true"
                />
              </button>
            {/snippet}

            {#snippet children({ close })}
              <KanbanCardMovementMenu
                destinations={availableDestinations}
                canReorder={canReorder && card.allowed?.reorder !== false}
                onMoveTo={(dest) => {
                  onMoveTo?.(dest);
                  close();
                }}
                onMoveUp={() => {
                  onMoveUp?.();
                  close();
                }}
                onMoveDown={() => {
                  onMoveDown?.();
                  close();
                }}
              />
            {/snippet}
          </CommonDropdown>
        {/if}
      </div>
    {/if}
  </div>

  {#if descriptionColumn}
    <EditableValue
      column={descriptionColumn}
      row={cardAsRow}
      {tableClass}
      tableName={table?.name}
      source="kanban"
      {autoVisit}
      onInteraction={(event) =>
        handleDisplayColumnInteraction(descriptionColumn, event, card.description)}
      onUpdated={(payload) => handleDisplayColumnUpdated(descriptionColumn, payload)}
      onError={(message) => onEditError?.(message)}
    >
      <p
        class={[
          'mt-0.5 line-clamp-2 text-xs leading-[1.125rem] text-slate-500 dark:text-slate-400',
          card.description ? '' : 'italic opacity-70',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {card.description || tableConfig.labels.addDescription}
      </p>
    </EditableValue>
  {:else if card.description}
    <p class="mt-0.5 line-clamp-2 text-xs leading-[1.125rem] text-slate-500 dark:text-slate-400">
      {card.description}
    </p>
  {/if}

  {#if children}
    {@render children()}
  {:else if cardFields.length > 0}
    <div class="mt-2.5">
      <dl class="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        {#each cardFields as field (field.key)}
          {@const icon = fieldIcon(field.column)}
          <div
            data-test={`card-meta-${field.key}`}
            class="flex min-w-0 items-center gap-1 text-[11px] leading-4 text-slate-500 dark:text-slate-400"
            title={field.column.label}
          >
            <dt class="sr-only">{field.column.label}</dt>
            {#if icon}
              <CommonIcon {icon} class="size-3.5 shrink-0" aria-hidden="true" />
            {/if}
            <dd class="min-w-0 break-words">
              <EditableValue
                column={field.column}
                row={cardAsRow}
                {tableClass}
                tableName={table?.name}
                source="kanban"
                {autoVisit}
                onInteraction={(event) =>
                  onColumnClick?.({
                    name:
                      card._column_editing?.[field.key]?.emit ??
                      field.column.editor?.emit ??
                      'column-click',
                    row: card,
                    cardId: card.id,
                    columnId: column.key,
                    attribute: field.key,
                    value: cardValues[field.key],
                    column: field.column,
                    event,
                  })}
                onUpdated={(payload) =>
                  onColumnUpdated?.({ card, column: field.column, ...payload })}
                onError={(message) => onEditError?.(message)}
              >
                {#snippet children({ row: editedRow })}
                  <CellValue column={field.column} row={editedRow} />
                {/snippet}
              </EditableValue>
            </dd>
          </div>
        {/each}
      </dl>
    </div>
  {/if}
</div>

<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type {
    TableColumn,
    TableDefinition,
    TableResource,
    TableSorting,
  } from '../types/table.js';
  import type { TableApi } from '../hooks/useTable.svelte.js';

  export type SortDirection = 'asc' | 'desc';

  export type TableHeaderProps = {
    columns: TableColumn[];
    allColumns?: TableColumn[];
    sorting: TableSorting;
    sticky?: boolean;
    stickyOffsets: Record<string, number>;
    stickySides: Record<string, 'left' | 'right'>;
    isColumnSticky: (column: TableColumn) => boolean;
    reorderable?: boolean;
    tableApi?: TableApi | Pick<TableApi, 'reorderColumns'>;
    table?: TableDefinition | TableResource;
    prefix?: Snippet;
    renderHeader?: Snippet<[{ column: TableColumn }]>;
    headerRenderers?: Record<string, Snippet<[{ column: TableColumn }]> | undefined>;
    onSort?: (payload: { column: TableColumn; direction: SortDirection }) => void;
    onStick?: (column: TableColumn) => void;
    onHide?: (column: TableColumn) => void;
    onError?: (message: string) => void;
    onReorder?: (columns: string[]) => void;
  };
</script>

<script lang="ts">
  import TableCell from './TableCell.svelte';
  import TableHeaderDropdown from './TableHeaderDropdown.svelte';
  import CommonTooltip from './Common/CommonTooltip.svelte';
  import { useTableConfiguration } from '../config/tableConfig.svelte.js';
  import { useColumnPersistence } from '../hooks/useColumnPersistence.svelte.js';

  let {
    columns,
    allColumns,
    sorting,
    sticky = false,
    stickyOffsets,
    stickySides,
    isColumnSticky,
    reorderable,
    tableApi,
    table,
    prefix,
    renderHeader,
    headerRenderers,
    onSort,
    onStick,
    onHide,
    onError,
    onReorder,
  }: TableHeaderProps = $props();

  const tableConfig = $derived(useTableConfiguration());

  const canReorder = $derived(
    typeof reorderable === 'boolean'
      ? reorderable
      : Boolean(table?.reorderable ?? (table?.meta?.reorderable as boolean | undefined)),
  );

  const { persistColumnOrder } = useColumnPersistence(() => ({
    table,
    onError,
  }));

  let draggedAttr = $state<string | null>(null);
  let dropTargetAttr = $state<string | null>(null);
  let dropSide = $state<'left' | 'right' | null>(null);

  const canStick = (column: TableColumn): boolean =>
    Boolean(column.stickable ?? column.sticky ?? column.meta?.defaultToSticky);

  const isHeaderInteractive = (column: TableColumn): boolean =>
    Boolean(column.toggleable || column.sortable || canStick(column));

  const alignmentClass = (column: TableColumn): string =>
    column.alignment === 'right'
      ? 'justify-end'
      : column.alignment === 'center'
        ? 'justify-center'
        : 'justify-start';

  const sortColumn = (column: TableColumn, direction: SortDirection): void => {
    if (!column.sortable) {
      return;
    }
    onSort?.({ column, direction });
  };

  const stickColumn = (column: TableColumn): void => {
    if (!canStick(column)) {
      return;
    }
    onStick?.(column);
  };

  const hideColumn = (column: TableColumn): void => {
    if (!column.toggleable) {
      return;
    }
    onHide?.(column);
  };

  const onDragEnd = (): void => {
    draggedAttr = null;
    dropTargetAttr = null;
    dropSide = null;
  };

  const onDragStart = (event: DragEvent, column: TableColumn): void => {
    if (!canReorder) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target && target.closest('button, [role="button"], input, a')) {
      event.preventDefault();
      return;
    }

    draggedAttr = column.attribute;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', column.attribute);
    }
  };

  const onDragOver = (event: DragEvent, column: TableColumn): void => {
    if (!canReorder || !draggedAttr || draggedAttr === column.attribute) {
      return;
    }

    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }

    const th = event.currentTarget as HTMLElement | null;
    if (th) {
      const rect = th.getBoundingClientRect();
      const midX = rect.left + rect.width / 2;
      dropSide = event.clientX < midX ? 'left' : 'right';
      dropTargetAttr = column.attribute;
    }
  };

  const onDragLeave = (_event: DragEvent, column: TableColumn): void => {
    if (dropTargetAttr === column.attribute) {
      dropTargetAttr = null;
      dropSide = null;
    }
  };

  const onDrop = (event: DragEvent, targetColumn: TableColumn): void => {
    if (!canReorder) {
      return;
    }
    event.preventDefault();
    const source = draggedAttr;
    if (!source || source === targetColumn.attribute) {
      onDragEnd();
      return;
    }

    const currentAttrs = columns.map((c: TableColumn) => c.attribute);
    const fromIndex = currentAttrs.indexOf(source);
    const toIndex = currentAttrs.indexOf(targetColumn.attribute);

    if (fromIndex === -1 || toIndex === -1) {
      onDragEnd();
      return;
    }

    const updated = [...currentAttrs];
    const [moved] = updated.splice(fromIndex, 1);
    const targetIdx = updated.indexOf(targetColumn.attribute);
    const insertIndex = dropSide === 'left' ? targetIdx : targetIdx + 1;
    updated.splice(Math.max(0, insertIndex), 0, moved);

    let finalOrder = updated;
    if (allColumns && allColumns.length > 0) {
      const allAttrs = allColumns.map((c: TableColumn) => c.attribute);
      const fromAll = allAttrs.indexOf(source);
      if (fromAll !== -1 && allAttrs.includes(targetColumn.attribute)) {
        const allUpdated = [...allAttrs];
        const [movedAll] = allUpdated.splice(fromAll, 1);
        const allTargetIdx = allUpdated.indexOf(targetColumn.attribute);
        const allInsertIndex = dropSide === 'left' ? allTargetIdx : allTargetIdx + 1;
        allUpdated.splice(Math.max(0, allInsertIndex), 0, movedAll);
        finalOrder = allUpdated;
      }
    }

    const tableApiRef = tableApi;
    if (onReorder) {
      onReorder(finalOrder);
    } else if (tableApiRef && typeof tableApiRef.reorderColumns === 'function') {
      tableApiRef.reorderColumns(finalOrder);
    }

    void persistColumnOrder(finalOrder);
    onDragEnd();
  };
</script>

<thead
  class={[tableConfig.classes.thead, sticky ? 'sticky top-0 z-50' : 'relative z-50'].join(' ')}
>
  <tr class={tableConfig.classes.headerRow}>
    {@render prefix?.()}
    {#each columns as column (column.attribute)}
      {@const dragClasses = [
        canReorder ? tableConfig.classes.reorderableHeaderCell : '',
        canReorder && draggedAttr === column.attribute
          ? tableConfig.classes.reorderDraggingHeaderCell
          : '',
        canReorder && dropTargetAttr === column.attribute && dropSide === 'left'
          ? tableConfig.classes.reorderDropTargetLeft
          : '',
        canReorder && dropTargetAttr === column.attribute && dropSide === 'right'
          ? tableConfig.classes.reorderDropTargetRight
          : '',
      ]
        .filter(Boolean)
        .join(' ')}
      <TableCell
        as="th"
        {column}
        ariaSort={sorting.column === column.attribute && sorting.direction === 'asc'
          ? 'ascending'
          : sorting.column === column.attribute && sorting.direction === 'desc'
            ? 'descending'
            : column.sortable
              ? 'none'
              : undefined}
        stickyOffset={stickyOffsets[column.attribute]}
        stickySide={stickySides[column.attribute]}
        draggable={canReorder ? true : undefined}
        className={dragClasses}
        onDragStart={canReorder ? (e) => onDragStart(e, column) : undefined}
        onDragOver={canReorder ? (e) => onDragOver(e, column) : undefined}
        onDragLeave={canReorder ? (e) => onDragLeave(e, column) : undefined}
        onDrop={canReorder ? (e) => onDrop(e, column) : undefined}
        onDragEnd={canReorder ? onDragEnd : undefined}
      >
        {@const specificHeader =
          headerRenderers?.[column.attribute] ?? headerRenderers?.[`header(${column.attribute})`]}
        {#if isHeaderInteractive(column)}
          <TableHeaderDropdown
            {column}
            sortDirection={sorting.column === column.attribute ? sorting.direction : null}
            canStick={canStick(column)}
            isSticky={isColumnSticky(column)}
            triggerClass={[tableConfig.classes.headerButton, alignmentClass(column)]}
            onSort={(direction) => sortColumn(column, direction)}
            onStick={() => stickColumn(column)}
            onHide={() => hideColumn(column)}
          >
            {#if specificHeader}
              {@render specificHeader({ column })}
            {:else if renderHeader}
              {@render renderHeader({ column })}
            {:else if column.tooltip}
              <CommonTooltip text={column.tooltip}>
                <span class="min-w-0 truncate text-sm">{column.label}</span>
              </CommonTooltip>
            {:else}
              <span class="min-w-0 truncate text-sm">{column.label}</span>
            {/if}
          </TableHeaderDropdown>
        {:else}
          <span class={[tableConfig.classes.headerButton, alignmentClass(column)].join(' ')}>
            {#if specificHeader}
              {@render specificHeader({ column })}
            {:else if renderHeader}
              {@render renderHeader({ column })}
            {:else if column.tooltip}
              <CommonTooltip text={column.tooltip}>
                <span class="min-w-0 truncate text-sm">{column.label}</span>
              </CommonTooltip>
            {:else}
              <span class="min-w-0 truncate text-sm">{column.label}</span>
            {/if}
          </span>
        {/if}
      </TableCell>
    {/each}
  </tr>
</thead>

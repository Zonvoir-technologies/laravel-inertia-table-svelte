<script module lang="ts">
  import type { TableColumn, TableDefinition, TableMetaValue, TableResource } from '../types/table.js';
  import type { TableApi } from '../hooks/useTable.svelte.js';

  export type ToggleColumnsDropdownProps = {
    columns: TableColumn[];
    allColumns?: TableColumn[];
    isColumnVisible: (attribute: string) => boolean;
    reorderable?: boolean;
    tableApi?: TableApi | Pick<TableApi, 'reorderColumns'>;
    table?: TableDefinition | TableResource;
    onToggle?: (attribute: string) => void;
    onReorder?: (columns: string[]) => void;
  };
</script>

<script lang="ts">
  import Switch from './Switch.svelte';
  import CommonButton from './Common/CommonButton.svelte';
  import CommonDropdown from './Common/CommonDropdown.svelte';
  import CommonIcon from './Common/CommonIcon.svelte';
  import { useTableConfiguration } from '../config/tableConfig.svelte.js';
  import { useColumnPersistence } from '../hooks/useColumnPersistence.svelte.js';

  let {
    columns,
    allColumns,
    isColumnVisible,
    reorderable,
    tableApi,
    table,
    onToggle,
    onReorder,
  }: ToggleColumnsDropdownProps = $props();

  const tableConfig = $derived(useTableConfiguration());

  const canReorder = $derived(
    typeof reorderable === 'boolean'
      ? reorderable
      : Boolean(table?.reorderable ?? (table?.meta?.reorderable as boolean | undefined)),
  );

  const { persistColumnOrder, resetColumnOrder } = useColumnPersistence(() => ({
    table,
  }));

  let search = $state('');
  let draggedAttr = $state<string | null>(null);
  let dropTargetAttr = $state<string | null>(null);
  let dropPosition = $state<'before' | 'after' | null>(null);

  const activeColumnsList = $derived(
    allColumns && allColumns.length > 0 ? allColumns : columns,
  );

  const filteredColumns = $derived.by(() => {
    const term = search.trim().toLowerCase();

    if (!term) {
      return activeColumnsList;
    }

    return activeColumnsList.filter(
      (column: TableColumn): boolean =>
        column.label.toLowerCase().includes(term) || column.attribute.toLowerCase().includes(term),
    );
  });

  const onDragEnd = (): void => {
    draggedAttr = null;
    dropTargetAttr = null;
    dropPosition = null;
  };

  const onDragStart = (event: DragEvent, attribute: string): void => {
    if (!canReorder) {
      return;
    }
    draggedAttr = attribute;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', attribute);
    }
  };

  const onDragOver = (event: DragEvent, attribute: string): void => {
    if (!canReorder || !draggedAttr || draggedAttr === attribute) {
      return;
    }

    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }

    const targetEl = event.currentTarget as HTMLElement | null;
    if (targetEl) {
      const rect = targetEl.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      dropPosition = event.clientY < midY ? 'before' : 'after';
      dropTargetAttr = attribute;
    }
  };

  const onDragLeave = (_event: DragEvent, attribute: string): void => {
    if (dropTargetAttr === attribute) {
      dropTargetAttr = null;
      dropPosition = null;
    }
  };

  const onDrop = (_event: DragEvent, targetAttribute: string): void => {
    if (!canReorder) {
      return;
    }
    const source = draggedAttr;
    if (!source || source === targetAttribute) {
      onDragEnd();
      return;
    }

    const currentAttrs = activeColumnsList.map((c: TableColumn) => c.attribute);
    const fromIndex = currentAttrs.indexOf(source);
    if (fromIndex === -1 || !currentAttrs.includes(targetAttribute)) {
      onDragEnd();
      return;
    }

    const updatedAttrs = [...currentAttrs];
    const [moved] = updatedAttrs.splice(fromIndex, 1);
    const targetIdx = updatedAttrs.indexOf(targetAttribute);
    const insertIndex = dropPosition === 'before' ? targetIdx : targetIdx + 1;
    updatedAttrs.splice(Math.max(0, insertIndex), 0, moved);

    onReorder?.(updatedAttrs);
    if (!onReorder && tableApi && typeof tableApi.reorderColumns === 'function') {
      tableApi.reorderColumns(updatedAttrs);
    }

    void persistColumnOrder(updatedAttrs);
    onDragEnd();
  };

  const handleReset = async (): Promise<void> => {
    await resetColumnOrder();

    const metaCols = table?.meta?.columns;
    const originalOrder = Array.isArray(metaCols)
      ? metaCols
          .map((c) => {
            if (typeof c === 'string') return c;
            if (typeof c === 'object' && c !== null) {
              const col = c as TableColumn | Record<string, TableMetaValue>;
              return String(col.attribute ?? col.key ?? col.name ?? '');
            }
            return '';
          })
          .filter(Boolean)
      : [];

    if (originalOrder.length > 0) {
      onReorder?.(originalOrder);
      if (!onReorder && tableApi && typeof tableApi.reorderColumns === 'function') {
        tableApi.reorderColumns(originalOrder);
      }
    }
  };
</script>

<CommonDropdown width={canReorder ? 230 : 210} offset={8} align="start">
  {#snippet renderTrigger({ toggle, open })}
    <CommonButton
      type="button"
      variant="outline"
      aria-expanded={open}
      aria-haspopup="menu"
      leadingIcon="columns"
      onClick={toggle}
    >
      {tableConfig.labels.columns}
    </CommonButton>
    {/snippet}

  <div class={tableConfig.classes.dropdownHeader}>
      {tableConfig.labels.toggleColumns}
    </div>

    <div class={tableConfig.classes.dropdownSearchWrapper}>
      <input
        value={search}
        type="search"
        class={tableConfig.classes.dropdownSearchInput}
        placeholder={tableConfig.labels.toggleColumnSearch}
        oninput={(e) => {
          search = e.currentTarget.value;
        }}
        onclick={(e) => e.stopPropagation()}
      />
    </div>

    <div class="max-h-72 overflow-y-auto py-1">
      {#each filteredColumns as column (column.attribute)}
        <div
          draggable={canReorder ? true : undefined}
          tabindex="0"
          class={[
            tableConfig.classes.dropdownItem,
            canReorder ? tableConfig.classes.reorderDropdownItem : '',
            canReorder && draggedAttr === column.attribute
              ? tableConfig.classes.reorderDraggingHeaderCell
              : '',
            canReorder && dropTargetAttr === column.attribute && dropPosition === 'before'
              ? tableConfig.classes.reorderDropTargetTop
              : '',
            canReorder && dropTargetAttr === column.attribute && dropPosition === 'after'
              ? tableConfig.classes.reorderDropTargetBottom
              : '',
          ]
            .filter(Boolean)
            .join(' ')}
          role="menuitemcheckbox"
          aria-checked={isColumnVisible(column.attribute)}
          ondragstart={canReorder ? (e) => onDragStart(e, column.attribute) : undefined}
          ondragover={canReorder ? (e) => onDragOver(e, column.attribute) : undefined}
          ondragleave={canReorder ? (e) => onDragLeave(e, column.attribute) : undefined}
          ondrop={canReorder ? (e) => onDrop(e, column.attribute) : undefined}
          ondragend={canReorder ? onDragEnd : undefined}
          onclick={() => onToggle?.(column.attribute)}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onToggle?.(column.attribute);
            }
          }}
        >
          {#if canReorder}
            <span
              class={tableConfig.classes.dragHandle}
              title={tableConfig.labels.dragToReorder}
            >
              {#if tableConfig.icons.dragHandle}
                <CommonIcon icon={tableConfig.icons.dragHandle} class="h-3.5 w-3.5" />
              {/if}
            </span>
          {/if}

          <span class="truncate">{column.label}</span>

          <span
            class="ml-auto pl-2"
            role="presentation"
            onclick={(e) => e.stopPropagation()}
            onkeydown={(e) => e.stopPropagation()}
          >
            <Switch
              size="sm"
              checked={isColumnVisible(column.attribute)}
              onChange={() => onToggle?.(column.attribute)}
            />
          </span>
        </div>
      {/each}

      {#if filteredColumns.length === 0}
        <div class={tableConfig.classes.dropdownEmpty}>
          {tableConfig.labels.noColumnsFound}
        </div>
      {/if}
    </div>

    {#if canReorder}
      <div class="border-t border-slate-100 dark:border-slate-800 p-1.5">
        <button
          type="button"
          class={tableConfig.classes.reorderResetButton}
          onclick={(e) => {
            e.stopPropagation();
            void handleReset();
          }}
        >
          {tableConfig.labels.resetOrder}
        </button>
      </div>
    {/if}
</CommonDropdown>

<script lang="ts">
  import Table, { type TableProps } from '../src/components/Table.svelte';
  import KanbanBoard, { type KanbanBoardProps } from '../src/components/kanban/KanbanBoard.svelte';
  import type { KanbanCardSlotProps } from '../src/components/kanban/KanbanCardList.svelte';
  import type { KanbanColumnPayload, TableRow } from '../src/types/table';

  let {
    mode,
    kanbanProps,
    tableProps,
  }: {
    mode: 'board-slots' | 'board-drag-slot' | 'view-switcher-slot';
    kanbanProps?: KanbanBoardProps;
    tableProps?: TableProps<TableRow>;
  } = $props();
</script>

{#if mode === 'board-slots' && kanbanProps}
  <KanbanBoard
    {...kanbanProps}
    renderHeader={headerSlot}
    renderCard={cardSlot}
    renderEmpty={emptySlot}
    renderFooter={footerSlot}
  />
{:else if mode === 'board-drag-slot' && kanbanProps}
  <KanbanBoard
    {...kanbanProps}
    renderCard={dragCardSlot}
  />
{:else if mode === 'view-switcher-slot' && tableProps}
  <Table
    {...tableProps}
    slots={{
      'view-switcher': viewSwitcherSlot,
    }}
  />
{/if}

{#snippet headerSlot({ column }: { column: KanbanColumnPayload })}
  <div class="custom-header">{column.label} Custom</div>
{/snippet}

{#snippet cardSlot({ card }: KanbanCardSlotProps)}
  <div class="custom-card">{card.title} Custom Card</div>
{/snippet}

{#snippet emptySlot()}
  <div class="custom-empty">Custom empty message</div>
{/snippet}

{#snippet footerSlot()}
  <div class="custom-footer">Custom footer</div>
{/snippet}

{#snippet dragCardSlot({ card, draggable, onDragStart }: KanbanCardSlotProps)}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="custom-drag-card"
    {draggable}
    ondragstart={onDragStart}
  >
    {card.title}
  </div>
{/snippet}

{#snippet viewSwitcherSlot()}
  <div class="custom-switcher">Custom Switcher</div>
{/snippet}

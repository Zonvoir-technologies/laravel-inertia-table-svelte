<script module lang="ts">
  import type { KanbanColumnPayload } from '../../types/table.js';

  export interface KanbanCardMovementMenuProps {
    destinations: KanbanColumnPayload[];
    canReorder: boolean;
    onMoveTo?: (destinationKey: string) => void;
    onMoveUp?: () => void;
    onMoveDown?: () => void;
  }
</script>

<script lang="ts">
  import { useTableConfiguration } from '../../config/tableConfig.svelte.js';
  import CommonIcon from '../Common/CommonIcon.svelte';

  let {
    destinations,
    canReorder,
    onMoveTo,
    onMoveUp,
    onMoveDown,
  }: KanbanCardMovementMenuProps = $props();

  const tableConfig = $derived(useTableConfiguration());
</script>

<div
  class="py-1 min-w-[140px]"
  role="presentation"
  onclick={(e) => e.stopPropagation()}
  onkeydown={(e) => e.stopPropagation()}
>
  {#if destinations.length > 0}
    <div class="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
      {tableConfig.labels.moveCard ?? 'Move to'}
    </div>
    {#each destinations as destination (destination.key)}
      <button
        type="button"
        class="flex w-full items-center px-3 py-1.5 text-xs text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        data-test={`move-to-${destination.key}`}
        onclick={() => onMoveTo?.(destination.key)}
      >
        {destination.label}
      </button>
    {/each}
  {/if}

  {#if canReorder}
    {#if destinations.length > 0}
      <div class="my-1 border-t border-slate-100 dark:border-slate-800"></div>
    {/if}
    <button
      type="button"
      class="flex w-full items-center px-3 py-1.5 text-xs text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
      data-test="move-card-up"
      onclick={() => onMoveUp?.()}
    >
      <CommonIcon icon="heroicons:arrow-up" class="mr-1.5 h-3 w-3" />
      Move up
    </button>
    <button
      type="button"
      class="flex w-full items-center px-3 py-1.5 text-xs text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
      data-test="move-card-down"
      onclick={() => onMoveDown?.()}
    >
      <CommonIcon icon="heroicons:arrow-down" class="mr-1.5 h-3 w-3" />
      Move down
    </button>
  {/if}
</div>

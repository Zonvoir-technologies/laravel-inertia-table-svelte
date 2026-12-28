<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { TableAction, TableDefinition } from '../../types/table.js';

  export interface KanbanEmptyStateProps {
    title?: string | null;
    message?: string | null;
    icon?: string | null;
    action?: TableAction | null;
    table?: TableDefinition;
    children?: Snippet;
  }
</script>

<script lang="ts">
  import { useTableConfiguration } from '../../config/tableConfig.svelte.js';
  import CommonIcon from '../Common/CommonIcon.svelte';
  import TableActions from '../TableActions.svelte';

  let {
    title = null,
    message = null,
    icon = 'heroicons:inbox',
    action = null,
    table,
    children,
  }: KanbanEmptyStateProps = $props();

  const tableConfig = $derived(useTableConfiguration());
  const resolvedTitle = $derived(title ?? tableConfig.labels.noCards ?? 'No cards in this column');
</script>

<div class={tableConfig.classes.kanbanEmptyState} data-test="kanban-empty-state">
  {#if children}
    {@render children()}
  {:else}
    {#if icon}
      <CommonIcon
        {icon}
        class="mb-1.5 h-6 w-6 opacity-40"
        aria-hidden="true"
      />
    {/if}
    <p class="font-medium">{resolvedTitle}</p>
    {#if message}
      <p class="mt-0.5 text-[11px] opacity-75">{message}</p>
    {/if}
    {#if action}
      <div class="mt-4">
        <TableActions actions={[action]} {table} />
      </div>
    {/if}
  {/if}
</div>

<script module lang="ts">
  import type { TableFilterSource } from '../hooks/useTableFilters.svelte.js';

  export type TableFilterButtonProps = {
    open?: boolean;
    table?: TableFilterSource | null;
    activeCount?: number;
    onToggle?: () => void;
  };
</script>

<script lang="ts">
  import { twMerge } from 'tailwind-merge';
  import CommonButton from './Common/CommonButton.svelte';
  import CommonBadge from './Common/CommonBadge.svelte';
  import { useTableConfiguration, useTableDarkMode } from '../config/tableConfig.svelte.js';
  import { useTableFilters } from '../hooks/useTableFilters.svelte.js';

  let {
    open = false,
    table,
    activeCount,
    onToggle,
  }: TableFilterButtonProps = $props();

  const tableConfig = $derived(useTableConfiguration());
  const darkState = useTableDarkMode(() => tableConfig);
  const filtersApi = useTableFilters(() => table);

  const buttonClasses = $derived(twMerge('zonvoir-table-filter-btn', tableConfig?.classes?.filterButton));
  const count = $derived(typeof activeCount === 'number' ? activeCount : filtersApi.activeCount);
  const label = $derived(
    open
      ? (tableConfig?.labels?.hideFilters ?? 'Hide filters')
      : (tableConfig?.labels?.filters ?? 'Filters'),
  );
</script>

<CommonButton
  type="button"
  variant="outline"
  aria-label="Toggle table filters"
  aria-expanded={open}
  class={[
    buttonClasses,
    open ? 'bg-slate-100 dark:bg-slate-700/60 border-slate-400 dark:border-slate-600' : '',
    darkState.isDark ? darkState.darkClass : '',
  ]
    .filter(Boolean)
    .join(' ')}
  data-dark-mode={darkState.isDark ? 'enabled' : 'disabled'}
  leadingIcon="filter"
  onclick={() => onToggle?.()}
>
  <span>{label}</span>
  {#if count > 0}
    <CommonBadge
      variant="solid"
      size="xs"
      color="primary"
      round
      class="ml-1"
    >
      {count}
    </CommonBadge>
  {/if}
</CommonButton>

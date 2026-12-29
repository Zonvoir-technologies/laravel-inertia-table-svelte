<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { TableColumn } from '../types/table.js';

  export type SortDirection = 'asc' | 'desc';

  export type TableHeaderDropdownProps = {
    column: TableColumn;
    sortDirection?: SortDirection | null;
    canStick: boolean;
    isSticky: boolean;
    triggerClass?: string | string[];
    children?: Snippet;
    onSort?: (direction: SortDirection) => void;
    onStick?: () => void;
    onHide?: () => void;
  };
</script>

<script lang="ts">
  import { useTableConfiguration } from '../config/tableConfig.svelte.js';
  import CommonButton from './Common/CommonButton.svelte';
  import CommonDropdown from './Common/CommonDropdown.svelte';
  import CommonIcon from './Common/CommonIcon.svelte';

  let {
    column,
    sortDirection = null,
    canStick,
    isSticky,
    triggerClass,
    children: headerContent,
    onSort,
    onStick,
    onHide,
  }: TableHeaderDropdownProps = $props();

  const tableConfig = $derived(useTableConfiguration());

  const resolvedTriggerClass = $derived(
    Array.isArray(triggerClass) ? triggerClass.filter(Boolean).join(' ') : triggerClass,
  );
</script>

<CommonDropdown align="start" width={120} ariaLabel={column.label}>
  {#snippet renderTrigger({ open, toggle })}
    <div
      class={resolvedTriggerClass}
      role="button"
      tabindex="0"
      aria-expanded={open}
      aria-haspopup="menu"
      onclick={(e) => {
        e.stopPropagation();
        toggle();
      }}
      onkeydown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          toggle();
        }
      }}
    >
      {@render headerContent?.()}
      <CommonIcon
        icon={sortDirection === 'asc'
          ? 'sortAscending'
          : sortDirection === 'desc'
            ? 'sortDescending'
            : 'sort'}
      />
    </div>
  {/snippet}

  {#snippet children({ close })}
    {#if column.sortable}
      <div>
        <CommonButton
          type="button"
          variant="ghost"
          color="gray"
          size="sm"
          role="menuitem"
          leadingIcon="sortAscending"
          class={tableConfig.classes.headerMenuItem}
          onClick={() => {
            close();
            onSort?.('asc');
          }}
        >
          <span>{tableConfig.labels.ascending}</span>
        </CommonButton>
        <CommonButton
          type="button"
          variant="ghost"
          color="gray"
          size="sm"
          role="menuitem"
          leadingIcon="sortDescending"
          class={tableConfig.classes.headerMenuItem}
          onClick={() => {
            close();
            onSort?.('desc');
          }}
        >
          <span>{tableConfig.labels.descending}</span>
        </CommonButton>
      </div>
      <div class="my-1 border-t border-slate-100"></div>
    {/if}

    {#if canStick}
      <CommonButton
        type="button"
        variant="ghost"
        color="gray"
        size="sm"
        role="menuitem"
        class={tableConfig.classes.headerMenuItem}
        leadingIcon={isSticky ? 'unstick' : 'stick'}
        onClick={() => {
          close();
          onStick?.();
        }}
      >
        <span>{isSticky ? tableConfig.labels.unstick : tableConfig.labels.stick}</span>
      </CommonButton>
    {/if}

    {#if column.toggleable}
      <CommonButton
        type="button"
        variant="ghost"
        color="gray"
        size="sm"
        role="menuitem"
        class={tableConfig.classes.headerMenuItem}
        leadingIcon="hide"
        onClick={() => {
          close();
          onHide?.();
        }}
      >
        <span>{tableConfig.labels.hide}</span>
      </CommonButton>
    {/if}
  {/snippet}
</CommonDropdown>

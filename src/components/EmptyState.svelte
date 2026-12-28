<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { TableAction } from '../types/table.js';

  export type EmptyStateProps = {
    title?: string | null;
    message?: string | null;
    icon?: string | null;
    action?: TableAction | null;
    colspan?: number;
    children?: Snippet;
  };
</script>

<script lang="ts">
  import CommonIcon from './Common/CommonIcon.svelte';
  import TableActions from './TableActions.svelte';
  import { useTableConfiguration, useTableDarkMode } from '../config/tableConfig.svelte.js';

  let {
    title = null,
    message = null,
    icon = null,
    action = null,
    colspan = 1,
    children,
  }: EmptyStateProps = $props();

  const tableConfig = $derived(useTableConfiguration());
  const darkState = useTableDarkMode(() => tableConfig);
  const resolvedTitle = $derived(title ?? tableConfig.labels.noResults);
</script>

<tbody>
  <tr>
    <td {colspan} class={tableConfig.classes.emptyCell}>
      {#if children}
        {@render children()}
      {:else}
        <div class={tableConfig.classes.emptyContent}>
          {#if icon}
            <CommonIcon {icon} class={tableConfig.classes.emptyIcon} />
          {/if}
          <div class="space-y-1">
            {#if resolvedTitle}
              <p
                class={[
                  'text-sm font-medium text-slate-900',
                  darkState.isDark ? 'dark:text-slate-100' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {resolvedTitle}
              </p>
            {/if}
            {#if message}
              <p
                class={[
                  'text-sm text-slate-500',
                  darkState.isDark ? 'dark:text-slate-400' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {message}
              </p>
            {/if}
          </div>
          {#if action}
            <TableActions actions={[action]} />
          {/if}
        </div>
      {/if}
    </td>
  </tr>
</tbody>

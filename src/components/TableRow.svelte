<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { TableRow as TableRowType } from '../types/table.js';

  export type RowClickPayload<T extends TableRowType = TableRowType> = {
    row: T;
    event: MouseEvent;
  };

  export type TableRowProps<T extends TableRowType = TableRowType> = {
    row: T;
    clickable?: boolean;
    children?: Snippet;
    onClick?: (payload: RowClickPayload<T>) => void;
  };
</script>

<script lang="ts" generics="T extends TableRowType = TableRowType">
  import { useTableConfiguration } from '../config/tableConfig.svelte.js';

  let {
    row,
    clickable = false,
    children,
    onClick,
  }: TableRowProps<T> = $props();

  const tableConfig = $derived(useTableConfiguration());
</script>

<tr
  class={[
    tableConfig.classes.row,
    clickable ? 'cursor-pointer' : '',
  ]
    .filter(Boolean)
    .join(' ')}
  tabindex={clickable ? 0 : undefined}
  onclick={(event) => onClick?.({ row, event })}
  onkeydown={(event) => {
    if (clickable && (event.key === 'Enter' || event.key === ' ') && event.target === event.currentTarget) {
      event.preventDefault();
      onClick?.({ row, event: event as unknown as MouseEvent });
    }
  }}
>
  {@render children?.()}
</tr>

<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { TableRow as TableRowType } from '../types/table';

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
  import { useTableConfiguration } from '../config/tableConfig.svelte';

  let {
    row,
    clickable = true,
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
  onclick={(event) => onClick?.({ row, event })}
>
  {@render children?.()}
</tr>

<script module lang="ts">
  import type { TableColumn, TableRow } from '../../types/table';

  export type TextColumnProps = {
    column: TableColumn;
    row: TableRow;
  };
</script>

<script lang="ts">
  import { useDisplayValue } from '../../hooks/useCellValue';

  let { column, row }: TextColumnProps = $props();

  const displayValue = $derived(useDisplayValue(column, row));
</script>

<span>{displayValue}</span>

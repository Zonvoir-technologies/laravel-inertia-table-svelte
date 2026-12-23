<script module lang="ts">
  import type { TableColumn, TableRow } from '../../types/table';

  export type DateTimeColumnProps = {
    column: TableColumn;
    row: TableRow;
  };
</script>

<script lang="ts">
  import { useRawValue } from '../../hooks/useCellValue';
  import { formatDateValue } from '../../helpers/formatDateValue';

  let { column, row }: DateTimeColumnProps = $props();

  const displayValue = $derived(formatDateValue(column, useRawValue(column, row)));
</script>

<span>{displayValue}</span>

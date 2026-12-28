<script module lang="ts">
  import type { TableColumn, TableRow } from '../../types/table.js';

  export type DateColumnProps = {
    column: TableColumn;
    row: TableRow;
  };
</script>

<script lang="ts">
  import { useRawValue } from '../../hooks/useCellValue.js';
  import { formatDateValue } from '../../helpers/formatDateValue.js';

  let { column, row }: DateColumnProps = $props();

  const displayValue = $derived(formatDateValue(column, useRawValue(column, row), true));
</script>

<span>{displayValue}</span>

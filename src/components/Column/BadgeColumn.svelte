<script module lang="ts">
  import type { TableColumn, TableRow } from '../../types/table.js';

  export interface BadgeColumnProps {
    column: TableColumn;
    row: TableRow;
  }
</script>

<script lang="ts">
  import { useDisplayValue, resolveMeta } from '../../hooks/useCellValue.js';
  import CommonBadge from '../Common/CommonBadge.svelte';

  let { column, row }: BadgeColumnProps = $props();

  const displayValue = $derived(useDisplayValue(column, row));
  const badgeColor = $derived(resolveMeta(column.meta.colors, displayValue) ?? 'primary');
  const badgeVariant = $derived(
    typeof column.meta.variant === 'string' ? column.meta.variant : 'outline',
  );
  const mappedIcon = $derived(resolveMeta(column.meta.icons, displayValue));
  const badgeIcon = $derived(
    mappedIcon ?? (typeof column.meta.icon === 'string' ? column.meta.icon : ''),
  );
</script>

<CommonBadge variant={badgeVariant} color={badgeColor} icon={badgeIcon}>
  {displayValue}
</CommonBadge>

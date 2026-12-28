<script module lang="ts">
  import type { TableColumn, TableRow } from '../../types/table.js';

  export type BooleanColumnProps = {
    column: TableColumn;
    row: TableRow;
  };
</script>

<script lang="ts">
  import { twMerge } from 'tailwind-merge';
  import { useRawValue } from '../../hooks/useCellValue.js';
  import type { TableCellValue } from '../../types/table.js';
  import CommonIcon from '../Common/CommonIcon.svelte';
  import { useTableDarkMode } from '../../config/tableConfig.svelte.js';

  let { column, row }: BooleanColumnProps = $props();

  const darkState = useTableDarkMode();
  const rawValue = $derived(useRawValue(column, row));

  function toBool(value: TableCellValue): boolean {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    if (typeof value === 'string') {
      return ['true', '1', 'yes'].includes(value.toLowerCase());
    }
    return Boolean(value);
  }

  const boolValue = $derived(toBool(rawValue));
  const explicitIcon = $derived.by(() => {
    const rawIcon = boolValue ? column.meta.trueIcon : column.meta.falseIcon;
    return typeof rawIcon === 'string' && rawIcon.length > 0 ? rawIcon : '';
  });
  const defaultIconComponent = $derived(boolValue ? 'basil:check-solid' : 'basil:cross-solid');
  const label = $derived.by(() => {
    const rawLabel = boolValue ? column.meta.trueLabel : column.meta.falseLabel;
    return typeof rawLabel === 'string' ? rawLabel : boolValue ? 'Yes' : 'No';
  });
  const isIconMode = $derived(column.meta.displayAs === 'icon');

  const iconClasses = $derived(
    twMerge(
      [
        'h-5 w-5 shrink-0',
        boolValue
          ? `text-green-600${darkState.isDark ? ' dark:text-green-300' : ''}`
          : `text-red-600${darkState.isDark ? ' dark:text-red-300' : ''}`,
        column.cellClass,
      ]
        .filter(Boolean)
        .join(' '),
    ),
  );
</script>

{#if isIconMode}
  <span
    class={[
      'inline-flex h-7 w-7 items-center justify-center rounded-full',
      boolValue
        ? `bg-green-100${darkState.isDark ? ' dark:bg-green-950' : ''}`
        : `bg-red-100${darkState.isDark ? ' dark:bg-red-950' : ''}`,
    ].join(' ')}
  >
    <CommonIcon
      icon={explicitIcon || defaultIconComponent}
      class={iconClasses}
    />
  </span>
{:else}
  <span>{label}</span>
{/if}

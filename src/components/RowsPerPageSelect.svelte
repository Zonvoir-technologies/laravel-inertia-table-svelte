<script module lang="ts">
  export type RowsPerPageSelectProps = {
    value?: number;
    options: number[];
    onChange?: (value: number) => void;
  };
</script>

<script lang="ts">
  import { useTableConfiguration, useTableDarkMode } from '../config/tableConfig.svelte.js';

  let {
    value = $bindable(15),
    options,
    onChange,
  }: RowsPerPageSelectProps = $props();

  const tableConfig = $derived(useTableConfiguration());
  const darkState = useTableDarkMode(() => tableConfig);
</script>

<select
  {value}
  class={[
    'h-9 min-w-16 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none hover:bg-slate-50 focus:border-slate-400',
    darkState.isDark
      ? 'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus:border-slate-500'
      : '',
  ]
    .filter(Boolean)
    .join(' ')}
  aria-label={tableConfig.labels.rowsPerPage}
  data-test="rows-per-page-trigger"
  onchange={(e) => {
    const next = Number((e.currentTarget as HTMLSelectElement).value);
    value = next;
    onChange?.(next);
  }}
>
  {#each options as option (option)}
    <option value={option} data-test="rows-per-page-option">
      {option}
    </option>
  {/each}
</select>

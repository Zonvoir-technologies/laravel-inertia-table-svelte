<script module lang="ts">
  import type { ImageConfig, TableAction, TableColumn, TableRow } from '../types/table.js';

  export type CellValueProps = {
    column: TableColumn;
    row: TableRow;
    rowIndex?: number;
    rowNumberStart?: number;
  };
</script>

<script lang="ts">
  import BadgeColumn from './Column/BadgeColumn.svelte';
  import BooleanColumn from './Column/BooleanColumn.svelte';
  import DateColumn from './Column/DateColumn.svelte';
  import DateTimeColumn from './Column/DateTimeColumn.svelte';
  import ImageColumn from './Column/ImageColumn.svelte';
  import NumberColumn from './Column/NumberColumn.svelte';
  import TextColumn from './Column/TextColumn.svelte';
  import TableActions from './TableActions.svelte';

  let {
    column,
    row,
    rowIndex = 0,
    rowNumberStart = 1,
  }: CellValueProps = $props();

  const columnAttr = $derived(column.attribute || column.key || column.name || '');
  const image: ImageConfig | null = $derived(row._column_images?.[columnAttr] ?? null);
  const actionDropdown: boolean = $derived(Boolean(column.meta?.asDropdown ?? column.meta?.dropdown));
  const rowActions: TableAction[] = $derived(Array.isArray(row._actions) ? row._actions : []);
  const serialNumber: number = $derived(rowNumberStart + rowIndex);
</script>

{#snippet typedColumn()}
  {#if column.type === 'badge'}
    <BadgeColumn {column} {row} />
  {:else if column.type === 'boolean'}
    <BooleanColumn {column} {row} />
  {:else if column.type === 'numeric'}
    <NumberColumn {column} {row} />
  {:else if column.type === 'date'}
    <DateColumn {column} {row} />
  {:else if column.type === 'date-time'}
    <DateTimeColumn {column} {row} />
  {:else}
    <TextColumn {column} {row} />
  {/if}
{/snippet}

{#if column.type === 'serial-number'}
  <span>{serialNumber}</span>
{:else if column.type === 'action'}
  <TableActions actions={rowActions} {row} dropdown={actionDropdown} />
{:else if column.type === 'image'}
  <ImageColumn {column} {row} {image} />
{:else if image}
  <ImageColumn {column} {row} {image} showContent>
    {@render typedColumn()}
  </ImageColumn>
{:else}
  {@render typedColumn()}
{/if}

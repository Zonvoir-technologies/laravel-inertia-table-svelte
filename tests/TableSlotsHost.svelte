<script lang="ts">
  import Table, { type TableProps } from '../src/components/Table.svelte';
  import TableConfigurationProvider from '../src/config/TableConfigurationProvider.svelte';
  import type { TableConfiguration } from '../src/config/tableConfig.svelte';
  import type { TableColumn, TablePagination, TableRow, TableDefinition } from '../src/types/table';

  let {
    mode = 'full-slots',
    tableProps,
    providerConfig,
  }: {
    mode?:
      'full-slots' | 'empty-slot' | 'loading-slot' | 'filter-panel-slot' | 'provider-and-slots';
    tableProps: TableProps<TableRow>;
    providerConfig?: TableConfiguration;
  } = $props();
</script>

{#if mode === 'filter-panel-slot'}
  <Table
    {...tableProps}
    slots={{
      'filter-panel': filterPanelSlot,
    }}
  />
{:else if mode === 'empty-slot'}
  <Table
    {...tableProps}
    slots={{
      emptyState: emptySlot,
    }}
  />
{:else if mode === 'loading-slot'}
  <Table
    {...tableProps}
    slots={{
      loadingState: loadingSlot,
    }}
  />
{:else if mode === 'provider-and-slots'}
  <TableConfigurationProvider config={providerConfig}>
    <Table
      {...tableProps}
      slots={{
        beforeSearch: compatBeforeSearch,
        header: compatHeader,
        'cell(name)': compatNameCell,
        'filter(role)': compatRoleFilter,
      }}
    />
  </TableConfigurationProvider>
{:else}
  <Table
    {...tableProps}
    slots={{
      beforeSearch: beforeSearchSlot,
      afterSearch: afterSearchSlot,
      beforeActions: beforeActionsSlot,
      afterActions: afterActionsSlot,
      'column-toggle': columnToggleSlot,
      exports: exportsSlot,
      'header(name)': headerNameSlot,
      'cell(role)': cellRoleSlot,
      pagination: paginationSlot,
    }}
  />
{/if}

{#snippet filterPanelSlot({ table }: { table: TableDefinition })}
  <div data-test="custom-sidebar">Custom Filter Sidebar for {table.name}</div>
{/snippet}

{#snippet beforeSearchSlot()}
  <span data-test="before-search">BeforeSearch</span>
{/snippet}

{#snippet afterSearchSlot()}
  <span data-test="after-search">AfterSearch</span>
{/snippet}

{#snippet beforeActionsSlot()}
  <span data-test="before-actions">BeforeActions</span>
{/snippet}

{#snippet afterActionsSlot()}
  <span data-test="after-actions">AfterActions</span>
{/snippet}

{#snippet columnToggleSlot()}
  <button type="button" data-test="custom-col-toggle">Cols</button>
{/snippet}

{#snippet exportsSlot()}
  <button type="button" data-test="custom-exports">Exp</button>
{/snippet}

{#snippet headerNameSlot({ column }: { column: TableColumn })}
  <span data-test="custom-header">{column.label}!</span>
{/snippet}

{#snippet cellRoleSlot({ value }: { value: unknown })}
  <em data-test="custom-cell">{String(value)}</em>
{/snippet}

{#snippet paginationSlot({ pagination }: { pagination: TablePagination })}
  <div data-test="custom-pagination">Page {pagination.currentPage}</div>
{/snippet}

{#snippet emptySlot()}
  <div data-test="custom-empty">Zero users</div>
{/snippet}

{#snippet loadingSlot()}
  <tr data-test="custom-loading">
    <td colspan={3}>Fetching...</td>
  </tr>
{/snippet}

{#snippet compatBeforeSearch()}
  <div data-testid="slot-before-search">Toolbar Prefix</div>
{/snippet}

{#snippet compatHeader({ column }: { column: TableColumn })}
  <span data-testid="slot-col-header">Col: {column.label}</span>
{/snippet}

{#snippet compatNameCell({ value }: { value: unknown })}
  <strong data-testid="slot-cell">{String(value).toUpperCase()}</strong>
{/snippet}

{#snippet compatRoleFilter()}
  <div data-testid="slot-filter">Role Custom Filter</div>
{/snippet}

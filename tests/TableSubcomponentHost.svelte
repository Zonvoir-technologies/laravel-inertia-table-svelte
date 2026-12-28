<script lang="ts">
  import { createRawSnippet } from 'svelte';
  import Table, { type TableProps } from '../src/components/Table.svelte';
  import TableActions from '../src/components/TableActions.svelte';
  import TableBulkActions from '../src/components/TableBulkActions.svelte';
  import TableExports from '../src/components/TableExports.svelte';
  import TableBody, { type TableBodyProps } from '../src/components/TableBody.svelte';
  import TableHeader, { type TableHeaderProps } from '../src/components/TableHeader.svelte';
  import TableFilterDrawer from '../src/components/TableFilterDrawer.svelte';
  import TableFilterHeader from '../src/components/TableFilterHeader.svelte';
  import type { CustomActionHandler } from '../src/hooks/useActions.svelte';
  import type { CustomFilterSlotProps } from '../src/hooks/useTableContext.svelte';
  import type { FilterDefinition } from '../src/hooks/useTableFilters.svelte';
  import type { TableAction, TableExport, TableResource, TableRow, TableRowKey } from '../src/types/table';

  let {
    mode,
    tableProps,
    bodyProps,
    headerProps,
    actions = [],
    exportsList = [],
    tableData,
    selectedKeys = [],
    onCustomAction,
    onExecuted,
    onSlotCaptured,
    filters = [],
  }: {
    mode:
      | 'nested-actions'
      | 'nested-bulk'
      | 'nested-exports'
      | 'table-body'
      | 'table-header'
      | 'drawer-slot'
      | 'drawer-controlled'
      | 'header-slot';
    tableProps?: TableProps<TableRow>;
    bodyProps?: TableBodyProps<TableRow>;
    headerProps?: TableHeaderProps;
    actions?: TableAction[];
    exportsList?: TableExport[];
    tableData?: TableResource;
    selectedKeys?: TableRowKey[];
    onCustomAction?: CustomActionHandler;
    onExecuted?: (payload: unknown) => void;
    onSlotCaptured?: (props: CustomFilterSlotProps) => void;
    filters?: FilterDefinition[];
  } = $props();

  let drawerOpen = $state(true);

  const roleFilterSlot = createRawSnippet<[CustomFilterSlotProps]>((getProps) => ({
    render: () => {
      onSlotCaptured?.(getProps());
      return '<div data-testid="custom-drawer-slot">Custom Role Drawer</div>';
    },
  }));

  const statusFilterSlot = createRawSnippet<[CustomFilterSlotProps]>(() => ({
    render: () => '<div class="custom-status-drawer">Custom Status Drawer Slot Content</div>',
  }));

  const headerRoleSlot = createRawSnippet<[CustomFilterSlotProps]>((getProps) => ({
    render: () => {
      onSlotCaptured?.(getProps());
      return '<div data-testid="custom-header-slot">Custom Role Popover</div>';
    },
  }));
</script>

{#if mode === 'nested-actions' && tableData}
  <Table {...tableProps} table={tableData}>
    {#snippet renderActions({ table })}
      <TableActions
        {table}
        {selectedKeys}
        {actions}
        {onCustomAction}
        {onExecuted}
      />
    {/snippet}
  </Table>
{:else if mode === 'nested-bulk' && tableData}
  <Table {...tableProps} table={tableData}>
    {#snippet renderActions({ table })}
      <TableBulkActions
        {table}
        {selectedKeys}
        {actions}
        {onCustomAction}
        {onExecuted}
      />
    {/snippet}
  </Table>
{:else if mode === 'nested-exports' && tableData}
  <Table {...tableProps} table={tableData}>
    {#snippet renderExports()}
      <TableExports exports={exportsList} {onExecuted} />
    {/snippet}
  </Table>
{:else if mode === 'table-body' && bodyProps}
  <table>
    <TableBody {...bodyProps} />
  </table>
{:else if mode === 'table-header' && headerProps}
  <table>
    <TableHeader {...headerProps} />
  </table>
{:else if mode === 'drawer-slot'}
  <TableFilterDrawer
    open={true}
    teleport={false}
    {filters}
    value={{ role: { comparator: 'equals', value: 'admin' } }}
    activeCount={1}
    filterSlots={{
      'filter(role)': roleFilterSlot,
    }}
  />
{:else if mode === 'drawer-controlled'}
  <TableFilterDrawer
    open={drawerOpen}
    teleport={false}
    {filters}
    onOpenChange={(next) => {
      drawerOpen = next;
    }}
    filterSlots={{
      'filter(status)': statusFilterSlot,
    }}
  />
{:else if mode === 'header-slot'}
  <TableFilterHeader
    open={true}
    {filters}
    value={{ role: { comparator: 'equals', value: 'admin' } }}
    activeCount={1}
    filterSlots={{
      'filter(role)': headerRoleSlot,
    }}
  />
{/if}

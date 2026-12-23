<script lang="ts">
  import TableConfigurationProvider from '../../src/config/TableConfigurationProvider.svelte';
  import TableFilterDrawer from '../../src/components/TableFilterDrawer.svelte';
  import TestConfigChild from './TestConfigChild.svelte';
  import type { TableConfiguration } from '../../src/config/tableConfig.svelte';
  import type { TableFilterSource } from '../../src/hooks/useTableFilters.svelte';

  let {
    config,
    mode = 'child',
    tableData,
  }: {
    config?: TableConfiguration;
    mode?: 'child' | 'drawer';
    tableData?: TableFilterSource | null;
  } = $props();
</script>

<TableConfigurationProvider {config}>
  {#if mode === 'drawer' && tableData}
    <TableFilterDrawer open={true} teleport={false} table={tableData} />
  {:else}
    <TestConfigChild />
  {/if}
</TableConfigurationProvider>

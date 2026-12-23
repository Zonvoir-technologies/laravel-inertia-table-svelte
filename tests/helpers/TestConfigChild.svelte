<script lang="ts">
  import { iconFor, tableClass, useTableConfiguration } from '../../src/config/tableConfig.svelte';

  const configuration = $derived(useTableConfiguration());
</script>

<output
  data-class={tableClass('root', ['extra', false, 'extra'], configuration)}
  data-search-icon={String(iconFor('search', configuration))}
  data-fallback-icon={String(iconFor('unconfigured-icon', configuration))}
  data-label={configuration.labels.search}
></output>

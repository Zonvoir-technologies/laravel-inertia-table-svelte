<script lang="ts">
  import type { Snippet } from 'svelte';
  import { provideTableConfiguration, type TableConfiguration } from './tableConfig.svelte.js';

  let {
    config,
    children,
  }: {
    config?: TableConfiguration;
    children?: Snippet;
  } = $props();

  provideTableConfiguration(() => config);
</script>

{@render children?.()}

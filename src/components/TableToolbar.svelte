<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTableConfiguration } from '../config/tableConfig.svelte.js';
  import CommonIcon from './Common/CommonIcon.svelte';
  let {
    name,
    custom,
    beforeSearch,
    afterSearch,
    search,
    onSearch,
    children,
  }: {
    name: string;
    custom?: Snippet;
    beforeSearch?: Snippet;
    afterSearch?: Snippet;
    search: string;
    onSearch: (value: string) => void;
    children: Snippet;
  } = $props();
  const tableConfig = $derived(useTableConfiguration());
</script>

<header class={tableConfig.classes.toolbar}>
  <h2 class="sr-only">{name}</h2>

  {#if custom}
    {@render custom()}
  {:else}
    <div class={tableConfig.classes.toolbarContent}>
      <div class={tableConfig.classes.toolbarSearch}>
        {@render beforeSearch?.()}
        <label class={[tableConfig.classes.search, 'group'].join(' ')}>
          <span
            class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400 transition-colors group-focus-within:text-[var(--zt-primary,#64748b)]"
          >
            <CommonIcon icon="search" class="h-4 w-4" />
          </span>
          <input
            name="search"
            value={search}
            type="search"
            autocomplete="off"
            class={tableConfig.classes.searchInput}
            placeholder={tableConfig.labels.search}
            oninput={(e) => onSearch(e.currentTarget.value)}
          />
        </label>
        {@render afterSearch?.()}
      </div>

      <div class={tableConfig.classes.toolbarActions}>
        {@render children()}
      </div>
    </div>
  {/if}
</header>

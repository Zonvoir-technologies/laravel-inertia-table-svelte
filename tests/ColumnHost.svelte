<script lang="ts">
  import DateColumn from '../src/components/Column/DateColumn.svelte';
  import DateTimeColumn from '../src/components/Column/DateTimeColumn.svelte';
  import BooleanColumn from '../src/components/Column/BooleanColumn.svelte';
  import ImageColumn, { type ImageColumnProps } from '../src/components/Column/ImageColumn.svelte';
  import type { TableColumn } from '../src/types/table';

  let {
    mode,
    dateCol,
    dtCol,
    textCol,
    iconCol,
    imageProps,
    content = '',
  }: {
    mode: 'dates' | 'booleans' | 'image';
    dateCol?: TableColumn;
    dtCol?: TableColumn;
    textCol?: TableColumn;
    iconCol?: TableColumn;
    imageProps?: ImageColumnProps;
    content?: string;
  } = $props();
</script>

{#if mode === 'dates' && dateCol && dtCol}
  <DateColumn column={dateCol} row={{ id: 1, born_on: '2025-06-05T14:30:00Z' }} />
  <DateTimeColumn column={dtCol} row={{ id: 1, created_at: '2025-06-05 14:30:00' }} />
{:else if mode === 'booleans' && textCol && iconCol}
  <BooleanColumn column={textCol} row={{ id: 1, enabled: 'yes' }} />
  <BooleanColumn column={textCol} row={{ id: 2, enabled: 0 }} />
  <BooleanColumn column={iconCol} row={{ id: 3, enabled: true }} />
  <BooleanColumn column={iconCol} row={{ id: 4, enabled: false }} />
{:else if mode === 'image' && imageProps}
  <ImageColumn {...imageProps}>
    {#if content}{content}{/if}
  </ImageColumn>
{/if}

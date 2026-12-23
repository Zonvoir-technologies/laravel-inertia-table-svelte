<script lang="ts">
  import Icon from '@iconify/svelte';
  import { useTableConfiguration, type TableIcon } from '../../config/tableConfig.svelte';

  export type CommonIconProps = {
    icon: TableIcon;
    class?: string;
    'aria-hidden'?: boolean | 'true' | 'false';
    'data-icon'?: string;
    [key: string]: unknown;
  };

  let {
    icon,
    class: className,
    ...rest
  }: CommonIconProps = $props();

  const tableConfig = $derived(useTableConfiguration());
  const resolvedIcon = $derived<TableIcon | null>(
    typeof icon !== 'string' ? icon : (tableConfig.icons[icon] ?? icon),
  );
  const CustomIcon = $derived(typeof resolvedIcon !== 'string' ? resolvedIcon : null);
</script>

{#if CustomIcon}
  <CustomIcon class={className} {...rest} />
{:else if typeof resolvedIcon === 'string' && resolvedIcon !== ''}
  <Icon
    icon={resolvedIcon}
    class={className}
    {...rest}
  />
{/if}

<script module lang="ts">
  const BUILTIN_ICONS = new Set([
    'heroicons:ellipsis-vertical',
    'heroicons:eye',
    'heroicons:eye-slash',
    'heroicons:exclamation-triangle',
    'heroicons:exclamation-circle',
    'heroicons:arrow-down-tray',
    'heroicons:funnel',
    'fontisto:angle-dobule-left',
    'fontisto:angle-dobule-right',
    'fontisto:angle-left',
    'fontisto:angle-right',
    'heroicons:arrow-path',
    'heroicons:magnifying-glass',
    'heroicons:chevron-up-down',
    'heroicons:arrow-up',
    'heroicons:arrow-down',
    'heroicons:lock-closed',
    'heroicons:lock-open',
    'heroicons:chevron-down',
    'heroicons:x-mark',
    'heroicons:plus',
    'heroicons:calendar',
    'heroicons:calendar-days',
    'heroicons:clock',
    'heroicons:check',
    'heroicons:check-circle',
    'heroicons:chart-bar',
    'akar-icons:drag-vertical',
    'heroicons:table-cells',
    'heroicons:view-columns',
  ]);
</script>

<script lang="ts">
  import Icon from '@iconify/svelte';
  import DefaultIcon from './DefaultIcon.svelte';
  import { useTableConfiguration, type TableIcon } from '../../config/tableConfig.svelte.js';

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
{:else if typeof resolvedIcon === 'string' && BUILTIN_ICONS.has(resolvedIcon)}
  <DefaultIcon
    name={resolvedIcon}
    class={className}
    {...rest}
  />
{:else if typeof resolvedIcon === 'string' && resolvedIcon !== ''}
  <Icon
    icon={resolvedIcon}
    class={className}
    {...rest}
  />
{/if}

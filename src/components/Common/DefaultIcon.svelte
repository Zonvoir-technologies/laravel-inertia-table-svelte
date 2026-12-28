<script lang="ts">
  type IconProps = {
    name: string;
    class?: string;
    'aria-hidden'?: boolean | 'true' | 'false';
    'data-icon'?: string;
    [key: string]: unknown;
  };

  let { name, class: className, ...rest }: IconProps = $props();
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  class={className}
  data-icon={name}
  {...rest}
>
  {#if name === 'heroicons:ellipsis-vertical'}
    <circle cx="12" cy="5" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="12" cy="19" r="1.5" fill="currentColor" stroke="none" />
  {:else if name === 'heroicons:eye'}
    <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  {:else if name === 'heroicons:eye-slash'}
    <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" />
    <line x1="3" y1="3" x2="21" y2="21" />
  {:else if name === 'heroicons:exclamation-triangle'}
    <polygon points="12,3 22,20 2,20" />
    <line x1="12" y1="9" x2="12" y2="14" />
    <circle cx="12" cy="17" r="1" fill="currentColor" stroke="none" />
  {:else if name === 'heroicons:exclamation-circle'}
    <circle cx="12" cy="12" r="9" />
    <line x1="12" y1="8" x2="12" y2="13" />
    <circle cx="12" cy="16.5" r="1" fill="currentColor" stroke="none" />
  {:else if name === 'heroicons:arrow-down-tray'}
    <line x1="12" y1="4" x2="12" y2="15" />
    <polyline points="7,10 12,15 17,10" />
    <line x1="4" y1="19" x2="20" y2="19" />
  {:else if name === 'heroicons:funnel'}
    <polygon points="3,4 21,4 14,12 14,19 10,21 10,12" />
  {:else if name === 'fontisto:angle-dobule-left'}
    <polyline points="11,17 6,12 11,7" />
    <polyline points="18,17 13,12 18,7" />
  {:else if name === 'fontisto:angle-dobule-right'}
    <polyline points="13,17 18,12 13,7" />
    <polyline points="6,17 11,12 6,7" />
  {:else if name === 'fontisto:angle-left'}
    <polyline points="15,18 9,12 15,6" />
  {:else if name === 'fontisto:angle-right'}
    <polyline points="9,18 15,12 9,6" />
  {:else if name === 'heroicons:arrow-path'}
    <path d="M20 12a8 8 0 1 1-2.3-5.6" />
    <polyline points="20,4 20,9 15,9" />
  {:else if name === 'heroicons:magnifying-glass'}
    <circle cx="11" cy="11" r="7" />
    <line x1="16.5" y1="16.5" x2="21" y2="21" />
  {:else if name === 'heroicons:chevron-up-down'}
    <polyline points="8,9 12,5 16,9" />
    <polyline points="8,15 12,19 16,15" />
  {:else if name === 'heroicons:arrow-up'}
    <line x1="12" y1="19" x2="12" y2="5" />
    <polyline points="6,11 12,5 18,11" />
  {:else if name === 'heroicons:arrow-down'}
    <line x1="12" y1="5" x2="12" y2="19" />
    <polyline points="6,13 12,19 18,13" />
  {:else if name === 'heroicons:lock-closed'}
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  {:else if name === 'heroicons:lock-open'}
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 7.5-1.8" />
  {:else if name === 'heroicons:chevron-down'}
    <polyline points="6,9 12,15 18,9" />
  {:else if name === 'heroicons:x-mark'}
    <line x1="6" y1="6" x2="18" y2="18" />
    <line x1="18" y1="6" x2="6" y2="18" />
  {:else if name === 'heroicons:plus'}
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  {:else if name === 'heroicons:calendar' || name === 'heroicons:calendar-days'}
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <line x1="3" y1="10" x2="21" y2="10" />
    <line x1="8" y1="3" x2="8" y2="7" />
    <line x1="16" y1="3" x2="16" y2="7" />
  {:else if name === 'heroicons:clock'}
    <circle cx="12" cy="12" r="9" />
    <polyline points="12,7 12,12 15,14" />
  {:else if name === 'heroicons:check'}
    <polyline points="5,13 10,18 19,6" />
  {:else if name === 'heroicons:inbox'}
    <path d="M3 13l3-9h12l3 9v7H3z M3 13h5l2 3h4l2-3h5" />
  {:else if name === 'heroicons:check-circle'}
    <circle cx="12" cy="12" r="9" />
    <polyline points="8,12 11,15 16,9" />
  {:else if name === 'heroicons:chart-bar'}
    <line x1="6" y1="19" x2="6" y2="12" />
    <line x1="12" y1="19" x2="12" y2="6" />
    <line x1="18" y1="19" x2="18" y2="10" />
  {:else if name === 'akar-icons:drag-vertical'}
    <circle cx="9" cy="6" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="15" cy="6" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="9" cy="12" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="15" cy="12" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="9" cy="18" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="15" cy="18" r="1.2" fill="currentColor" stroke="none" />
  {:else if name === 'heroicons:table-cells'}
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <line x1="3" y1="10" x2="21" y2="10" />
    <line x1="3" y1="15" x2="21" y2="15" />
    <line x1="10" y1="4" x2="10" y2="20" />
  {:else if name === 'heroicons:view-columns'}
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <line x1="9" y1="4" x2="9" y2="20" />
    <line x1="15" y1="4" x2="15" y2="20" />
  {/if}
</svg>

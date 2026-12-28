<script module lang="ts">
  import type {
    ActiveFilterState,
    FilterDefinition,
    FilterDraftState,
    TableFilterSource,
  } from '../hooks/useTableFilters.svelte.js';
  import type { FilterSlotsMap } from '../hooks/useTableContext.svelte.js';

  export type TableFilterPanelProps = {
    open?: boolean;
    table?: TableFilterSource | null;
    filters?: FilterDefinition[];
    value?: Record<string, FilterDraftState>;
    activeCount?: number;
    baseUrl?: () => string;
    navigate?: (url: string) => void;
    autoVisit?: boolean;
    filterSlots?: FilterSlotsMap;
    onOpenChange?: (val: boolean) => void;
    onChange?: (val: Record<string, FilterDraftState>) => void;
    onApply?: () => void;
    onClear?: () => void;
    onClose?: () => void;
    onFilterChange?: (val: ActiveFilterState[]) => void;
  };
</script>

<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { twMerge } from 'tailwind-merge';
  import CommonButton from './Common/CommonButton.svelte';
  import CommonIcon from './Common/CommonIcon.svelte';
  import { useTableConfiguration, useTableDarkMode } from '../config/tableConfig.svelte.js';
  import { useFilterSlots } from '../hooks/useTableContext.svelte.js';
  import {
    useTableFilters,
    hasInvalidDraft,
    type FilterValue,
    type ExtensibleTable,
  } from '../hooks/useTableFilters.svelte.js';
  import FilterEditor from './filters/FilterEditor.svelte';
  import ActiveFilters from './ActiveFilters.svelte';

  let {
    open = $bindable(false),
    table,
    filters,
    value,
    activeCount: _activeCount,
    baseUrl,
    navigate,
    autoVisit = true,
    filterSlots: filterSlotsProp,
    onOpenChange,
    onChange,
    onApply,
    onClear,
    onClose,
    onFilterChange,
  }: TableFilterPanelProps = $props();

  const filtersApi = useTableFilters(
    () => table,
    () => ({ autoVisit, onFilterChange, baseUrl, navigate }),
  );

  const tableConfig = $derived(useTableConfiguration());
  const darkState = useTableDarkMode(() => tableConfig);
  const contextFilterSlots = useFilterSlots();

  let panelRef = $state<HTMLElement | null>(null);
  let availableHeight = $state('calc(100dvh - 1rem)');

  const panelClasses = $derived.by(() => {
    const customFilter = tableConfig?.classes?.filter;
    const customPanel = tableConfig?.classes?.filterPanel || tableConfig?.classes?.filterDrawer;
    const baseClasses =
      'zonvoir-table-filter-panel relative rounded-lg flex w-72 h-full sm:w-80 shrink-0 flex-col self-stretch border border-slate-200 bg-white';
    const darkClasses = darkState.isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : '';
    return twMerge(baseClasses, darkClasses, customFilter, customPanel);
  });

  const panelStickyClasses = $derived.by(() => {
    const customFilter = tableConfig?.classes?.filter;
    const customPanel = tableConfig?.classes?.filterPanel || tableConfig?.classes?.filterDrawer;
    const baseClasses =
      'zonvoir-table-filter-panel-sticky rounded-lg sticky top-0 flex flex-col w-full bg-white';
    const darkClasses = darkState.isDark ? 'bg-slate-900 text-slate-100' : '';
    return twMerge(baseClasses, darkClasses, customFilter, customPanel);
  });

  const panelHeaderClasses = $derived.by(() => {
    const custom =
      tableConfig?.classes?.filterPanelHeader || tableConfig?.classes?.filterDrawerHeader;
    const baseClasses =
      'shrink-0 flex items-center justify-between border-b border-slate-200 px-5 py-3.5';
    const darkClasses = darkState.isDark ? 'border-slate-800 text-slate-100' : '';
    return twMerge(baseClasses, darkClasses, custom);
  });

  const panelBodyClasses = $derived.by(() => {
    const custom = tableConfig?.classes?.filterPanelBody || tableConfig?.classes?.filterDrawerBody;
    const baseClasses = 'flex-1 min-h-0 overflow-y-auto px-5 py-2 divide-y divide-slate-100';
    const darkClasses = darkState.isDark ? 'divide-slate-800' : '';
    return twMerge(baseClasses, darkClasses, custom);
  });

  const panelFooterClasses = $derived.by(() => {
    const custom =
      tableConfig?.classes?.filterPanelFooter || tableConfig?.classes?.filterDrawerFooter;
    const baseClasses =
      'rounded-b-lg shrink-0 mt-auto flex items-center justify-between border-t border-slate-200 px-5 py-3 bg-slate-50';
    const darkClasses = darkState.isDark ? 'border-slate-800 bg-slate-950/40 text-slate-400' : '';
    return twMerge(baseClasses, darkClasses, custom);
  });

  const filterCloseIcon = $derived(tableConfig?.icons?.filterClose ?? 'heroicons:x-mark');
  const filtersLabel = $derived(tableConfig?.labels?.filters ?? 'Filters');
  const resetAllLabel = $derived(tableConfig?.labels?.resetAll ?? 'Reset All');
  const applyFiltersLabel = $derived(tableConfig?.labels?.applyFilters ?? 'Apply Filters');
  const noFiltersLabel = $derived(
    tableConfig?.labels?.noFiltersAvailable ?? 'No filters available.',
  );

  const hideFiltersLabel = $derived.by(() => {
    const label = tableConfig?.labels?.closeFiltersPanel ?? tableConfig?.labels?.hideFilters;
    return typeof label === 'string' && label !== '' ? label : 'Close filters panel';
  });

  let isDirty = false;
  let wasOpen = false;
  let lastActiveFiltersKey = '';

  const updateAvailableHeight = (): void => {
    if (typeof window === 'undefined' || !panelRef) return;
    const rect = panelRef.getBoundingClientRect();
    const topOffset = Math.max(0, rect.top);
    availableHeight = `${Math.max(200, Math.floor(window.innerHeight - topOffset - 12))}px`;
  };

  $effect(() => {
    const activeFiltersKey = JSON.stringify(filtersApi.activeFilters);

    if (!open) {
      wasOpen = false;
      isDirty = false;
      lastActiveFiltersKey = activeFiltersKey;
      return;
    }

    if (!wasOpen) {
      wasOpen = true;
      isDirty = false;
      lastActiveFiltersKey = activeFiltersKey;
      if (table) {
        untrack(() => filtersApi.initDraft());
      }
      void tick().then(updateAvailableHeight);
    } else if (table && (activeFiltersKey !== lastActiveFiltersKey || !isDirty)) {
      lastActiveFiltersKey = activeFiltersKey;
      isDirty = false;
      untrack(() => filtersApi.initDraft());
    }
  });

  $effect(() => {
    if (!open || typeof window === 'undefined') return;
    const handleViewport = () => updateAvailableHeight();
    window.addEventListener('resize', handleViewport);
    window.addEventListener('scroll', handleViewport, true);
    return () => {
      window.removeEventListener('resize', handleViewport);
      window.removeEventListener('scroll', handleViewport, true);
    };
  });

  const resolvedFilters = $derived(
    filters && filters.length > 0 ? filters : filtersApi.filterDefinitions,
  );
  const resolvedModelValue = $derived(value !== undefined ? value : filtersApi.draftFilters);

  const setResolvedModelValue = (val: Record<string, FilterDraftState>): void => {
    if (value !== undefined) {
      onChange?.(val);
    } else {
      filtersApi.setDraftFilters(val);
    }
  };

  const isApplyDisabled = $derived(
    hasInvalidDraft(resolvedFilters, resolvedModelValue, filtersApi.activeFilters),
  );

  const updateFilterValue = (key: string, val: FilterDraftState | null): void => {
    isDirty = true;
    const updated = { ...resolvedModelValue };
    if (!val) {
      delete updated[key];
    } else {
      updated[key] = val;
    }
    setResolvedModelValue(updated);
  };

  const close = (): void => {
    isDirty = false;
    open = false;
    onOpenChange?.(false);
    onClose?.();
  };

  const handleEditFilter = (index: number): void => {
    const activeItem = filtersApi.editFilter(index);
    if (activeItem) {
      const el = panelRef?.querySelector<HTMLElement>(
        `[data-filter-key="${activeItem.key}"] select, [data-filter-key="${activeItem.key}"] input`,
      );
      el?.focus();
    }
  };

  const handleRemoveFilter = (index: number): void => {
    const activeItem = filtersApi.activeFilters[index];
    if (!activeItem) return;
    const remaining = filtersApi.activeFilters.filter((_, i) => i !== index);
    const updated = { ...resolvedModelValue };
    delete updated[activeItem.key];
    setResolvedModelValue(updated);
    if (table) {
      filtersApi.applyFilters(remaining);
    }
    onApply?.();
  };

  const handleApply = (): void => {
    if (isApplyDisabled) {
      return;
    }
    isDirty = false;
    if (table) {
      filtersApi.applyFilters(resolvedModelValue);
    }
    onApply?.();
  };

  const handleReset = (): void => {
    isDirty = false;
    if (table) {
      filtersApi.clearFilters();
    }
    onClear?.();
    close();
  };

  const handleSlotUpdate = (
    filter: FilterDefinition,
    rawVal: FilterValue | FilterDraftState | null,
  ): void => {
    if (rawVal === null || rawVal === undefined || rawVal === '') {
      updateFilterValue(filter.key, null);
    } else if (typeof rawVal === 'object' && !Array.isArray(rawVal) && 'value' in rawVal) {
      updateFilterValue(filter.key, rawVal);
    } else {
      const defaultComp = filter.default?.comparator || filter.comparators[0]?.key || 'equals';
      const currentComp = resolvedModelValue[filter.key]?.comparator || defaultComp;
      updateFilterValue(filter.key, { comparator: currentComp, value: rawVal });
    }
  };

  const slotTable = $derived(
    (table ?? { resetAllFilters: handleReset }) as ExtensibleTable & {
      resetAllFilters: () => void;
    },
  );

  const getFilterSlot = (key: string) => {
    return (
      filterSlotsProp?.[`filter(${key})`] ??
      filterSlotsProp?.[`filter-${key}`] ??
      filterSlotsProp?.[key] ??
      contextFilterSlots?.[`filter(${key})`] ??
      contextFilterSlots?.[`filter-${key}`] ??
      contextFilterSlots?.[key] ??
      null
    );
  };
</script>

{#if open}
  <aside
    bind:this={panelRef}
    class={[panelClasses, darkState.isDark ? darkState.darkClass : ''].filter(Boolean).join(' ')}
    data-dark-mode={darkState.isDark ? 'enabled' : 'disabled'}
    aria-label={tableConfig.labels.tableFilters}
  >
    <div class={panelStickyClasses} style={`max-height: ${availableHeight}`}>
      <div class={panelHeaderClasses}>
        <div class="flex items-center gap-2">
          <h3
            class={darkState.isDark
              ? 'text-sm font-semibold text-white'
              : 'text-sm font-semibold text-slate-900'}
          >
            {filtersLabel}
          </h3>
        </div>
        <button
          type="button"
          aria-label={hideFiltersLabel}
          class={darkState.isDark
            ? 'rounded-lg p-1 text-slate-500 hover:bg-slate-800 hover:text-slate-200 transition-colors'
            : 'rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors'}
          onclick={close}
        >
          <CommonIcon icon={filterCloseIcon} class="h-4 w-4" />
        </button>
      </div>

      <ActiveFilters
        class="shrink-0"
        definitions={resolvedFilters}
        filters={filtersApi.activeFilters}
        onEdit={handleEditFilter}
        onRemove={handleRemoveFilter}
      />

      <div class={panelBodyClasses}>
        {#if resolvedFilters.length > 0}
          {#each resolvedFilters as filter (filter.key)}
            {@const slotRenderer = getFilterSlot(filter.key)}
            {#if slotRenderer}
              <div>
                {@render slotRenderer({
                  filter,
                  value: resolvedModelValue[filter.key]?.value,
                  comparator: resolvedModelValue[filter.key]?.comparator,
                  draft: resolvedModelValue[filter.key],
                  update: (rawVal) => handleSlotUpdate(filter, rawVal),
                  setDisplayValue: () => undefined,
                  table: slotTable,
                  close,
                })}
              </div>
            {:else}
              <FilterEditor
                definition={filter}
                value={resolvedModelValue[filter.key]}
                onChange={(val) => updateFilterValue(filter.key, val)}
              />
            {/if}
          {/each}
        {:else}
          <div class="py-12 text-center text-xs text-slate-400 dark:text-slate-500">
            {noFiltersLabel}
          </div>
        {/if}
      </div>

      <div class={panelFooterClasses}>
        <CommonButton size="sm" variant="ghost" onclick={handleReset}>
          {resetAllLabel}
        </CommonButton>
        <CommonButton size="sm" disabled={isApplyDisabled} onclick={handleApply}>
          {applyFiltersLabel}
        </CommonButton>
      </div>
    </div>
  </aside>
{/if}

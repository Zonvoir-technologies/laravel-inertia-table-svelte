<script module lang="ts">
  import type {
    ActiveFilterState,
    FilterDefinition,
    FilterDraftState,
    TableFilterSource,
  } from '../hooks/useTableFilters.svelte.js';
  import type { FilterSlotsMap } from '../hooks/useTableContext.svelte.js';

  export type TableFilterHeaderProps = {
    open?: boolean;
    table?: TableFilterSource | null;
    filters?: FilterDefinition[];
    value?: Record<string, FilterDraftState>;
    activeCount?: number;
    baseUrl?: () => string;
    navigate?: (url: string) => void;
    autoVisit?: boolean;
    filterSlots?: FilterSlotsMap;
    onChange?: (value: Record<string, FilterDraftState>) => void;
    onApply?: () => void;
    onClear?: () => void;
    onClose?: () => void;
    onFilterChange?: (filters: ActiveFilterState[]) => void;
  };

  export type TableFilterHeaderRef = {
    handleClearAll: () => void;
    resetAllFilters: () => void;
    getActiveCount: () => number;
  };
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { twMerge } from 'tailwind-merge';
  import CommonButton from './Common/CommonButton.svelte';
  import CommonDropdown from './Common/CommonDropdown.svelte';
  import CommonIcon from './Common/CommonIcon.svelte';
  import { useTableConfiguration, useTableDarkMode } from '../config/tableConfig.svelte.js';
  import { useFilterSlots } from '../hooks/useTableContext.svelte.js';
  import FilterEditor from './filters/FilterEditor.svelte';
  import {
    useTableFilters,
    hasFilterContent,
    hasInvalidDraft,
    formatFilterValue,
    useClauseSymbols,
    type FilterValue,
    type ExtensibleTable,
  } from '../hooks/useTableFilters.svelte.js';

  let {
    open = false,
    table = null,
    filters = [],
    value,
    activeCount,
    baseUrl,
    navigate,
    autoVisit = true,
    filterSlots: filterSlotsProp,
    onChange,
    onApply,
    onClear,
    onClose: _onClose,
    onFilterChange,
  }: TableFilterHeaderProps = $props();

  const filtersApi = useTableFilters(
    () => table,
    () => ({ autoVisit, onFilterChange, baseUrl, navigate }),
  );

  const clauseSymbols = $derived(useClauseSymbols());
  const tableConfig = $derived(useTableConfiguration());
  const darkState = useTableDarkMode(() => tableConfig);
  const contextFilterSlots = useFilterSlots();

  const themeClasses = (classes: string): string =>
    darkState.isDark
      ? classes
      : classes
          .replace(/(?:^|\s)dark:[^\s]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

  let isDirty = false;
  let wasOpen = false;
  let customDisplayValues = $state<Record<string, string>>({});
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  const headerClasses = $derived.by(() => {
    const customFilter = tableConfig?.classes?.filter;
    const customHeader = tableConfig?.classes?.filterHeader;
    const baseClasses = 'zonvoir-table-filter-header border-b border-slate-200 bg-white px-4 py-3';
    const darkClasses = darkState.isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : '';
    return twMerge(baseClasses, darkClasses, customFilter, customHeader);
  });

  const filterChevronIcon = $derived(tableConfig?.icons?.filterChevron ?? 'heroicons:chevron-down');
  const filterCloseIcon = $derived(tableConfig?.icons?.filterClose ?? 'heroicons:x-mark');
  const clearFilterLabel = $derived(tableConfig?.labels?.clearFilter ?? 'Clear filter');
  const clearAllFiltersLabel = $derived(
    tableConfig?.labels?.clearAllFilters ?? 'Clear all filters',
  );
  const noFiltersLabel = $derived(
    tableConfig?.labels?.noFiltersAvailable ?? 'No filters available',
  );

  const getFilterByLabel = (label: string): string => {
    const fn = tableConfig?.labels?.filterBy;
    if (typeof fn === 'function') {
      return fn(label);
    }
    return `Filter by ${label}`;
  };

  const setCustomDisplayValue = (key: string, val: string): void => {
    customDisplayValues = { ...customDisplayValues, [key]: val };
  };

  let lastActiveFiltersKey = '';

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
      return;
    }
    if (table && (activeFiltersKey !== lastActiveFiltersKey || !isDirty)) {
      lastActiveFiltersKey = activeFiltersKey;
      isDirty = false;
      untrack(() => filtersApi.initDraft());
    }
  });

  $effect(() => {
    return () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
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

  const currentActiveCount = $derived(
    typeof activeCount === 'number' ? activeCount : filtersApi.activeCount,
  );

  export const getActiveCount = (): number => currentActiveCount;

  const isFilterActive = (key: string): boolean => {
    const current = resolvedModelValue[key] as FilterDraftState | undefined;
    if (current) {
      if (current.active !== undefined) {
        return Boolean(current.active);
      }
      if (current.comparator === 'is_set' || current.comparator === 'is_not_set') {
        return true;
      }
      return hasFilterContent(current.value);
    }
    return false;
  };

  const getComparatorLabel = (filter: FilterDefinition): string => {
    if (filter.withoutClause) {
      return '';
    }
    const current = resolvedModelValue[filter.key];
    const key =
      current?.comparator || filter.default?.comparator || filter.comparators[0]?.key || 'equals';
    const customSymbol = clauseSymbols[key];
    if (customSymbol !== undefined) {
      return customSymbol;
    }
    const comp = filter.comparators.find((c) => c.key === key);
    return comp ? comp.label : key;
  };

  const getFilterDisplayValue = (key: string): string => {
    if (customDisplayValues[key] !== undefined) {
      return customDisplayValues[key];
    }
    const current = resolvedModelValue[key];
    if (!current) return '';
    if (current.comparator === 'is_set' || current.comparator === 'is_not_set') {
      return '';
    }
    if (current.value === null && current.active) {
      return tableConfig.labels.filterNull;
    }
    if (current.value == null || current.value === '') {
      return '';
    }
    const definition = resolvedFilters.find((f) => f.key === key);
    if (definition) {
      return formatFilterValue(definition, current.value, tableConfig.labels);
    }
    if (Array.isArray(current.value)) {
      const from = current.value[0] != null ? String(current.value[0]) : '';
      const to = current.value[1] != null ? String(current.value[1]) : '';
      if (from && to) return `${from} – ${to}`;
      if (from) return `From ${from}`;
      if (to) return `To ${to}`;
      return '';
    }
    return String(current.value);
  };

  const updateFilterValue = (
    key: string,
    val: FilterDraftState | null,
  ): Record<string, FilterDraftState> => {
    isDirty = true;
    const updated = { ...resolvedModelValue };
    if (!val) {
      delete updated[key];
    } else {
      updated[key] = val;
    }
    setResolvedModelValue(updated);
    return updated;
  };

  const applyDebounced = (): void => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      if (hasInvalidDraft(resolvedFilters, resolvedModelValue, filtersApi.activeFilters)) {
        return;
      }
      if (table) {
        filtersApi.applyFilters(resolvedModelValue);
      }
      isDirty = false;
      onApply?.();
    }, 400);
  };

  const onFilterUpdate = (key: string, val: FilterDraftState | null): void => {
    if (!val) {
      updateFilterValue(key, null);
      applyDebounced();
      return;
    }

    const hasContent = hasFilterContent(val.value) || val.active === true;
    const current = resolvedModelValue[key];
    const wasActive = Boolean(
      current &&
      (current.active !== undefined
        ? current.active
        : current.comparator === 'is_set' ||
          current.comparator === 'is_not_set' ||
          hasFilterContent(current.value)),
    );

    const draftState: FilterDraftState = {
      ...val,
      active: hasContent ? (val.active ?? true) : false,
    };

    updateFilterValue(key, draftState);

    if (hasContent || wasActive) {
      applyDebounced();
    }
  };

  const handleEnter = (closeDropdown?: () => void): void => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    if (hasInvalidDraft(resolvedFilters, resolvedModelValue, filtersApi.activeFilters)) {
      return;
    }
    if (table) {
      filtersApi.applyFilters(resolvedModelValue);
    }
    isDirty = false;
    onApply?.();
    closeDropdown?.();
  };

  const clearSingleFilter = (key: string): void => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    const nextDisplay = { ...customDisplayValues };
    delete nextDisplay[key];
    customDisplayValues = nextDisplay;
    const updated = updateFilterValue(key, null);
    if (table) {
      filtersApi.applyFilters(updated);
    }
    isDirty = false;
    onApply?.();
  };

  export const handleClearAll = (): void => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    customDisplayValues = {};
    if (table) {
      filtersApi.clearFilters();
    }
    onClear?.();
  };

  export const resetAllFilters = handleClearAll;

  const onCustomFilterUpdate = (
    filter: FilterDefinition,
    rawVal: FilterValue | FilterDraftState | null,
  ): void => {
    if (rawVal === null || rawVal === undefined || rawVal === '') {
      onFilterUpdate(filter.key, null);
      return;
    }
    if (
      typeof rawVal === 'object' &&
      rawVal !== null &&
      !Array.isArray(rawVal) &&
      'value' in rawVal
    ) {
      onFilterUpdate(filter.key, rawVal);
      return;
    }
    const defaultComp = filter.default?.comparator || filter.comparators[0]?.key || 'equals';
    const currentComp = resolvedModelValue[filter.key]?.comparator || defaultComp;
    onFilterUpdate(filter.key, {
      comparator: currentComp,
      value: rawVal,
      active: true,
    });
  };

  const tableWithHelpers = $derived.by(() => {
    if (!table || typeof table !== 'object') {
      return {
        resetAllFilters: handleClearAll,
      };
    }
    return new Proxy(table as object, {
      get(target, prop, receiver) {
        if (prop === 'resetAllFilters') {
          return handleClearAll;
        }
        return Reflect.get(target, prop, receiver);
      },
    });
  });

  const slotTable = $derived(tableWithHelpers as ExtensibleTable & { resetAllFilters: () => void });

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

  const setupDropdownOverflow = (domNode: HTMLElement) => {
    const sync = () => {
      const dropdown = domNode.closest<HTMLElement>('.zt-dropdown');
      if (dropdown) {
        dropdown.style.overflow = 'visible';
        if (darkState.isDark) {
          dropdown.classList.add(darkState.darkClass);
        } else {
          dropdown.classList.remove(darkState.darkClass);
        }
      }
    };
    sync();
    return {
      update: sync,
    };
  };
</script>

{#if open}
  <section
    aria-label={tableConfig.labels.tableFilters}
    class={[headerClasses, darkState.isDark ? darkState.darkClass : ''].filter(Boolean).join(' ')}
    data-dark-mode={darkState.isDark ? 'enabled' : 'disabled'}
  >
    <div
      class="flex flex-nowrap items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
    >
      {#if resolvedFilters.length > 0}
        {#each resolvedFilters as filter (filter.key)}
          {@const slotRenderer = getFilterSlot(filter.key)}
          <CommonDropdown align="start" width={280}>
            {#snippet renderTrigger({ open: isOpen, toggle })}
              <div
                class={[
                  'rounded-lg inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border px-3 py-1.5 text-xs transition-colors select-none',
                  isFilterActive(filter.key)
                    ? themeClasses(
                        'border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-800 ring-0',
                      )
                    : themeClasses(
                        'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800',
                      ),
                  isOpen
                    ? themeClasses(
                        'border-[var(--zt-primary,#64748b)] ring-0 dark:border-[var(--zt-primary,#94a3b8)]',
                      )
                    : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <button
                  type="button"
                  aria-label={getFilterByLabel(filter.label)}
                  class="flex items-center gap-1.5 focus:outline-none cursor-pointer"
                  onclick={() => toggle()}
                >
                  <span class={themeClasses('text-slate-500 dark:text-slate-400 font-semibold')}>
                    {filter.label}
                  </span>

                  {#if !filter.withoutClause && getComparatorLabel(filter)}
                    <span class={themeClasses('font-semibold text-slate-800 dark:text-slate-100')}>
                      {getComparatorLabel(filter)}
                    </span>
                  {/if}

                  {#if isFilterActive(filter.key) && getFilterDisplayValue(filter.key)}
                    <span
                      class={themeClasses(
                        'max-w-[140px] truncate text-slate-600 dark:text-slate-300',
                      )}
                    >
                      {getFilterDisplayValue(filter.key)}
                    </span>
                  {/if}

                  {#if !isFilterActive(filter.key) || !getFilterDisplayValue(filter.key)}
                    <CommonIcon
                      icon={filterChevronIcon}
                      class={themeClasses('h-3 w-3 text-slate-400 dark:text-slate-500')}
                    />
                  {/if}
                </button>

                {#if isFilterActive(filter.key)}
                  <span
                    role="button"
                    tabindex={0}
                    aria-label={clearFilterLabel}
                    class={themeClasses(
                      '-mr-1 ml-0.5 rounded-full p-0.5 text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-slate-200 cursor-pointer inline-flex items-center justify-center',
                    )}
                    onclick={(e) => {
                      e.stopPropagation();
                      clearSingleFilter(filter.key);
                    }}
                    onkeydown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.stopPropagation();
                        e.preventDefault();
                        clearSingleFilter(filter.key);
                      }
                    }}
                  >
                    <CommonIcon icon={filterCloseIcon} class="h-3 w-3" />
                  </span>
                {/if}
              </div>
            {/snippet}

            {#snippet children({ close })}
              <div
                use:setupDropdownOverflow
                class={['zonvoir-filter-popover', darkState.isDark ? darkState.darkClass : '']
                  .filter(Boolean)
                  .join(' ')}
                data-dark-mode={darkState.isDark ? 'enabled' : 'disabled'}
              >
                {#if slotRenderer}
                  {@render slotRenderer({
                    filter,
                    value: resolvedModelValue[filter.key]?.value,
                    comparator: resolvedModelValue[filter.key]?.comparator,
                    draft: resolvedModelValue[filter.key],
                    update: (val) => onCustomFilterUpdate(filter, val),
                    setDisplayValue: (val) => setCustomDisplayValue(filter.key, val),
                    table: slotTable,
                    close,
                  })}
                {:else}
                  <FilterEditor
                    definition={filter}
                    value={resolvedModelValue[filter.key]}
                    compact
                    onChange={(val) => onFilterUpdate(filter.key, val)}
                    onEnter={() => handleEnter(close)}
                  />
                {/if}
              </div>
            {/snippet}
          </CommonDropdown>
        {/each}

        {#if currentActiveCount > 0}
          <CommonButton
            size="sm"
            variant="ghost"
            class="shrink-0 whitespace-nowrap text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            onclick={handleClearAll}
          >
            {clearAllFiltersLabel}
          </CommonButton>
        {/if}
      {:else}
        <div class={themeClasses('py-1 text-xs text-slate-400 dark:text-slate-500')}>
          {noFiltersLabel}
        </div>
      {/if}
    </div>
  </section>
{/if}

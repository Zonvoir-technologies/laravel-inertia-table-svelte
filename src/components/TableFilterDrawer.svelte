<script module lang="ts">
  import type {
    ActiveFilterState,
    FilterDefinition,
    FilterDraftState,
    TableFilterSource,
  } from '../hooks/useTableFilters.svelte';
  import type { FilterSlotsMap } from '../hooks/useTableContext.svelte';

  export type TableFilterDrawerProps = {
    open?: boolean;
    table?: TableFilterSource | null;
    filters?: FilterDefinition[];
    value?: Record<string, FilterDraftState>;
    activeCount?: number;
    autoVisit?: boolean;
    teleport?: boolean;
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
  import { tick } from 'svelte';
  import { twMerge } from 'tailwind-merge';
  import { portal } from '../actions/portal';
  import CommonIcon from './Common/CommonIcon.svelte';
  import { useTableConfiguration, useTableDarkMode } from '../config/tableConfig.svelte';
  import { usePageScrollLock } from '../hooks/usePageScrollLock';
  import { useFilterSlots } from '../hooks/useTableContext.svelte';
  import {
    useTableFilters,
    hasInvalidDraft,
    type FilterValue,
    type ExtensibleTable,
  } from '../hooks/useTableFilters.svelte';
  import FilterEditor from './filters/FilterEditor.svelte';
  import ActiveFilters from './ActiveFilters.svelte';

  let {
    open = $bindable(false),
    table,
    filters,
    value,
    activeCount,
    autoVisit = true,
    teleport = true,
    filterSlots: filterSlotsProp,
    onOpenChange,
    onChange,
    onApply,
    onClear,
    onClose,
    onFilterChange,
  }: TableFilterDrawerProps = $props();

  const filtersApi = useTableFilters(
    () => table,
    () => ({ autoVisit, onFilterChange }),
  );

  const tableConfig = $derived(useTableConfiguration());
  const darkState = useTableDarkMode(() => tableConfig);
  const contextFilterSlots = useFilterSlots();
  const { lockPageScroll, unlockPageScroll } = usePageScrollLock();

  let isDirty = false;
  let wasOpen = false;
  let lastActiveFiltersKey = '';
  let previousActiveElement: HTMLElement | null = null;
  let dialogRef = $state<HTMLDivElement | null>(null);

  const drawerClasses = $derived.by(() => {
    const customFilter = tableConfig?.classes?.filter;
    const customDrawer = tableConfig?.classes?.filterDrawer ?? tableConfig?.classes?.filterPanel;
    const baseClasses =
      'w-screen max-w-sm sm:max-w-md bg-white shadow-2xl flex flex-col border-l border-slate-200';
    const darkClasses = darkState.isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : '';
    return twMerge(baseClasses, darkClasses, customFilter, customDrawer);
  });

  const drawerHeaderClasses = $derived.by(() => {
    const custom =
      tableConfig?.classes?.filterDrawerHeader ?? tableConfig?.classes?.filterPanelHeader;
    const baseClasses =
      'shrink-0 flex items-center justify-between border-b border-slate-200 px-5 py-4';
    const darkClasses = darkState.isDark ? 'border-slate-800 text-slate-100' : '';
    return twMerge(baseClasses, darkClasses, custom);
  });

  const drawerBodyClasses = $derived.by(() => {
    const custom =
      tableConfig?.classes?.filterDrawerBody ?? tableConfig?.classes?.filterPanelBody;
    const baseClasses =
      'flex-1 overflow-y-auto px-5 py-2 divide-y divide-slate-100';
    const darkClasses = darkState.isDark ? 'divide-slate-800' : '';
    return twMerge(baseClasses, darkClasses, custom);
  });

  const drawerFooterClasses = $derived.by(() => {
    const custom =
      tableConfig?.classes?.filterDrawerFooter ?? tableConfig?.classes?.filterPanelFooter;
    const baseClasses =
      'shrink-0 flex items-center justify-between border-t border-slate-200 px-5 py-3.5 bg-slate-50';
    const darkClasses = darkState.isDark ? 'border-slate-800 bg-slate-950/40 text-slate-400' : '';
    return twMerge(baseClasses, darkClasses, custom);
  });

  const filterCloseIcon = $derived(tableConfig?.icons?.filterClose ?? 'heroicons:x-mark');
  const filterIcon = $derived(tableConfig?.icons?.filter ?? 'heroicons:funnel');
  const filtersLabel = $derived(tableConfig?.labels?.filters ?? 'Filters');
  const resetAllLabel = $derived(tableConfig?.labels?.resetAll ?? 'Reset All');
  const cancelLabel = $derived(tableConfig?.labels?.cancelButton ?? 'Cancel');
  const applyFiltersLabel = $derived(tableConfig?.labels?.applyFilters ?? 'Apply Filters');
  const noFiltersLabel = $derived(tableConfig?.labels?.noFiltersAvailable ?? 'No filters available.');

  const hideFiltersLabel = $derived.by(() => {
    const label = tableConfig?.labels?.closeFiltersDrawer ?? tableConfig?.labels?.hideFilters;
    return typeof label === 'string' && label !== '' ? label : 'Close filters drawer';
  });

  $effect(() => {
    const activeFiltersKey = JSON.stringify(filtersApi.activeFilters);

    if (open) {
      lockPageScroll();
      if (!wasOpen) {
        wasOpen = true;
        isDirty = false;
        lastActiveFiltersKey = activeFiltersKey;
        previousActiveElement =
          typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
        if (table) {
          filtersApi.initDraft();
        }
        if (dialogRef) {
          dialogRef.focus();
        } else {
          void tick().then(() => dialogRef?.focus());
        }
      } else if (table && (activeFiltersKey !== lastActiveFiltersKey || !isDirty)) {
        lastActiveFiltersKey = activeFiltersKey;
        isDirty = false;
        filtersApi.initDraft();
      }
      return () => {
        unlockPageScroll();
      };
    } else {
      unlockPageScroll();
      lastActiveFiltersKey = activeFiltersKey;
      if (wasOpen) {
        wasOpen = false;
        isDirty = false;
        previousActiveElement?.focus();
        previousActiveElement = null;
      }
    }
  });

  const resolvedFilters = $derived(
    filters && filters.length > 0 ? filters : filtersApi.filterDefinitions,
  );
  const resolvedModelValue = $derived(
    value !== undefined ? value : filtersApi.draftFilters,
  );
  const currentActiveCount = $derived(
    typeof activeCount === 'number' ? activeCount : filtersApi.activeCount,
  );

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

  const onDialogKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      close();
    } else if (event.key === 'Tab' && dialogRef) {
      const focusables = dialogRef.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  const handleEditFilter = (index: number): void => {
    const activeItem = filtersApi.editFilter(index);
    if (activeItem) {
      const el = dialogRef?.querySelector<HTMLElement>(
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
    close();
  };

  const handleReset = (): void => {
    isDirty = false;
    if (table) {
      filtersApi.clearFilters();
    }
    onClear?.();
    close();
  };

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
  <div
    use:portal={teleport ? 'body' : false}
    class={['zonvoir-table-filter-drawer relative z-[999]', darkState.isDark ? darkState.darkClass : ''].filter(Boolean).join(' ')}
    data-dark-mode={darkState.isDark ? 'enabled' : 'disabled'}
    aria-labelledby="slide-over-title"
    role="region"
  >
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
      onclick={close}
    ></div>

    <div class="fixed inset-y-0 right-0 flex max-w-full pl-10">
      <div
        bind:this={dialogRef}
        class={[drawerClasses, darkState.isDark ? darkState.darkClass : ''].filter(Boolean).join(' ')}
        role="dialog"
        aria-modal="true"
        aria-label="Table filters"
        tabindex="-1"
        onkeydown={onDialogKeydown}
      >
        <div class={drawerHeaderClasses}>
          <div class="flex items-center gap-2.5">
            <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--zt-primary-50,#f8fafc)] text-[var(--zt-primary,#0f172a)] dark:bg-[var(--zt-primary-950,#020617)] dark:text-[var(--zt-primary-200,#e2e8f0)]">
              <CommonIcon icon={filterIcon} class="h-4 w-4" />
            </div>
            <div>
              <h2 class={darkState.isDark ? 'text-sm font-semibold text-white' : 'text-sm font-semibold text-slate-900'}>
                {filtersLabel}
              </h2>
              <p class={darkState.isDark ? 'text-xs text-slate-400' : 'text-xs text-slate-500'}>
                Filter records by criteria
              </p>
            </div>
            {#if currentActiveCount > 0}
              <span class="ml-1 inline-flex items-center rounded-full bg-[var(--zt-primary-50,#f8fafc)] px-2 py-0.5 text-xs font-semibold text-[var(--zt-primary-700,#334155)] dark:bg-[var(--zt-primary-950,#020617)] dark:text-[var(--zt-primary-200,#e2e8f0)]">
                {currentActiveCount} active
              </span>
            {/if}
          </div>
          <button
            type="button"
            aria-label={hideFiltersLabel}
            class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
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

        <div class={drawerBodyClasses}>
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
                    update: (rawVal: FilterValue | FilterDraftState | null) => {
                      if (rawVal === null || rawVal === undefined || rawVal === '') {
                        updateFilterValue(filter.key, null);
                      } else if (typeof rawVal === 'object' && !Array.isArray(rawVal) && 'value' in rawVal) {
                        updateFilterValue(filter.key, rawVal);
                      } else {
                        const defaultComp = filter.default?.comparator || filter.comparators[0]?.key || 'equals';
                        const currentComp = resolvedModelValue[filter.key]?.comparator || defaultComp;
                        updateFilterValue(filter.key, { comparator: currentComp, value: rawVal });
                      }
                    },
                    setDisplayValue: () => undefined,
                    table: (table ?? { resetAllFilters: handleReset }) as ExtensibleTable & { resetAllFilters: () => void },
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

        <div class={drawerFooterClasses}>
          <button
            type="button"
            class="text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
            onclick={handleReset}
          >
            {resetAllLabel}
          </button>
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
              onclick={close}
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              disabled={isApplyDisabled}
              class={[
                'rounded-lg px-3.5 py-1.5 text-xs font-semibold shadow-sm transition-colors',
                isApplyDisabled
                  ? 'bg-[var(--zt-primary-400,#94a3b8)] text-[var(--zt-primary-foreground,#ffffff)] cursor-not-allowed opacity-60'
                  : 'bg-[var(--zt-primary,#475569)] text-[var(--zt-primary-foreground,#ffffff)] hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--zt-primary,#475569)] focus:ring-offset-2 dark:bg-[var(--zt-primary,#334155)] dark:text-[var(--zt-primary-foreground,#ffffff)] dark:focus:ring-[var(--zt-primary,#334155)] dark:focus:ring-offset-slate-900',
              ].join(' ')}
              onclick={handleApply}
            >
              {applyFiltersLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
{/if}

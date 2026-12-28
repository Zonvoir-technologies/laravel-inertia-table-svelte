import type { Component } from 'svelte';
import { SvelteSet, SvelteURL } from 'svelte/reactivity';
import { router } from '@inertiajs/svelte';
import type {
  TableResource,
  TableDefinition,
  TableRow,
  TableFilter,
  TableState,
  TableFilterLayout,
  TableMeta,
} from '../types/table.js';

export type FilterScalarValue = string | number | boolean | null;
export type FilterValue = FilterScalarValue | FilterScalarValue[];

export interface FilterComparator {
  key: string;
  label: string;
  minValues?: number;
  maxValues?: number | null;
}

export interface FilterComponentProps {
  definition: FilterDefinition;
  value?: FilterDraftState;
  compact?: boolean;
  onChange?: (value: FilterDraftState | null) => void;
  onEnter?: () => void;
}

export interface FilterDefinition {
  key: string;
  label: string;
  type: string;
  nullable?: boolean;
  options?: { value: string | number; label: string }[];
  comparators: FilterComparator[];
  default?: { comparator: string; value?: FilterValue } | null;
  enableTime?: boolean;
  time24h?: boolean;
  presets?: { label: string; value: string | [string, string] }[];
  timezone?: string;
  browserTimezone?: boolean;
  minDate?: string;
  maxDate?: string;
  numberOfMonths?: number;
  showWeekNumbers?: boolean;
  weekStartsOn?: number;
  clearable?: boolean;
  withoutClause?: boolean;
  multiple?: boolean;
  searchable?: boolean;
  lazy?: boolean;
  optionsLoaded?: boolean;
  component?: string | Component<FilterComponentProps>;
  meta?: TableMeta;
}

let customClauseSymbols = $state<Record<string, string>>({});

export function setClauseSymbols(symbols: Record<string, string>): void {
  customClauseSymbols = { ...customClauseSymbols, ...symbols };
}

export function getClauseSymbol(key: string): string | undefined {
  return customClauseSymbols[key];
}

export function resetClauseSymbols(): void {
  customClauseSymbols = {};
}

export function useClauseSymbols(): Record<string, string> {
  return customClauseSymbols;
}

export interface ActiveFilterState {
  key: string;
  comparator: string;
  value: FilterValue;
}

export interface FilterDraftState {
  comparator: string;
  value: FilterValue;
  active?: boolean;
}

export interface TableMetaQueryString {
  filters?: string;
  page?: string;
  cursor?: string;
  search?: string;
  sort?: string;
  [key: string]: string | undefined;
}

export interface TableFilterMeta {
  queryString?: TableMetaQueryString;
}

export interface TableFilterState {
  page?: number;
  perPage?: number;
  cursor?: string | null;
  search?: string | null;
  sort?: string | null;
  direction?: 'asc' | 'desc' | string | null;
  columns?: Record<string, boolean> | string[];
  sticky?: string[];
  filters?: ActiveFilterState[];
}

export type TableFilterSource<T extends TableRow = TableRow> =
  | TableResource<T>
  | TableDefinition<T>
  | (Omit<TableResource<T>, 'state' | 'filters'> & {
      filters?: FilterDefinition[] | TableFilter[];
      state?: TableFilterState | TableState;
      filterLayout?: TableFilterLayout;
      hasFilters?: boolean;
    });

export type ExtensibleTable<T extends TableRow = TableRow> = TableFilterSource<T> & {
  resetAllFilters?: () => ActiveFilterState[];
};

export interface UseTableFiltersOptions {
  baseUrl?: () => string;
  navigate?: (url: string) => void;
  autoVisit?: boolean;
  onFilterChange?: (filters: ActiveFilterState[]) => void;
}

export function hasFilterContent(val: FilterValue | undefined): boolean {
  if (val === '' || val === null || val === undefined) {
    return false;
  }
  if (Array.isArray(val)) {
    return val.length > 0 && val.some((item) => item !== '' && item !== null && item !== undefined);
  }
  return true;
}

export function useTableFilters(
  tableProp: TableFilterSource | null | undefined | (() => TableFilterSource | null | undefined),
  options?: UseTableFiltersOptions | (() => UseTableFiltersOptions | undefined),
) {
  const getTable = () => (typeof tableProp === 'function' ? tableProp() : tableProp);
  const getOptions = () => (typeof options === 'function' ? options() : options);

  const filterDefinitions = $derived.by<FilterDefinition[]>(() => {
    const t = getTable();
    if (!t || !Array.isArray(t.filters)) {
      return [];
    }
    return t.filters as FilterDefinition[];
  });

  const activeFilters = $derived.by<ActiveFilterState[]>(() => {
    const filters = getTable()?.state?.filters;
    if (!filters || !Array.isArray(filters)) {
      return [];
    }
    return filters as ActiveFilterState[];
  });

  let draftFilters = $state<Record<string, FilterDraftState>>({});
  let extraConditions = $state<ActiveFilterState[]>([]);
  let activeKeys = new SvelteSet<string>();

  const setDraftFilters = (
    updater:
      | Record<string, FilterDraftState>
      | ((prev: Record<string, FilterDraftState>) => Record<string, FilterDraftState>),
  ): void => {
    draftFilters = typeof updater === 'function' ? updater(draftFilters) : updater;
  };

  const initDraft = (): void => {
    const draft: Record<string, FilterDraftState> = {};
    const seenKeys = new SvelteSet<string>();
    const extras: ActiveFilterState[] = [];
    const nextActiveKeys = new SvelteSet<string>();

    for (const def of filterDefinitions) {
      const defaultComp = def.default?.comparator || def.comparators?.[0]?.key || 'equals';
      draft[def.key] = {
        comparator: defaultComp,
        value: '',
      };
    }

    for (const active of activeFilters) {
      if (active && active.key) {
        if (!seenKeys.has(active.key)) {
          seenKeys.add(active.key);
          nextActiveKeys.add(active.key);
          draft[active.key] = {
            comparator: active.comparator,
            value: Array.isArray(active.value) ? [...active.value] : active.value,
          };
        } else {
          extras.push({
            key: active.key,
            comparator: active.comparator,
            value: Array.isArray(active.value) ? [...active.value] : active.value,
          });
        }
      }
    }

    activeKeys = nextActiveKeys;
    draftFilters = draft;
    extraConditions = extras;
  };

  const editFilter = (index: number): ActiveFilterState | undefined => {
    const selected = activeFilters[index];
    if (!selected) return undefined;
    const sameCondition = (filter: FilterDraftState | undefined) =>
      filter?.comparator === selected.comparator &&
      JSON.stringify(filter.value) === JSON.stringify(selected.value);
    const primary = draftFilters[selected.key];
    if (!sameCondition(primary)) {
      const nextExtras = [...extraConditions];
      const extraIndex = nextExtras.findIndex(
        (filter) => filter.key === selected.key && sameCondition(filter),
      );
      if (extraIndex >= 0 && primary) {
        nextExtras[extraIndex] = {
          key: selected.key,
          comparator: primary.comparator,
          value: primary.value,
        };
        extraConditions = nextExtras;
      }
      draftFilters = {
        ...draftFilters,
        [selected.key]: {
          comparator: selected.comparator,
          value: Array.isArray(selected.value) ? [...selected.value] : selected.value,
        },
      };
    }
    return selected;
  };

  const activeCount = $derived(activeFilters.length);

  const isFilterActive = (key: string): boolean => {
    const filter = draftFilters[key];
    if (filter) {
      if (filter.active !== undefined) {
        return Boolean(filter.active);
      }
      if (activeKeys.has(key)) {
        return true;
      }
      return hasFilterContent(filter.value);
    }
    return false;
  };

  const applyFilters = (
    overrideDraft?: Record<string, FilterDraftState> | ActiveFilterState[],
  ): ActiveFilterState[] => {
    const activeList: ActiveFilterState[] = [];
    const sourceDraft =
      overrideDraft && !Array.isArray(overrideDraft) ? overrideDraft : draftFilters;

    if (Array.isArray(overrideDraft)) {
      activeList.push(...overrideDraft);
    } else {
      for (const [key, filter] of Object.entries(sourceDraft)) {
        if (!filter) {
          continue;
        }

        let shouldInclude = false;
        if (filter.active !== undefined) {
          shouldInclude = Boolean(filter.active);
        } else {
          shouldInclude = hasFilterContent(filter.value) || activeKeys.has(key);
        }

        if (shouldInclude) {
          activeList.push({
            key,
            comparator: filter.comparator,
            value: filter.value,
          });
        }
      }

      for (const extra of extraConditions) {
        const primary = sourceDraft[extra.key];
        let isPrimaryActive = false;
        if (primary) {
          if (primary.active !== undefined) {
            isPrimaryActive = Boolean(primary.active);
          } else {
            isPrimaryActive = hasFilterContent(primary.value) || activeKeys.has(extra.key);
          }
        }

        if (isPrimaryActive) {
          activeList.push(extra);
        }
      }
    }

    const table = getTable();
    if (
      activeList.some((filter) => {
        const definition = filterDefinitions.find((item) => item.key === filter.key);
        return definition && !isValidFilter(definition, filter);
      })
    )
      return activeFilters;

    const metaQuery = (table?.meta as TableFilterMeta | undefined)?.queryString;
    const queryKey =
      typeof metaQuery === 'object' && metaQuery?.filters
        ? metaQuery.filters
        : table?.name
          ? `${table.name}[filters]`
          : 'filters';

    const opts = getOptions();
    const currentUrl = new SvelteURL(
      typeof window !== 'undefined'
        ? (opts?.baseUrl?.() ?? window.location.href)
        : 'http://localhost',
      typeof window !== 'undefined' ? window.location.origin : 'http://localhost',
    );

    Array.from(currentUrl.searchParams.keys())
      .filter((k) => k.startsWith(`${queryKey}[`))
      .forEach((k) => currentUrl.searchParams.delete(k));

    if (activeList.length > 0) {
      currentUrl.searchParams.set(queryKey, JSON.stringify(activeList));
    } else {
      currentUrl.searchParams.delete(queryKey);
    }

    const pageKey =
      typeof metaQuery === 'object' && metaQuery?.page
        ? metaQuery.page
        : table?.name
          ? `${table.name}[page]`
          : 'page';
    currentUrl.searchParams.delete(pageKey);
    const cursorKey =
      typeof metaQuery === 'object' && metaQuery?.cursor
        ? metaQuery.cursor
        : table?.name
          ? `${table.name}[cursor]`
          : 'cursor';
    currentUrl.searchParams.delete(cursorKey);

    const shouldAutoVisit = opts?.autoVisit !== undefined ? opts.autoVisit : true;

    if (shouldAutoVisit) {
      const target = `${currentUrl.pathname}${currentUrl.search}`;
      if (opts?.navigate) opts.navigate(target);
      else if (typeof router !== 'undefined' && typeof router.visit === 'function') {
        router.visit(target, {
          preserveState: true,
          preserveScroll: true,
          replace: false,
        });
      }
    }

    opts?.onFilterChange?.(activeList);

    return activeList;
  };

  const clearFilters = (): ActiveFilterState[] => {
    draftFilters = {};
    extraConditions = [];
    activeKeys.clear();
    return applyFilters({});
  };

  return {
    get filterDefinitions() {
      return filterDefinitions;
    },
    get activeFilters() {
      return activeFilters;
    },
    get draftFilters() {
      return draftFilters;
    },
    setDraftFilters,
    get extraConditions() {
      return extraConditions;
    },
    get activeCount() {
      return activeCount;
    },
    isFilterActive,
    initDraft,
    editFilter,
    applyFilters,
    clearFilters,
    resetAllFilters: clearFilters,
  };
}

const isNumericValue = (item: FilterScalarValue): boolean =>
  typeof item !== 'boolean' &&
  /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(String(item).trim()) &&
  Number.isFinite(Number(item));

const isIsoDate = (item: FilterScalarValue): boolean => {
  if (typeof item !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item) || item.startsWith('0000'))
    return false;
  const date = new Date(`${item}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === item;
};

const isIsoDateTime = (item: FilterScalarValue): boolean => {
  if (typeof item !== 'string' || item.startsWith('0000')) return false;
  const match =
    /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?$/.exec(
      item,
    );
  if (!match) return false;
  const [, datePart, hourStr, minStr, secStr = '00'] = match;
  if (!isIsoDate(datePart)) return false;
  const hour = Number(hourStr);
  const minute = Number(minStr);
  const second = Number(secStr);
  return hour <= 23 && minute <= 59 && second <= 59;
};

const isKnownOption = (item: FilterScalarValue, definition: FilterDefinition): boolean =>
  (typeof item === 'string' || typeof item === 'number') &&
  Boolean(definition.options?.some((option) => String(option.value) === String(item)));

const filterValidators: Record<
  string,
  (item: FilterScalarValue, definition: FilterDefinition) => boolean
> = {
  numeric: isNumericValue,
  date: isIsoDate,
  datetime: isIsoDateTime,
  boolean: (item) => typeof item === 'boolean',
  set: isKnownOption,
};

/** Check draft completeness; the server remains authoritative. */
export function isValidFilter(definition: FilterDefinition, filter: FilterDraftState): boolean {
  const comparator = definition.comparators.find((c) => c.key === filter.comparator);
  if (!comparator) return false;
  if (
    comparator.key === 'is_set' ||
    comparator.key === 'is_not_set' ||
    comparator.maxValues === 0
  ) {
    return true;
  }
  const max = comparator.maxValues === undefined ? 1 : comparator.maxValues;
  const min = comparator.minValues ?? 1;
  const value = filter.value;
  if (value === null)
    return !!definition.nullable && ['equals', 'not_equals'].includes(comparator.key);
  const values = max === 1 ? [value] : value;
  if (!Array.isArray(values) || values.length < min || (max !== null && values.length > max))
    return false;
  const validator = filterValidators[definition.type];
  if (
    !values.every((item) => {
      if (Array.isArray(item) || item === null || item === undefined) return false;
      return validator ? validator(item, definition) : max === 1 || item !== '';
    })
  )
    return false;
  if (max === 2 && values.length === 2) {
    return definition.type === 'numeric'
      ? Number(values[0]) <= Number(values[1])
      : String(values[0]) <= String(values[1]);
  }
  return true;
}

export function hasInvalidDraft(
  definitions: FilterDefinition[],
  draft: Record<string, FilterDraftState>,
  active: ActiveFilterState[] = [],
): boolean {
  return definitions.some((definition) => {
    const filter = draft[definition.key];
    return (
      filter &&
      filter.active !== false &&
      (filter.active ||
        filter.value === null ||
        Array.isArray(filter.value) ||
        hasFilterContent(filter.value) ||
        active.some((item) => item.key === definition.key)) &&
      !isValidFilter(definition, filter)
    );
  });
}

export function formatFilterValue(
  definition: FilterDefinition,
  value: FilterValue,
  labels = { filterNull: 'Null', filterYes: 'Yes', filterNo: 'No' },
): string {
  const display = (item: FilterScalarValue): string => {
    if (item === null) return labels.filterNull;
    if (definition.type === 'boolean') return item === true ? labels.filterYes : labels.filterNo;
    if (definition.type === 'set')
      return (
        definition.options?.find((option) => String(option.value) === String(item))?.label ??
        String(item)
      );
    return String(item);
  };
  return Array.isArray(value)
    ? value.map(display).join(definition.type === 'set' ? ', ' : ' \u2013 ')
    : display(value);
}

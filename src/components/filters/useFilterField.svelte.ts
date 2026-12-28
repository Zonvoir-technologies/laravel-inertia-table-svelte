import { twMerge } from 'tailwind-merge';
import { useTableDarkMode } from '../../config/tableConfig.svelte.js';
import type { SelectValue } from '../Common/CommonSelect.svelte';
import type {
  FilterDefinition,
  FilterDraftState,
  FilterScalarValue,
  FilterValue,
} from '../../hooks/useTableFilters.svelte.js';

export function humanizeLabel(label: string): string {
  return String(label || '')
    .split('.')
    .map((segment) => segment.replace(/[_-]/g, ' ').trim())
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(' · ');
}

export function useFilterField(options: () => {
  definition: FilterDefinition;
  value?: FilterDraftState;
  compact?: boolean;
  onChange?: (value: FilterDraftState | null) => void;
  onEnter?: () => void;
}) {
  const darkState = useTableDarkMode();

  const comparator = $derived.by(() => {
    const { definition, value: modelValue } = options();
    return (
      modelValue?.comparator ??
      definition.default?.comparator ??
      definition.comparators[0]?.key ??
      ''
    );
  });

  const metadata = $derived.by(() => {
    const { definition } = options();
    return definition.comparators.find((c) => c.key === comparator);
  });

  const multiple = $derived(Boolean(options().definition.multiple) || metadata?.maxValues === null);
  const count = $derived(metadata?.maxValues ?? 1);
  const nullable = $derived(Boolean(options().definition.nullable && ['equals', 'not_equals'].includes(comparator)));
  const isNull = $derived(options().value?.value === null);

  const inputClass = $derived(
    twMerge(
      'w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 shadow-xs transition-colors focus:border-[var(--zt-primary,#64748b)] focus:outline-none focus:ring-2 focus:ring-[var(--zt-primary,#64748b)]/20',
      darkState.isDark
        ? 'dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-[var(--zt-primary,#94a3b8)] dark:focus:ring-2 dark:focus:ring-[var(--zt-primary,#94a3b8)]/20'
        : '',
    ),
  );

  const itemClass = $derived(
    options().compact
      ? 'zonvoir-filter-item p-3 flex flex-col gap-2.5'
      : darkState.isDark
        ? 'zonvoir-filter-item py-3.5 border-b border-slate-800/80 last:border-b-0 transition-colors'
        : 'zonvoir-filter-item py-3.5 border-b border-slate-100 last:border-b-0 transition-colors',
  );

  const activeDotClass = $derived(
    darkState.isDark
      ? 'h-1.5 w-1.5 rounded-full bg-[var(--zt-primary,#f8fafc)] ring-2 ring-[var(--zt-primary,#f8fafc)]/20'
      : 'h-1.5 w-1.5 rounded-full bg-[var(--zt-primary,#0f172a)] ring-2 ring-[var(--zt-primary,#0f172a)]/20',
  );

  const labelClass = $derived(
    darkState.isDark
      ? 'text-xs font-semibold text-slate-200 tracking-tight'
      : 'text-xs font-semibold text-slate-700 tracking-tight',
  );

  const clearButtonClass = $derived(
    darkState.isDark
      ? 'text-[11px] font-medium text-slate-500 hover:text-[var(--zt-primary,#f8fafc)] transition-colors'
      : 'text-[11px] font-medium text-slate-400 hover:text-[var(--zt-primary,#0f172a)] transition-colors',
  );

  const nullableLabelClass = $derived(
    darkState.isDark
      ? 'flex items-center gap-2 text-xs text-slate-300'
      : 'flex items-center gap-2 text-xs text-slate-600',
  );

  const canClear = $derived.by(() => {
    const modelValue = options().value;
    return Boolean(modelValue && (modelValue.active || modelValue.value !== ''));
  });

  const isFieldActive = $derived.by(() => {
    const modelValue = options().value;
    return Boolean(
      modelValue &&
        (modelValue.active ||
          (modelValue.value !== '' && modelValue.value !== null)),
    );
  });

  const displayLabel = $derived(humanizeLabel(options().definition.label));

  const valueAt = (index: number): FilterScalarValue => {
    const val = options().value?.value;
    return Array.isArray(val) ? (val[index] ?? '') : (val ?? '');
  };

  const update = (nextValue: FilterValue): void => {
    options().onChange?.({
      comparator,
      value: nextValue,
      ...(nextValue === null ? { active: true } : {}),
    });
  };

  const changeComparator = (eventOrKey: Event | SelectValue): void => {
    const key =
      typeof eventOrKey === 'string'
        ? eventOrKey
        : typeof eventOrKey === 'number' || typeof eventOrKey === 'boolean'
          ? String(eventOrKey)
          : Array.isArray(eventOrKey)
            ? String(eventOrKey[0])
            : (eventOrKey.target as HTMLSelectElement).value;
    const { definition, value: modelValue, onChange } = options();
    const next = definition.comparators.find((c) => c.key === key);
    const previous = metadata;
    const sameShape =
      (previous?.maxValues ?? 1) === (next?.maxValues ?? 1) &&
      (previous?.maxValues === null) === (next?.maxValues === null);
    let nextValue: FilterValue = sameShape
      ? (modelValue?.value ?? '')
      : next?.maxValues === null
        ? []
        : (next?.maxValues ?? 1) > 1
          ? Array(next?.maxValues).fill('')
          : '';
    if (
      modelValue?.value === null &&
      nullable &&
      ['equals', 'not_equals'].includes(key)
    ) {
      nextValue = null;
    }
    onChange?.({
      comparator: key,
      value: nextValue,
      ...(nextValue === null ? { active: true } : {}),
    });
  };

  const updateInput = (event: Event, index: number): void => {
    const val = (event.currentTarget as HTMLInputElement).value;
    if (count > 1) {
      const values = Array.from({ length: count }, (_, i) => valueAt(i));
      values[index] = val;
      update(values);
    } else {
      update(val);
    }
  };

  return {
    get isDark() {
      return darkState.isDark;
    },
    get comparator() {
      return comparator;
    },
    get metadata() {
      return metadata;
    },
    get multiple() {
      return multiple;
    },
    get count() {
      return count;
    },
    get nullable() {
      return nullable;
    },
    get isNull() {
      return isNull;
    },
    get inputClass() {
      return inputClass;
    },
    get itemClass() {
      return itemClass;
    },
    get activeDotClass() {
      return activeDotClass;
    },
    get labelClass() {
      return labelClass;
    },
    get clearButtonClass() {
      return clearButtonClass;
    },
    get nullableLabelClass() {
      return nullableLabelClass;
    },
    get canClear() {
      return canClear;
    },
    get isFieldActive() {
      return isFieldActive;
    },
    get displayLabel() {
      return displayLabel;
    },
    valueAt,
    update,
    changeComparator,
    updateInput,
  };
}

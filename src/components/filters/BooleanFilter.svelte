<script module lang="ts">
  import type { FilterDefinition, FilterDraftState } from '../../hooks/useTableFilters.svelte.js';

  export type BooleanFilterProps = {
    definition: FilterDefinition;
    value?: FilterDraftState;
    compact?: boolean;
    onChange?: (value: FilterDraftState | null) => void;
    onEnter?: () => void;
  };
</script>

<script lang="ts">
  import CommonSelect, { type SelectOption, type SelectValue } from '../Common/CommonSelect.svelte';
  import { useTableConfiguration } from '../../config/tableConfig.svelte.js';
  import { useFilterField } from './useFilterField.svelte.js';
  import type { FilterValue } from '../../hooks/useTableFilters.svelte.js';

  let {
    definition,
    value: modelValue,
    compact = false,
    onChange,
    onEnter,
  }: BooleanFilterProps = $props();

  const tableConfig = $derived(useTableConfiguration());

  const field = useFilterField(() => ({
    definition,
    value: modelValue,
    compact,
    onChange,
    onEnter,
  }));

  const hasEquals = $derived(definition.comparators.some((item) => item.key === 'equals'));
  const hasNotEquals = $derived(definition.comparators.some((item) => item.key === 'not_equals'));

  const valueOptions = $derived.by<SelectOption[]>(() => {
    const opts: SelectOption[] = [];
    if (hasEquals || hasNotEquals) {
      opts.push(
        { value: 'true', label: 'Yes' },
        { value: 'false', label: 'No' },
      );
    }
    if (definition.nullable && hasEquals) {
      opts.push({ value: 'null', label: 'Is null' });
    }
    if (definition.nullable && hasNotEquals) {
      opts.push({ value: 'not_null', label: 'Is not null' });
    }
    return opts;
  });

  const selectedChoice = $derived.by(() => {
    const rawValue = modelValue?.value;
    const rawComparator = modelValue?.comparator;
    return rawValue === null
      ? rawComparator === 'not_equals'
        ? 'not_null'
        : 'null'
      : typeof rawValue !== 'boolean'
        ? ''
        : rawValue
          ? 'true'
          : 'false';
  });

  const emitChoice = (comp: string, val: FilterValue): void => {
    onChange?.({
      comparator: comp,
      value: val,
      ...(val === null ? { active: true } : {}),
    });
  };

  const changeValue = (selected: SelectValue): void => {
    const choice = String(Array.isArray(selected) ? selected[0] : selected);

    if (choice === 'null' && hasEquals) {
      emitChoice('equals', null);
    } else if (choice === 'not_null' && hasNotEquals) {
      emitChoice('not_equals', null);
    } else if (choice === 'true') {
      if (hasEquals) {
        emitChoice('equals', true);
      } else {
        emitChoice('not_equals', false);
      }
    } else if (choice === 'false') {
      if (hasEquals) {
        emitChoice('equals', false);
      } else {
        emitChoice('not_equals', true);
      }
    }
  };
</script>

<div class={field.itemClass} data-filter-key={definition.key}>
  {#if !compact}
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-1.5">
        {#if field.isFieldActive}
          <span class={field.activeDotClass} aria-hidden="true"></span>
        {/if}
        <!-- svelte-ignore a11y_label_has_associated_control -->
        <label class={field.labelClass}>{field.displayLabel}</label>
      </div>
      {#if field.canClear}
        <button
          type="button"
          class={field.clearButtonClass}
          onclick={() => onChange?.(null)}
        >
          {tableConfig.labels.clear}
        </button>
      {/if}
    </div>
  {/if}

  <div class="flex flex-col gap-2">
    <CommonSelect
      followTableTheme
      value={selectedChoice}
      options={valueOptions}
      ariaLabel="Filter value"
      placeholder="Select a value"
      {compact}
      onChange={changeValue}
    />
  </div>
</div>

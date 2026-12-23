<script module lang="ts">
  import type { FilterDefinition, FilterDraftState } from '../../hooks/useTableFilters.svelte';

  export type SetFilterProps = {
    definition: FilterDefinition;
    value?: FilterDraftState;
    compact?: boolean;
    onChange?: (value: FilterDraftState | null) => void;
    onEnter?: () => void;
  };
</script>

<script lang="ts">
  import CommonSelect, { type SelectValue } from '../Common/CommonSelect.svelte';
  import { useFilterField } from './useFilterField.svelte';
  import type { FilterValue } from '../../hooks/useTableFilters.svelte';

  let {
    definition,
    value: modelValue,
    compact = false,
    onChange,
    onEnter,
  }: SetFilterProps = $props();

  const field = useFilterField(() => ({
    definition,
    value: modelValue,
    compact,
    onChange,
    onEnter,
  }));

  const filterSelectValue = $derived.by<SelectValue>(() => {
    const rawVal = modelValue?.value;
    return field.multiple
      ? Array.isArray(rawVal)
        ? (rawVal as (string | number | boolean)[])
        : rawVal !== undefined && rawVal !== null && rawVal !== ''
          ? [rawVal as string | number | boolean]
          : []
      : Array.isArray(rawVal)
        ? (rawVal[0] ?? '')
        : (rawVal ?? '');
  });

  const onSetFilterChange = (val: SelectValue): void => {
    if (!field.multiple && val === '') {
      onChange?.({ comparator: field.comparator, value: '', active: true });
    } else {
      field.update(val as FilterValue);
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
          Clear
        </button>
      {/if}
    </div>
  {/if}

  <div class="flex flex-col gap-2">
    {#if !definition.withoutClause}
      <CommonSelect
        followTableTheme
        value={field.comparator}
        options={definition.comparators}
        ariaLabel="Filter comparator"
        {compact}
        onChange={field.changeComparator}
      />
    {/if}

    {#if field.nullable}
      <label class={field.nullableLabelClass}>
        <input
          type="checkbox"
          checked={field.isNull}
          aria-label={`${definition.label} is null`}
          onchange={(e) => field.update((e.currentTarget as HTMLInputElement).checked ? null : '')}
        />
        Null value
      </label>
    {/if}

    {#if !field.isNull}
      <CommonSelect
        followTableTheme
        value={filterSelectValue}
        options={definition.options ?? []}
        multiple={field.multiple}
        searchable={definition.searchable}
        useIndexValue={true}
        ariaLabel={field.multiple ? 'Filter values' : 'Filter value'}
        placeholder={field.multiple ? 'Select values...' : 'Select a value'}
        {compact}
        onChange={onSetFilterChange}
      />
    {/if}
  </div>
</div>

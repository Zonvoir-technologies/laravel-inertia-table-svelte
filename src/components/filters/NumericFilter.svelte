<script module lang="ts">
  import type { FilterDefinition, FilterDraftState } from '../../hooks/useTableFilters.svelte';

  export type NumericFilterProps = {
    definition: FilterDefinition;
    value?: FilterDraftState;
    compact?: boolean;
    onChange?: (value: FilterDraftState | null) => void;
    onEnter?: () => void;
  };
</script>

<script lang="ts">
  import CommonSelect from '../Common/CommonSelect.svelte';
  import { useFilterField } from './useFilterField.svelte';

  let {
    definition,
    value,
    compact = false,
    onChange,
    onEnter,
  }: NumericFilterProps = $props();

  const field = useFilterField(() => ({
    definition,
    value,
    compact,
    onChange,
    onEnter,
  }));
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
    <CommonSelect
      followTableTheme
      value={field.comparator}
      options={definition.comparators}
      ariaLabel="Filter comparator"
      {compact}
      onChange={field.changeComparator}
    />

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
      <div class="flex flex-col gap-2">
        {#each Array.from({ length: field.count }, (_, idx) => idx) as index (index)}
          <input
            value={String(field.valueAt(index) ?? '')}
            type="number"
            step="any"
            aria-label={field.count > 1 ? `Filter value ${index + 1}` : 'Filter value'}
            placeholder={`Filter ${definition.label.toLowerCase()}...`}
            class={field.inputClass}
            oninput={(e) => field.updateInput(e, index)}
            onkeydown={(e) => {
              if (e.key === 'Enter') {
                e.stopPropagation();
                onEnter?.();
              }
            }}
          />
        {/each}
      </div>
    {/if}
  </div>
</div>

<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type {
    FilterComparator,
    FilterDefinition,
    FilterDraftState,
    FilterScalarValue,
    FilterValue,
  } from '../../hooks/useTableFilters.svelte.js';

  export type FilterWrapperRenderProps = {
    isNull: boolean;
    comparator: string;
    metadata: FilterComparator | undefined;
    multiple: boolean;
    count: number;
    valueAt: (index: number) => FilterScalarValue;
    update: (value: FilterValue) => void;
    updateInput: (event: Event, index: number) => void;
    inputClass: string;
    definition: FilterDefinition;
    value?: FilterDraftState;
    compact: boolean;
  };

  export type FilterWrapperProps = {
    definition: FilterDefinition;
    value?: FilterDraftState;
    compact?: boolean;
    hideComparator?: boolean;
    onChange?: (value: FilterDraftState | null) => void;
    onEnter?: () => void;
    children?: Snippet<[FilterWrapperRenderProps]>;
  };
</script>

<script lang="ts">
  import CommonSelect from '../Common/CommonSelect.svelte';
  import { useTableConfiguration } from '../../config/tableConfig.svelte.js';
  import { useFilterField } from './useFilterField.svelte.js';

  let {
    definition,
    value,
    compact = false,
    hideComparator = false,
    onChange,
    onEnter,
    children,
  }: FilterWrapperProps = $props();

  const tableConfig = $derived(useTableConfiguration());

  const field = useFilterField(() => ({
    definition,
    value,
    compact,
    onChange,
    onEnter,
  }));

  const renderProps = $derived<FilterWrapperRenderProps>({
    isNull: field.isNull,
    comparator: field.comparator,
    metadata: field.metadata,
    multiple: field.multiple,
    count: field.count,
    valueAt: field.valueAt,
    update: field.update,
    updateInput: field.updateInput,
    inputClass: field.inputClass,
    definition,
    value,
    compact,
  });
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
    {#if !hideComparator}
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
        {tableConfig.labels.nullValue}
      </label>
    {/if}

    {#if !field.isNull}
      {@render children?.(renderProps)}
    {/if}
  </div>
</div>

<script module lang="ts">
  import type { FilterDefinition, FilterDraftState } from '../../hooks/useTableFilters.svelte.js';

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
  import FilterWrapper from './FilterWrapper.svelte';
  import type { FilterValue } from '../../hooks/useTableFilters.svelte.js';

  let {
    definition,
    value: modelValue,
    compact = false,
    onChange,
    onEnter,
  }: SetFilterProps = $props();

  const resolveSelectValue = (multiple: boolean): SelectValue => {
    const rawVal = modelValue?.value;
    return multiple
      ? Array.isArray(rawVal)
        ? (rawVal as (string | number | boolean)[])
        : rawVal !== undefined && rawVal !== null && rawVal !== ''
          ? [rawVal as string | number | boolean]
          : []
      : Array.isArray(rawVal)
        ? (rawVal[0] ?? '')
        : (rawVal ?? '');
  };

  const handleSelectChange = (
    val: SelectValue,
    multiple: boolean,
    comparator: string,
    update: (next: FilterValue) => void,
  ): void => {
    if (!multiple && val === '') {
      onChange?.({ comparator, value: '', active: true });
    } else {
      update(val as FilterValue);
    }
  };
</script>

<FilterWrapper
  {definition}
  value={modelValue}
  {compact}
  hideComparator={Boolean(definition.withoutClause)}
  {onChange}
  {onEnter}
>
  {#snippet children({ multiple, comparator, update })}
    <CommonSelect
      followTableTheme
      value={resolveSelectValue(multiple)}
      options={definition.options ?? []}
      {multiple}
      searchable={definition.searchable}
      useIndexValue={true}
      ariaLabel={multiple ? 'Filter values' : 'Filter value'}
      placeholder={multiple ? 'Select values...' : 'Select a value'}
      {compact}
      onChange={(val) => handleSelectChange(val, multiple, comparator, update)}
    />
  {/snippet}
</FilterWrapper>

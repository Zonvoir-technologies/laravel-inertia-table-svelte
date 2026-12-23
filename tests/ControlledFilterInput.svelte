<script lang="ts">
  import FilterInput from '../src/components/filters/FilterInput.svelte';
  import type { FilterDefinition, FilterDraftState } from '../src/hooks/useTableFilters.svelte';

  let {
    definition,
    initialValue = { comparator: 'equals', value: '' },
  }: {
    definition: FilterDefinition;
    initialValue?: FilterDraftState;
  } = $props();

  let val = $state<FilterDraftState | undefined>();
  const resolvedVal = $derived(val === undefined ? initialValue : val);
</script>

<div>
  <FilterInput
    {definition}
    value={resolvedVal}
    onChange={(next) => {
      val = next ?? undefined;
    }}
  />
  <pre data-testid="draft-json">{JSON.stringify(resolvedVal ?? null)}</pre>
</div>

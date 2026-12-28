<script module lang="ts">
  import type { FilterDefinition, FilterDraftState } from '../../hooks/useTableFilters.svelte.js';

  export type FilterInputProps = {
    definition: FilterDefinition;
    value?: FilterDraftState;
    compact?: boolean;
    onChange?: (value: FilterDraftState | null) => void;
    onEnter?: () => void;
  };
</script>

<script lang="ts">
  import FilterEditor from './FilterEditor.svelte';

  let {
    definition,
    value,
    compact = false,
    onChange,
    onEnter,
  }: FilterInputProps = $props();
</script>

<FilterEditor
  {definition}
  {value}
  {compact}
  {onChange}
  {onEnter}
/>

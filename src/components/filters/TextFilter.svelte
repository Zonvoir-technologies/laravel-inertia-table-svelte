<script module lang="ts">
  import type { FilterDefinition, FilterDraftState } from '../../hooks/useTableFilters.svelte.js';

  export type TextFilterProps = {
    definition: FilterDefinition;
    value?: FilterDraftState;
    compact?: boolean;
    onChange?: (value: FilterDraftState | null) => void;
    onEnter?: () => void;
  };
</script>

<script lang="ts">
  import FilterWrapper from './FilterWrapper.svelte';

  let {
    definition,
    value,
    compact = false,
    onChange,
    onEnter,
  }: TextFilterProps = $props();
</script>

<FilterWrapper {definition} {value} {compact} {onChange} {onEnter}>
  {#snippet children({ count, valueAt, updateInput, inputClass })}
    <div class="flex flex-col gap-2">
      {#each Array.from({ length: count }, (_, idx) => idx) as index (index)}
        <input
          value={String(valueAt(index) ?? '')}
          type="text"
          aria-label={count > 1 ? `Filter value ${index + 1}` : 'Filter value'}
          placeholder={`Filter ${definition.label.toLowerCase()}...`}
          class={inputClass}
          oninput={(e) => updateInput(e, index)}
          onkeydown={(e) => {
            if (e.key === 'Enter') {
              e.stopPropagation();
              onEnter?.();
            }
          }}
        />
      {/each}
    </div>
  {/snippet}
</FilterWrapper>

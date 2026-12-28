<script module lang="ts">
  import type { Component } from 'svelte';
  import type { FilterComponentProps, FilterDefinition, FilterDraftState } from '../../hooks/useTableFilters.svelte.js';

  export type FilterEditorProps = {
    definition: FilterDefinition;
    value?: FilterDraftState;
    compact?: boolean;
    components?: Record<string, Component<FilterComponentProps>>;
    onChange?: (value: FilterDraftState | null) => void;
    onEnter?: () => void;
  };
</script>

<script lang="ts">
  import { useCustomFilterComponents } from '../../hooks/useTableContext.svelte.js';
  import TextFilter from './TextFilter.svelte';
  import BooleanFilter from './BooleanFilter.svelte';
  import DateFilter from './DateFilter.svelte';
  import NumericFilter from './NumericFilter.svelte';
  import SetFilter from './SetFilter.svelte';

  let {
    definition,
    value,
    compact = false,
    components: customComponentsProp,
    onChange,
    onEnter,
  }: FilterEditorProps = $props();

  const contextComponents = useCustomFilterComponents();

  type FilterComponent = Component<FilterComponentProps>;

  const builtInComponents: Record<string, FilterComponent> = {
    text: TextFilter as FilterComponent,
    boolean: BooleanFilter as FilterComponent,
    date: DateFilter as FilterComponent,
    datetime: DateFilter as FilterComponent,
    numeric: NumericFilter as FilterComponent,
    set: SetFilter as FilterComponent,
  };

  const EditorComponent = $derived.by<FilterComponent>(() => {
    if (definition.component) {
      if (typeof definition.component === 'string') {
        const resolved =
          customComponentsProp?.[definition.component] ??
          contextComponents?.[definition.component];
        if (resolved) {
          return resolved;
        }
      } else {
        return definition.component;
      }
    }
    return builtInComponents[definition.type] ?? (TextFilter as FilterComponent);
  });
</script>

<EditorComponent
  {definition}
  {value}
  {compact}
  {onChange}
  {onEnter}
/>

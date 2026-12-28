<script module lang="ts">
  import type { FilterDefinition, FilterDraftState } from '../../hooks/useTableFilters.svelte.js';

  export type DateFilterProps = {
    definition: FilterDefinition;
    value?: FilterDraftState;
    compact?: boolean;
    onChange?: (value: FilterDraftState | null) => void;
    onEnter?: () => void;
  };
</script>

<script lang="ts">
  import { useTableConfiguration } from '../../config/tableConfig.svelte.js';
  const tableConfig = $derived(useTableConfiguration());
  import CommonDatepicker, { type PresetItem } from '../Common/CommonDatepicker.svelte';
  import CommonDateRangePicker from '../Common/CommonDateRangePicker.svelte';
  import FilterWrapper from './FilterWrapper.svelte';

  let { definition, value, compact = false, onChange, onEnter }: DateFilterProps = $props();

  const isTimeEnabled = $derived(definition.type === 'datetime' || Boolean(definition.enableTime));

  const updateDatepickerValue = (
    val: string,
    index: number,
    count: number,
    valueAt: (i: number) => unknown,
    update: (next: string | string[]) => void,
  ): void => {
    if (count > 1) {
      const values = Array.from({ length: count }, (_, i) => String(valueAt(i) ?? ''));
      values[index] = val;
      update(values);
    } else {
      update(val);
    }
  };

  const handlePresetSelect = (preset: PresetItem): void => {
    if (Array.isArray(preset.value) && preset.value.length === 2) {
      const betweenComp = definition.comparators.find((c) => c.key === 'between');
      if (betweenComp) {
        onChange?.({
          comparator: 'between',
          value: [preset.value[0], preset.value[1]],
        });
      }
    }
  };
</script>

<FilterWrapper {definition} {value} {compact} {onChange} {onEnter}>
  {#snippet children({ count, valueAt, update })}
    <div class="flex flex-col gap-2">
      {#if count === 2}
        <CommonDateRangePicker
          value={[String(valueAt(0) ?? ''), String(valueAt(1) ?? '')]}
          enableTime={isTimeEnabled}
          time24h={definition.time24h}
          presets={definition.presets}
          minDate={definition.minDate}
          maxDate={definition.maxDate}
          numberOfMonths={definition.numberOfMonths ?? 2}
          showWeekNumbers={definition.showWeekNumbers}
          weekStartsOn={definition.weekStartsOn}
          clearable={definition.clearable ?? true}
          {compact}
          ariaLabelStart="Filter value 1"
          ariaLabelEnd="Filter value 2"
          placeholder={tableConfig.labels.selectDateRange}
          onChange={(val) => {
            if (Array.isArray(val)) update([val[0], val[1]]);
          }}
          onPresetSelect={handlePresetSelect}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.stopPropagation();
              onEnter?.();
            }
          }}
        />
      {:else}
        {#each Array.from({ length: count }, (_, idx) => idx) as index (index)}
          <CommonDatepicker
            value={String(valueAt(index) ?? '')}
            enableTime={isTimeEnabled}
            time24h={definition.time24h}
            presets={definition.presets}
            minDate={definition.minDate}
            maxDate={definition.maxDate}
            numberOfMonths={definition.numberOfMonths}
            showWeekNumbers={definition.showWeekNumbers}
            weekStartsOn={definition.weekStartsOn}
            clearable={definition.clearable ?? true}
            {compact}
            ariaLabel={count > 1 ? `Filter value ${index + 1}` : 'Filter value'}
            placeholder={count > 1
              ? index === 0
                ? 'From date...'
                : 'To date...'
              : `Filter ${definition.label.toLowerCase()}...`}
            onChange={(val) => updateDatepickerValue(val, index, count, valueAt, update)}
            onPresetSelect={handlePresetSelect}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.stopPropagation();
                onEnter?.();
              }
            }}
          />
        {/each}
      {/if}
    </div>
  {/snippet}
</FilterWrapper>

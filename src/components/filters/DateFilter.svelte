<script module lang="ts">
  import type { FilterDefinition, FilterDraftState } from '../../hooks/useTableFilters.svelte';

  export type DateFilterProps = {
    definition: FilterDefinition;
    value?: FilterDraftState;
    compact?: boolean;
    onChange?: (value: FilterDraftState | null) => void;
    onEnter?: () => void;
  };
</script>

<script lang="ts">
  import CommonSelect from '../Common/CommonSelect.svelte';
  import CommonDatepicker, { type PresetItem } from '../Common/CommonDatepicker.svelte';
  import CommonDateRangePicker from '../Common/CommonDateRangePicker.svelte';
  import { useFilterField } from './useFilterField.svelte';

  let {
    definition,
    value,
    compact = false,
    onChange,
    onEnter,
  }: DateFilterProps = $props();

  const field = useFilterField(() => ({
    definition,
    value,
    compact,
    onChange,
    onEnter,
  }));

  const isTimeEnabled = $derived(definition.type === 'datetime' || Boolean(definition.enableTime));

  const updateDatepickerValue = (val: string, index: number): void => {
    if (field.count > 1) {
      const values = Array.from({ length: field.count }, (_, i) => String(field.valueAt(i) ?? ''));
      values[index] = val;
      field.update(values);
    } else {
      field.update(val);
    }
  };

  const updateDateRangeValue = (val: [string, string]): void => {
    if (Array.isArray(val)) {
      field.update([val[0], val[1]]);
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
        {#if field.count === 2}
          <CommonDateRangePicker
            value={[String(field.valueAt(0) ?? ''), String(field.valueAt(1) ?? '')]}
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
            placeholder="Select date range..."
            onChange={updateDateRangeValue}
            onPresetSelect={handlePresetSelect}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.stopPropagation();
                onEnter?.();
              }
            }}
          />
        {:else}
          {#each Array.from({ length: field.count }, (_, idx) => idx) as index (index)}
            <CommonDatepicker
              value={String(field.valueAt(index) ?? '')}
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
              ariaLabel={field.count > 1 ? `Filter value ${index + 1}` : 'Filter value'}
              placeholder={
                field.count > 1
                  ? index === 0
                    ? 'From date...'
                    : 'To date...'
                  : `Filter ${definition.label.toLowerCase()}...`
              }
              onChange={(val) => updateDatepickerValue(val, index)}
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
    {/if}
  </div>
</div>

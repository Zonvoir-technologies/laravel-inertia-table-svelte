<script module lang="ts">
  export interface SelectOption {
    value: string | number | boolean;
    label: string;
    group?: string;
    disabled?: boolean;
  }

  export interface SelectKeyOption {
    key: string;
    label: string;
    group?: string;
    disabled?: boolean;
    minValues?: number | null;
    maxValues?: number | null;
  }

  export type SelectItem = SelectOption | SelectKeyOption | string | number;

  export type SelectValue = string | number | boolean | (string | number | boolean)[];

  export type CommonSelectProps = {
    value?: SelectValue | null;
    options?: SelectItem[];
    placeholder?: string;
    ariaLabel?: string;
    disabled?: boolean;
    compact?: boolean;
    multiple?: boolean;
    searchable?: boolean;
    searchPlaceholder?: string;
    useIndexValue?: boolean;
    followTableTheme?: boolean;
    name?: string;
    id?: string;
    onChange?: (value: SelectValue) => void;
  };

  export type CommonSelectRef = {
    open: () => void;
    close: () => void;
    focus: () => void;
  };
</script>

<script lang="ts">
  import { useTableConfiguration } from '../../config/tableConfig.svelte.js';
  const tableConfig = $derived(useTableConfiguration());
  import { tick } from 'svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import { twMerge } from 'tailwind-merge';
  import { useTableDarkMode } from '../../config/tableConfig.svelte.js';
  import { createId } from '../../helpers/createId.js';

  interface NormalizedOption {
    value: string | number | boolean;
    label: string;
    group?: string;
    disabled?: boolean;
  }

  let {
    value = $bindable<SelectValue | null>(''),
    options = [],
    placeholder = 'Select...',
    ariaLabel = 'Select',
    disabled = false,
    compact = false,
    multiple = false,
    searchable = false,
    searchPlaceholder = 'Search options...',
    useIndexValue = false,
    followTableTheme = false,
    name,
    id,
    onChange,
  }: CommonSelectProps = $props();

  const darkState = useTableDarkMode();
  const themedClass = (baseClass: string, darkClasses: string): string =>
    twMerge(baseClass, !followTableTheme || darkState.isDark ? darkClasses : '');

  let isOpen = $state(false);
  let highlightedIndex = $state(-1);
  let searchQuery = $state('');
  let placement = $state<'bottom' | 'top'>('bottom');

  let containerRef = $state<HTMLDivElement | null>(null);
  let triggerRef = $state<HTMLDivElement | null>(null);
  let dropdownRef = $state<HTMLDivElement | null>(null);
  let listboxRef = $state<HTMLDivElement | null>(null);
  let searchInputRef = $state<HTMLInputElement | null>(null);

  const modifiedOverflowMap = new SvelteMap<HTMLElement, string>();

  const ensureParentOverflow = (): void => {
    if (!containerRef) return;
    let el: HTMLElement | null = containerRef.parentElement;
    while (el && el !== document.body) {
      if (el.classList.contains('zt-dropdown') || el.classList.contains('zonvoir-filter-popover')) {
        if (!modifiedOverflowMap.has(el)) {
          modifiedOverflowMap.set(el, el.style.overflow);
        }
        el.style.overflow = 'visible';
      }
      el = el.parentElement;
    }
  };

  const restoreParentOverflow = (): void => {
    modifiedOverflowMap.forEach((originalOverflow, el) => {
      el.style.overflow = originalOverflow;
    });
    modifiedOverflowMap.clear();
  };

  const updatePlacement = (): void => {
    if (!triggerRef || typeof window === 'undefined') return;
    const rect = triggerRef.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const dropdownHeight = dropdownRef?.offsetHeight || 180;
    placement = spaceBelow < dropdownHeight && spaceAbove > spaceBelow ? 'top' : 'bottom';
  };

  const normalizedOptions = $derived.by<NormalizedOption[]>(() => {
    if (!Array.isArray(options)) return [];
    return options.map((item: SelectItem) => {
      if (typeof item === 'object' && item !== null) {
        const val = 'value' in item ? item.value : 'key' in item ? item.key : '';
        const label = item.label !== undefined ? String(item.label) : String(val);
        return {
          value: val,
          label,
          group: item.group,
          disabled: Boolean(item.disabled),
        };
      }
      return {
        value: item,
        label: String(item),
      };
    });
  });

  const filteredOptions = $derived.by(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    if (!searchable || query === '') return normalizedOptions;

    return normalizedOptions.filter((option) => option.label.toLocaleLowerCase().includes(query));
  });

  const generatedId = createId('zt-select');
  const resolvedId = $derived(id ?? generatedId);

  const groupedOptions = $derived.by(() => {
    const groups: { name?: string; options: Array<{ opt: NormalizedOption; index: number }> }[] =
      [];
    // Use a plain Map inside $derived to avoid state_unsafe_mutation in Svelte 5.0.
    // eslint-disable-next-line svelte/prefer-svelte-reactivity
    const groupMap = new Map<string, Array<{ opt: NormalizedOption; index: number }>>();
    const noGroup: Array<{ opt: NormalizedOption; index: number }> = [];

    filteredOptions.forEach((opt, index) => {
      const entry = { opt, index };
      if (opt.group) {
        let bucket = groupMap.get(opt.group);
        if (!bucket) {
          bucket = [];
          groupMap.set(opt.group, bucket);
        }
        bucket.push(entry);
      } else {
        noGroup.push(entry);
      }
    });

    if (noGroup.length > 0) {
      groups.push({ options: noGroup });
    }

    for (const [groupName, opts] of groupMap.entries()) {
      groups.push({ name: groupName, options: opts });
    }

    return groups;
  });

  const flatOptions = $derived(filteredOptions);

  const selectedValues = $derived.by<string[]>(() => {
    if (Array.isArray(value)) {
      return value.map(String);
    }
    return value !== null && value !== undefined && value !== '' ? [String(value)] : [];
  });

  const isSelected = (opt: NormalizedOption): boolean => selectedValues.includes(String(opt.value));

  const selectedOption = $derived(normalizedOptions.find((opt) => isSelected(opt)));

  const displayLabel = $derived.by(() => {
    if (multiple) {
      const selected = normalizedOptions.filter((opt) => isSelected(opt));
      if (selected.length === 0) {
        return placeholder || 'Select...';
      }
      if (selected.length <= 2) {
        return selected.map((o) => o.label).join(', ');
      }
      return `${selected.length} selected`;
    }

    return selectedOption ? selectedOption.label : placeholder || 'Select...';
  });

  const scrollToHighlighted = (idx: number): void => {
    if (!listboxRef) return;
    const activeEl = listboxRef.querySelector<HTMLElement>(`[data-option-index="${idx}"]`);
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  };

  export const close = (): void => {
    isOpen = false;
    highlightedIndex = -1;
    searchQuery = '';
    restoreParentOverflow();
  };

  export const open = (): void => {
    if (disabled) return;
    isOpen = true;
    const currentIndex = flatOptions.findIndex((opt) => isSelected(opt));
    highlightedIndex = currentIndex >= 0 ? currentIndex : 0;
    ensureParentOverflow();
    void tick().then(() => {
      updatePlacement();
      if (searchable) {
        searchInputRef?.focus();
      } else if (highlightedIndex >= 0) {
        scrollToHighlighted(highlightedIndex);
      }
    });
  };

  export const focus = (): void => {
    triggerRef?.focus();
  };

  const toggleOpen = (): void => {
    if (disabled) return;
    if (isOpen) {
      close();
    } else {
      open();
    }
  };

  $effect(() => {
    if (!isOpen) return;

    const handlePositionUpdate = () => updatePlacement();
    window.addEventListener('resize', handlePositionUpdate);
    window.addEventListener('scroll', handlePositionUpdate, true);

    return () => {
      window.removeEventListener('resize', handlePositionUpdate);
      window.removeEventListener('scroll', handlePositionUpdate, true);
    };
  });

  $effect(() => {
    if (typeof document === 'undefined') return;
    const handleDocumentClick = (event: MouseEvent | PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (containerRef?.contains(target) || dropdownRef?.contains(target)) {
        return;
      }
      close();
    };

    document.addEventListener('pointerdown', handleDocumentClick, true);
    return () => {
      document.removeEventListener('pointerdown', handleDocumentClick, true);
      restoreParentOverflow();
    };
  });

  const selectOption = (opt: NormalizedOption): void => {
    if (opt.disabled) return;

    if (multiple) {
      const current = Array.isArray(value) ? [...value] : [];
      const index = current.findIndex((v) => String(v) === String(opt.value));

      if (index >= 0) {
        current.splice(index, 1);
      } else {
        current.push(opt.value);
      }

      value = current;
      onChange?.(current);
    } else {
      close();
      value = opt.value;
      onChange?.(opt.value);
      triggerRef?.focus();
    }
  };

  const onTriggerKeydown = (event: KeyboardEvent): void => {
    if (disabled) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        open();
      } else {
        const step = event.key === 'ArrowDown' ? 1 : -1;
        let nextIdx = highlightedIndex + step;
        if (nextIdx < 0) nextIdx = flatOptions.length - 1;
        if (nextIdx >= flatOptions.length) nextIdx = 0;
        highlightedIndex = nextIdx;
        scrollToHighlighted(nextIdx);
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!isOpen) {
        open();
      } else if (highlightedIndex >= 0 && highlightedIndex < flatOptions.length) {
        const opt = flatOptions[highlightedIndex];
        if (opt && !opt.disabled) {
          selectOption(opt);
        }
      }
    } else if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      close();
    } else if (event.key === 'Tab' && isOpen) {
      close();
    }
  };

  const onSearchKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (flatOptions.length === 0) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      let nextIdx = highlightedIndex + step;
      if (nextIdx < 0) nextIdx = flatOptions.length - 1;
      if (nextIdx >= flatOptions.length) nextIdx = 0;
      highlightedIndex = nextIdx;
      scrollToHighlighted(nextIdx);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const option = flatOptions[highlightedIndex];
      if (option && !option.disabled) selectOption(option);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close();
      triggerRef?.focus();
    } else if (event.key === 'Tab') {
      close();
    }
  };

  const onNativeSelectChange = (event: Event): void => {
    const target = event.currentTarget as HTMLSelectElement;
    if (multiple) {
      const selected = Array.from(target.selectedOptions).map((o) => {
        if (useIndexValue) {
          const idx = Number(o.value);
          if (!isNaN(idx) && normalizedOptions[idx]) {
            return normalizedOptions[idx].value;
          }
        }
        const match = normalizedOptions.find((opt) => String(opt.value) === o.value);
        return match ? match.value : o.value;
      });
      value = selected;
      onChange?.(selected);
    } else {
      const val = target.value;
      if (useIndexValue) {
        const idx = Number(val);
        if (!isNaN(idx) && normalizedOptions[idx]) {
          value = normalizedOptions[idx].value;
          onChange?.(normalizedOptions[idx].value);
          return;
        }
      }
      const match = normalizedOptions.find((opt) => String(opt.value) === val);
      const resolvedVal = match ? match.value : val;
      value = resolvedVal;
      onChange?.(resolvedVal);
    }
  };

  const nativeSelectValue = $derived(
    multiple
      ? selectedValues.map((sv) => {
          if (useIndexValue) {
            const idx = normalizedOptions.findIndex((o) => String(o.value) === sv);
            return idx >= 0 ? String(idx) : '';
          }
          return sv;
        })
      : useIndexValue
        ? selectedValues[0] !== undefined
          ? String(normalizedOptions.findIndex((o) => isSelected(o)))
          : ''
        : value !== null && value !== undefined
          ? String(value)
          : '',
  );

  const hasSelection = $derived(
    Array.isArray(value) ? value.length > 0 : value !== '' && value !== null && value !== undefined,
  );
</script>

<div
  bind:this={containerRef}
  class={['zonvoir-common-select relative w-full', isOpen ? 'z-50' : ''].filter(Boolean).join(' ')}
>
  <div
    {id}
    bind:this={triggerRef}
    role="combobox"
    tabindex={0}
    aria-expanded={isOpen}
    aria-haspopup="listbox"
    aria-disabled={disabled}
    aria-label={ariaLabel}
    aria-controls={isOpen ? `${resolvedId}-listbox` : undefined}
    class={[
      'w-full min-w-0 flex items-center justify-between rounded-lg border text-xs shadow-xs transition-colors cursor-pointer select-none text-left focus:outline-none',
      compact ? 'px-2.5 py-1.5' : 'px-3 py-2',
      isOpen
        ? themedClass(
            'border-[var(--zt-primary,#64748b)] ring-2 ring-[var(--zt-primary,#64748b)]/20',
            'dark:border-[var(--zt-primary,#94a3b8)] dark:ring-[var(--zt-primary,#94a3b8)]/20',
          )
        : themedClass(
            'border-slate-200 bg-white hover:border-slate-300 focus:border-[var(--zt-primary,#64748b)] focus:ring-2 focus:ring-[var(--zt-primary,#64748b)]/20',
            'dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600 dark:focus:border-[var(--zt-primary,#94a3b8)] dark:focus:ring-2 dark:focus:ring-[var(--zt-primary,#94a3b8)]/20',
          ),
      disabled ? 'cursor-not-allowed opacity-50 pointer-events-none' : '',
    ]
      .filter(Boolean)
      .join(' ')}
    onclick={toggleOpen}
    onkeydown={onTriggerKeydown}
  >
    <span
      class={[
        'truncate font-medium',
        hasSelection
          ? themedClass('text-slate-900', 'dark:text-slate-100')
          : themedClass('text-slate-400', 'dark:text-slate-500'),
      ].join(' ')}
    >
      {displayLabel}
    </span>
    <span
      class={[
        'ml-2 shrink-0 text-slate-400 transition-transform duration-200',
        isOpen ? 'rotate-180' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
        <path
          fill-rule="evenodd"
          d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
          clip-rule="evenodd"
        />
      </svg>
    </span>
  </div>

  {#if isOpen}
    <div
      bind:this={dropdownRef}
      class={[
        themedClass(
          'absolute left-0 z-50 w-full min-w-[160px] rounded-xl border border-slate-200 bg-white shadow-xl ring-1 ring-slate-900/5 focus:outline-none',
          'dark:border-slate-700 dark:bg-slate-900 dark:ring-white/10',
        ),
        placement === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
      ].join(' ')}
    >
      {#if searchable}
        <div class={themedClass('border-b border-slate-100 p-1.5', 'dark:border-slate-800')}>
          <input
            bind:this={searchInputRef}
            value={searchQuery}
            type="search"
            placeholder={searchPlaceholder}
            aria-label={`Search ${ariaLabel.toLowerCase()}`}
            class={themedClass(
              'w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none placeholder:text-slate-400 focus:border-[var(--zt-primary,#64748b)] focus:ring-2 focus:ring-[var(--zt-primary,#64748b)]/20',
              'dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500',
            )}
            oninput={(e) => {
              const val = (e.currentTarget as HTMLInputElement).value;
              searchQuery = val;
              const nextFiltered =
                val.trim() === ''
                  ? normalizedOptions
                  : normalizedOptions.filter((option) =>
                      option.label.toLocaleLowerCase().includes(val.trim().toLocaleLowerCase()),
                    );
              highlightedIndex = nextFiltered.length > 0 ? 0 : -1;
            }}
            onkeydown={onSearchKeydown}
          />
        </div>
      {/if}

      <div
        bind:this={listboxRef}
        id={`${resolvedId}-listbox`}
        role="listbox"
        aria-label={ariaLabel}
        class="max-h-60 overflow-auto p-1 [scrollbar-width:thin]"
      >
        {#each groupedOptions as group, gIdx (group.name ?? `group-${gIdx}`)}
          <div>
            {#if group.name}
              <div
                class={themedClass(
                  'px-2.5 py-1.5 text-[11px] font-semibold text-slate-400',
                  'dark:text-slate-500',
                )}
              >
                {group.name}
              </div>
            {/if}
            {#each group.options as { opt, index: optIdx } (String(opt.value))}
              {@const selected = isSelected(opt)}
              <!-- svelte-ignore a11y_click_events_have_key_events -->
              <div
                data-option-index={optIdx}
                role="option"
                tabindex="-1"
                aria-selected={selected}
                class={[
                  'relative flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors select-none',
                  selected
                    ? themedClass(
                        'bg-slate-50 text-slate-900 font-semibold',
                        'dark:bg-slate-800/80 dark:text-white',
                      )
                    : themedClass(
                        'text-slate-700 hover:bg-slate-100',
                        'dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white',
                      ),
                  optIdx === highlightedIndex
                    ? themedClass('bg-slate-100', 'dark:bg-slate-800')
                    : '',
                  opt.disabled ? 'cursor-not-allowed opacity-40' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onclick={() => selectOption(opt)}
                onmouseenter={() => {
                  highlightedIndex = optIdx;
                }}
              >
                <span class="truncate">{opt.label}</span>
                {#if selected}
                  <span
                    class={themedClass(
                      'ml-2 flex shrink-0 items-center text-slate-900',
                      'dark:text-white',
                    )}
                  >
                    <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                      <path
                        fill-rule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clip-rule="evenodd"
                      />
                    </svg>
                  </span>
                {/if}
              </div>
            {/each}
          </div>
        {/each}

        {#if flatOptions.length === 0}
          <div
            role="status"
            class={themedClass(
              'px-2.5 py-3 text-center text-xs text-slate-400',
              'dark:text-slate-500',
            )}
          >
            {tableConfig.labels.emptyOptionsLabel}
          </div>
        {/if}
      </div>
    </div>
  {/if}

  <select
    aria-label={ariaLabel}
    aria-hidden="true"
    tabindex="-1"
    {name}
    {disabled}
    {multiple}
    value={nativeSelectValue}
    class="sr-only"
    onchange={onNativeSelectChange}
  >
    {#each normalizedOptions as opt, idx (String(opt.value))}
      <option value={useIndexValue ? String(idx) : String(opt.value)} disabled={opt.disabled}>
        {opt.label}
      </option>
    {/each}
  </select>
</div>

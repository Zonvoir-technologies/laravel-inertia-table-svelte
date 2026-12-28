<script module lang="ts">
  import type { Snippet } from 'svelte';

  export interface PresetItem {
    label: string;
    value: string | [string, string];
  }

  export type PresetInput = PresetItem[] | Record<string, string | [string, string]>;

  export type CommonDatepickerProps = {
    value?: string | null;
    enableTime?: boolean;
    time24h?: boolean;
    presets?: PresetInput;
    minDate?: string;
    maxDate?: string;
    numberOfMonths?: number;
    showWeekNumbers?: boolean;
    weekStartsOn?: number;
    clearable?: boolean;
    placeholder?: string;
    ariaLabel?: string;
    disabled?: boolean;
    compact?: boolean;
    name?: string;
    id?: string;
    teleport?: boolean;
    scrollLockSelector?: string;
    renderTrigger?: Snippet<
      [
        {
          open: () => void;
          close: () => void;
          toggle: () => void;
          isOpen: boolean;
          displayLabel: string;
        },
      ]
    >;
    onChange?: (value: string) => void;
    onPresetSelect?: (preset: PresetItem) => void;
    onKeyDown?: (event: KeyboardEvent) => void;
  };

  export type CommonDatepickerRef = {
    open: () => void;
    close: () => void;
    focus: () => void;
  };
</script>

<script lang="ts">
  import { portal } from '../../actions/portal.js';
  import { useFloatingPopover } from '../../hooks/useFloatingPopover.svelte.js';
  import { useTableConfiguration, useTableDarkMode } from '../../config/tableConfig.svelte.js';

  interface DayCell {
    date: Date;
    dateString: string;
    dayNumber: number;
    isCurrentMonth: boolean;
    isSelected: boolean;
    isToday: boolean;
    isDisabled: boolean;
  }

  interface MonthCalendar {
    year: number;
    month: number;
    monthName: string;
    weeks: {
      weekNumber: number;
      days: DayCell[];
    }[];
  }

  const monthNames = $derived.by(() => {
    const formatter = new Intl.DateTimeFormat(tableConfig.labels.locale, { month: 'short' });
    return Array.from({ length: 12 }, (_, index) => formatter.format(new Date(2020, index, 1)));
  });

  const shortWeekdayLetters = $derived.by(() => {
    const formatter = new Intl.DateTimeFormat(tableConfig.labels.locale, { weekday: 'narrow' });
    return Array.from({ length: 7 }, (_, i) => formatter.format(new Date(2020, 0, 5 + i)));
  });

  const getIsoWeekNumber = (date: Date): number => {
    // Use a plain Date inside $derived to avoid state_unsafe_mutation in Svelte 5.0.
    // eslint-disable-next-line svelte/prefer-svelte-reactivity
    const target = new Date(date.valueOf());
    const dayNr = (date.getDay() + 6) % 7;
    target.setDate(target.getDate() - dayNr + 3);
    const firstThursday = target.valueOf();
    target.setMonth(0, 1);
    if (target.getDay() !== 4) {
      target.setMonth(0, 1 + ((4 - target.getDay() + 7) % 7));
    }
    return 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
  };

  const formatDateStr = (year: number, month: number, day: number): string => {
    const y = String(year).padStart(4, '0');
    const m = String(month + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  let {
    value = $bindable<string | null>(''),
    enableTime = false,
    time24h = false,
    presets = [],
    minDate,
    maxDate,
    numberOfMonths = 1,
    showWeekNumbers = false,
    weekStartsOn = 0,
    clearable = true,
    placeholder,
    ariaLabel = 'Date picker',
    disabled = false,
    compact = false,
    name,
    id,
    teleport = true,
    scrollLockSelector,
    renderTrigger,
    onChange,
    onPresetSelect,
    onKeyDown,
  }: CommonDatepickerProps = $props();

  let isOpen = $state(false);
  let containerRef = $state<HTMLDivElement | null>(null);
  let triggerRef = $state<HTMLDivElement | null>(null);
  let popoverRef = $state<HTMLDivElement | null>(null);

  const tableConfig = $derived(useTableConfiguration());
  const darkState = useTableDarkMode(() => tableConfig);

  export const close = (): void => {
    isOpen = false;
  };

  export const open = (): void => {
    if (disabled) return;
    isOpen = true;
  };

  export const focus = (): void => {
    triggerRef?.focus();
  };

  const popover = useFloatingPopover({
    triggerRef: () => triggerRef,
    popoverRef: () => popoverRef,
    containerRef: () => containerRef,
    isOpen: () => isOpen,
    defaultWidth: 280,
    defaultHeight: 330,
    scrollLockSelector: () => scrollLockSelector,
    onClose: close,
  });

  const isEffectiveDark = $derived(darkState.isDark);
  const effectiveDarkClass = $derived(darkState.darkClass || 'dark');
  const themeClasses = (classes: string): string =>
    isEffectiveDark
      ? classes
      : classes
          .replace(/(?:^|\s)dark:[^\s]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

  const now = new Date();
  let viewYear = $state(now.getFullYear());
  let viewMonth = $state(now.getMonth());
  let selectedHour = $state(now.getHours());
  let selectedMinute = $state(now.getMinutes());
  let isAm = $state(now.getHours() < 12);

  const parsedDate = $derived.by(() => {
    if (!value) return null;
    const str = String(value).trim();
    const match = str.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::\d{2})?)?/);
    if (!match) return null;
    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1;
    const day = parseInt(match[3], 10);
    const hour = match[4] !== undefined ? parseInt(match[4], 10) : 0;
    const minute = match[5] !== undefined ? parseInt(match[5], 10) : 0;
    return {
      year,
      month,
      day,
      hour,
      minute,
      hasTime: match[4] !== undefined,
    };
  });

  $effect(() => {
    if (parsedDate) {
      viewYear = parsedDate.year;
      viewMonth = parsedDate.month;
      selectedHour = parsedDate.hour;
      selectedMinute = parsedDate.minute;
      isAm = parsedDate.hour < 12;
    }
  });

  const orderedWeekdayLetters = $derived.by(() => {
    const start = ((weekStartsOn % 7) + 7) % 7;
    const letters: string[] = [];
    for (let i = 0; i < 7; i++) {
      letters.push(shortWeekdayLetters[(start + i) % 7]);
    }
    return letters;
  });

  const yearOptions = $derived.by(() => {
    let startYear = 1900;
    let endYear = 2100;
    if (minDate) {
      const minY = parseInt(minDate.substring(0, 4), 10);
      if (!isNaN(minY)) startYear = Math.min(startYear, minY);
    }
    if (maxDate) {
      const maxY = parseInt(maxDate.substring(0, 4), 10);
      if (!isNaN(maxY)) endYear = Math.max(endYear, maxY);
    }
    const years: number[] = [];
    for (let y = startYear; y <= endYear; y++) {
      years.push(y);
    }
    return years;
  });

  const displayLabel = $derived.by(() => {
    if (!parsedDate) {
      return placeholder || (enableTime ? 'Select date and time...' : 'Select date...');
    }
    const { year, month, day, hour, minute } = parsedDate;
    const monthName = monthNames[month];
    const datePart = `${monthName} ${day}, ${year}`;
    if (!enableTime) {
      return datePart;
    }
    if (time24h) {
      const hh = String(hour).padStart(2, '0');
      const mm = String(minute).padStart(2, '0');
      return `${datePart} ${hh}:${mm}`;
    }
    const h12 = hour % 12 || 12;
    const mm = String(minute).padStart(2, '0');
    const period = hour < 12 ? 'AM' : 'PM';
    return `${datePart} ${h12}:${mm} ${period}`;
  });

  const nativeInputValue = $derived.by(() => {
    if (!value) return '';
    if (!enableTime) {
      return value.substring(0, 10);
    }
    if (parsedDate) {
      const { year, month, day, hour, minute } = parsedDate;
      const y = String(year).padStart(4, '0');
      const m = String(month + 1).padStart(2, '0');
      const d = String(day).padStart(2, '0');
      const hh = String(hour).padStart(2, '0');
      const mm = String(minute).padStart(2, '0');
      return `${y}-${m}-${d}T${hh}:${mm}`;
    }
    return value;
  });

  const normalizedPresets = $derived.by<PresetItem[]>(() => {
    if (!presets) return [];
    if (Array.isArray(presets)) {
      return presets;
    }
    return Object.entries(presets).map(([label, presetValue]) => ({
      label,
      value: presetValue,
    }));
  });

  const isDateDisabled = (dateStr: string): boolean => {
    if (minDate && dateStr < minDate.substring(0, 10)) return true;
    if (maxDate && dateStr > maxDate.substring(0, 10)) return true;
    return false;
  };

  const buildMonthCalendar = (year: number, month: number): MonthCalendar => {
    const startDayOffset = ((weekStartsOn % 7) + 7) % 7;
    const firstOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const firstDayOfWeek = firstOfMonth.getDay();
    const leadingDays = (firstDayOfWeek - startDayOffset + 7) % 7;

    const cells: DayCell[] = [];
    const selectedDateStr = parsedDate
      ? formatDateStr(parsedDate.year, parsedDate.month, parsedDate.day)
      : null;
    const todayStr = formatDateStr(now.getFullYear(), now.getMonth(), now.getDate());

    for (let i = leadingDays - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      const prevMonth = month === 0 ? 11 : month - 1;
      const prevYear = month === 0 ? year - 1 : year;
      const dateStr = formatDateStr(prevYear, prevMonth, day);
      const date = new Date(prevYear, prevMonth, day);
      cells.push({
        date,
        dateString: dateStr,
        dayNumber: day,
        isCurrentMonth: false,
        isSelected: selectedDateStr === dateStr,
        isToday: todayStr === dateStr,
        isDisabled: isDateDisabled(dateStr),
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = formatDateStr(year, month, day);
      const date = new Date(year, month, day);
      cells.push({
        date,
        dateString: dateStr,
        dayNumber: day,
        isCurrentMonth: true,
        isSelected: selectedDateStr === dateStr,
        isToday: todayStr === dateStr,
        isDisabled: isDateDisabled(dateStr),
      });
    }

    const totalSlots = cells.length > 35 ? 42 : 35;
    const remaining = totalSlots - cells.length;
    for (let day = 1; day <= remaining; day++) {
      const nextMonth = month === 11 ? 0 : month + 1;
      const nextYear = month === 11 ? year + 1 : year;
      const dateStr = formatDateStr(nextYear, nextMonth, day);
      const date = new Date(nextYear, nextMonth, day);
      cells.push({
        date,
        dateString: dateStr,
        dayNumber: day,
        isCurrentMonth: false,
        isSelected: selectedDateStr === dateStr,
        isToday: todayStr === dateStr,
        isDisabled: isDateDisabled(dateStr),
      });
    }

    const weeks: MonthCalendar['weeks'] = [];
    for (let i = 0; i < cells.length; i += 7) {
      const weekDays = cells.slice(i, i + 7);
      weeks.push({
        weekNumber: getIsoWeekNumber(weekDays[0].date),
        days: weekDays,
      });
    }

    return {
      year,
      month,
      monthName: monthNames[month],
      weeks,
    };
  };

  const displayedMonths = $derived.by<MonthCalendar[]>(() => {
    const months: MonthCalendar[] = [];
    const maxAllowed = popover.windowWidth < 580 ? 1 : numberOfMonths;
    const count = Math.max(1, maxAllowed);
    for (let i = 0; i < count; i++) {
      let m = viewMonth + i;
      let y = viewYear;
      while (m > 11) {
        m -= 12;
        y += 1;
      }
      months.push(buildMonthCalendar(y, m));
    }
    return months;
  });

  const prevMonth = (): void => {
    if (viewMonth === 0) {
      viewMonth = 11;
      viewYear -= 1;
    } else {
      viewMonth -= 1;
    }
  };

  const nextMonth = (): void => {
    if (viewMonth === 11) {
      viewMonth = 0;
      viewYear += 1;
    } else {
      viewMonth += 1;
    }
  };

  const emitValue = (nextVal: string): void => {
    value = nextVal;
    onChange?.(nextVal);
  };

  const selectDay = (cell: DayCell): void => {
    if (cell.isDisabled) return;
    const dStr = cell.dateString;
    let finalVal = dStr;

    if (enableTime) {
      const h = String(selectedHour).padStart(2, '0');
      const m = String(selectedMinute).padStart(2, '0');
      finalVal = `${dStr} ${h}:${m}:00`;
    }

    emitValue(finalVal);

    if (!enableTime) {
      close();
    }
  };

  const updateTimeInModel = (hour: number, minute: number): void => {
    const curDate = parsedDate
      ? formatDateStr(parsedDate.year, parsedDate.month, parsedDate.day)
      : formatDateStr(viewYear, viewMonth, now.getDate());

    const h = String(hour).padStart(2, '0');
    const m = String(minute).padStart(2, '0');
    emitValue(`${curDate} ${h}:${m}:00`);
  };

  const displayHour12 = $derived(selectedHour % 12 === 0 ? 12 : selectedHour % 12);

  const handleHour12Change = (val: string): void => {
    const num = Math.max(1, Math.min(12, parseInt(val, 10) || 12));
    const nextHour = isAm ? (num === 12 ? 0 : num) : num === 12 ? 12 : num + 12;
    selectedHour = nextHour;
    updateTimeInModel(nextHour, selectedMinute);
  };

  const handleHour24Change = (val: string): void => {
    const num = Math.max(0, Math.min(23, parseInt(val, 10) || 0));
    selectedHour = num;
    updateTimeInModel(num, selectedMinute);
  };

  const handleMinuteChange = (val: string): void => {
    const num = Math.max(0, Math.min(59, parseInt(val, 10) || 0));
    selectedMinute = num;
    updateTimeInModel(selectedHour, num);
  };

  const toggleAmPm = (): void => {
    const nextIsAm = !isAm;
    isAm = nextIsAm;
    const nextHour = nextIsAm
      ? selectedHour >= 12
        ? selectedHour - 12
        : selectedHour
      : selectedHour < 12
        ? selectedHour + 12
        : selectedHour;
    selectedHour = nextHour;
    updateTimeInModel(nextHour, selectedMinute);
  };

  const selectNow = (): void => {
    const current = new Date();
    const dStr = formatDateStr(current.getFullYear(), current.getMonth(), current.getDate());
    selectedHour = current.getHours();
    selectedMinute = current.getMinutes();
    isAm = current.getHours() < 12;

    let val = dStr;
    if (enableTime) {
      const h = String(current.getHours()).padStart(2, '0');
      const m = String(current.getMinutes()).padStart(2, '0');
      val = `${dStr} ${h}:${m}:00`;
    }
    emitValue(val);
    if (!enableTime) {
      close();
    }
  };

  const selectPreset = (preset: PresetItem): void => {
    onPresetSelect?.(preset);
    if (typeof preset.value === 'string') {
      emitValue(preset.value);
      close();
    } else if (Array.isArray(preset.value) && preset.value.length > 0) {
      emitValue(preset.value[0]);
      close();
    }
  };

  const clearValue = (e?: MouseEvent): void => {
    e?.stopPropagation();
    emitValue('');
  };

  const toggleOpen = (): void => {
    if (disabled) return;
    isOpen = !isOpen;
  };

  const onTriggerKeydown = (event: KeyboardEvent): void => {
    onKeyDown?.(event);
    if (disabled) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleOpen();
    }
  };

  const onNativeInputChange = (event: Event): void => {
    emitValue((event.currentTarget as HTMLInputElement).value);
  };

  const popoverStyleText = $derived.by(() => {
    const base = teleport ? popover.floatingStyleText : '';
    const scheme = `color-scheme: ${isEffectiveDark ? 'dark' : 'light'}`;
    return [base, scheme].filter(Boolean).join('; ');
  });
</script>

<div bind:this={containerRef} class="zonvoir-common-datepicker relative w-full select-none">
  {#if renderTrigger}
    <div bind:this={triggerRef} class="w-full min-w-0">
      {@render renderTrigger({ open, close, toggle: toggleOpen, isOpen, displayLabel })}
    </div>
  {:else}
    <div
      {id}
      bind:this={triggerRef}
      role="combobox"
      tabindex={0}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      aria-disabled={disabled}
      aria-label={ariaLabel}
      aria-controls={isOpen ? `${id ?? 'datepicker'}-popover` : undefined}
      class={[
        'w-full min-w-0 flex items-center justify-between rounded-lg border text-xs shadow-xs transition-colors cursor-pointer select-none text-left focus:outline-none',
        compact ? 'px-2.5 py-1.5' : 'px-3 py-2',
        isOpen
          ? themeClasses(
              'border-[var(--zt-primary,#64748b)] ring-2 ring-[var(--zt-primary,#64748b)]/20 dark:border-[var(--zt-primary,#94a3b8)] dark:ring-[var(--zt-primary,#94a3b8)]/20',
            )
          : themeClasses(
              'border-slate-200 bg-white hover:border-slate-300 focus:border-[var(--zt-primary,#64748b)] focus:ring-2 focus:ring-[var(--zt-primary,#64748b)]/20 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600 dark:focus:border-[var(--zt-primary,#94a3b8)] dark:focus:ring-2 dark:focus:ring-[var(--zt-primary,#94a3b8)]/20',
            ),
        disabled ? 'cursor-not-allowed opacity-50 pointer-events-none' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onclick={toggleOpen}
      onkeydown={onTriggerKeydown}
    >
      <div class="flex items-center gap-2 truncate">
        <svg
          class={themeClasses('h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500')}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fill-rule="evenodd"
            d="M5.75 2a.75.75 0 01.75.75V4h7V2.75a.75.75 0 011.5 0V4h.25A2.75 2.75 0 0118 6.75v8.5A2.75 2.75 0 0115.25 18H4.75A2.75 2.75 0 012 15.25v-8.5A2.75 2.75 0 014.75 4H5V2.75A.75.75 0 015.75 2zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75z"
            clip-rule="evenodd"
          />
        </svg>

        <span
          class={[
            'truncate font-medium',
            value
              ? themeClasses('text-slate-900 dark:text-slate-100')
              : themeClasses('text-slate-400 dark:text-slate-500'),
          ].join(' ')}
        >
          {displayLabel}
        </span>
      </div>

      <div class="flex items-center gap-1 shrink-0 ml-2">
        {#if clearable && value && !disabled}
          <button
            type="button"
            class={themeClasses(
              'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 p-0.5 rounded transition-colors',
            )}
            aria-label={tableConfig.labels.clearDate}
            onclick={clearValue}
          >
            <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
              <path
                d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z"
              />
            </svg>
          </button>
        {/if}

        <span
          class={[
            'pointer-events-none text-slate-400 transition-transform duration-200',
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
    </div>
  {/if}

  {#if isOpen}
    <div
      bind:this={popoverRef}
      use:portal={teleport ? 'body' : false}
      id={`${id ?? 'datepicker'}-popover`}
      data-floating-popover="true"
      data-dark-mode={isEffectiveDark ? 'enabled' : 'disabled'}
      style={popoverStyleText}
      class={[
        'zonvoir-datepicker-popover rounded-xl border p-3 shadow-2xl focus:outline-none select-none',
        isEffectiveDark
          ? [
              'border-slate-800 bg-slate-900 text-slate-100 ring-1 ring-white/10 dark',
              effectiveDarkClass,
            ].join(' ')
          : 'border-slate-200 bg-white text-slate-800 ring-1 ring-slate-900/10',
        teleport ? 'fixed' : 'absolute left-0 top-full z-50 mt-1 max-w-[calc(100vw-2rem)]',
      ].join(' ')}
    >
      <div class="flex flex-col md:flex-row gap-3">
        {#if normalizedPresets.length > 0}
          <div
            class={themeClasses(
              'flex flex-row md:flex-col gap-1 pb-2 md:pb-0 md:pr-3 border-b md:border-b-0 md:border-r border-slate-100 dark:border-slate-800 shrink-0 overflow-x-auto',
            )}
          >
            <div
              class={themeClasses(
                'hidden md:block px-2 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider',
              )}
            >
              Presets
            </div>
            {#each normalizedPresets as preset (preset.label)}
              <button
                type="button"
                class={themeClasses(
                  'rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors whitespace-nowrap',
                )}
                onclick={() => selectPreset(preset)}
              >
                {preset.label}
              </button>
            {/each}
          </div>
        {/if}

        <div class="flex flex-col sm:flex-row gap-3.5">
          {#each displayedMonths as cal, mIdx (`${cal.year}-${cal.month}`)}
            <div class="w-60 flex flex-col">
              <div class="flex items-center justify-center gap-1.5 mb-2.5">
                <button
                  type="button"
                  class={[
                    themeClasses(
                      'h-7 w-7 flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors shrink-0',
                    ),
                    mIdx > 0 ? 'invisible pointer-events-none' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-label={tableConfig.labels.previousMonth}
                  onclick={prevMonth}
                >
                  <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fill-rule="evenodd"
                      d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
                      clip-rule="evenodd"
                    />
                  </svg>
                </button>

                <div class="flex items-center gap-1.5">
                  <div class="relative inline-flex items-center">
                    <select
                      value={cal.month}
                      aria-label={tableConfig.labels.selectMonth}
                      class={themeClasses(
                        'h-7 appearance-none rounded-md border border-slate-200 bg-white pl-2.5 pr-6 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-1 focus:ring-[var(--zt-primary,#64748b)] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700/60 dark:focus:ring-[var(--zt-primary,#94a3b8)] cursor-pointer',
                      )}
                      onchange={(e) => {
                        viewMonth = parseInt((e.currentTarget as HTMLSelectElement).value, 10);
                      }}
                    >
                      {#each monthNames as mName, idx (idx)}
                        <option value={idx}>{mName}</option>
                      {/each}
                    </select>
                    <svg
                      class={themeClasses(
                        'pointer-events-none absolute right-1.5 z-10 h-3.5 w-3.5 text-slate-400 dark:text-slate-500',
                      )}
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fill-rule="evenodd"
                        d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                        clip-rule="evenodd"
                      />
                    </svg>
                  </div>

                  <div class="relative inline-flex items-center">
                    <select
                      value={cal.year}
                      aria-label={tableConfig.labels.selectYear}
                      class={themeClasses(
                        'h-7 appearance-none rounded-md border border-slate-200 bg-white pl-2.5 pr-6 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-1 focus:ring-[var(--zt-primary,#64748b)] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700/60 dark:focus:ring-[var(--zt-primary,#94a3b8)] cursor-pointer',
                      )}
                      onchange={(e) => {
                        viewYear = parseInt((e.currentTarget as HTMLSelectElement).value, 10);
                      }}
                    >
                      {#each yearOptions as yr (yr)}
                        <option value={yr}>{yr}</option>
                      {/each}
                    </select>
                    <svg
                      class={themeClasses(
                        'pointer-events-none absolute right-1.5 z-10 h-3.5 w-3.5 text-slate-400 dark:text-slate-500',
                      )}
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fill-rule="evenodd"
                        d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                        clip-rule="evenodd"
                      />
                    </svg>
                  </div>
                </div>

                <button
                  type="button"
                  class={[
                    themeClasses(
                      'h-7 w-7 flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors shrink-0',
                    ),
                    mIdx < displayedMonths.length - 1 ? 'invisible pointer-events-none' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-label={tableConfig.labels.nextMonth}
                  onclick={nextMonth}
                >
                  <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fill-rule="evenodd"
                      d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
                      clip-rule="evenodd"
                    />
                  </svg>
                </button>
              </div>

              <div
                class={[
                  themeClasses(
                    'grid text-center font-medium text-[11px] text-slate-400 dark:text-slate-500 mb-1',
                  ),
                  showWeekNumbers ? 'grid-cols-8' : 'grid-cols-7',
                ].join(' ')}
              >
                {#if showWeekNumbers}
                  <div class="py-0.5">#</div>
                {/if}
                {#each orderedWeekdayLetters as dayLetter, wIdx (wIdx)}
                  <div class="py-0.5">{dayLetter}</div>
                {/each}
              </div>

              <div class="flex flex-col gap-0.5">
                {#each cal.weeks as week (week.weekNumber)}
                  <div
                    class={[
                      'grid items-center',
                      showWeekNumbers ? 'grid-cols-8' : 'grid-cols-7',
                    ].join(' ')}
                  >
                    {#if showWeekNumbers}
                      <div
                        class={themeClasses(
                          'h-7 flex items-center justify-center text-[10px] font-mono text-slate-400 dark:text-slate-500',
                        )}
                      >
                        {week.weekNumber}
                      </div>
                    {/if}
                    {#each week.days as cell (cell.dateString)}
                      <button
                        type="button"
                        disabled={cell.isDisabled}
                        data-date={cell.dateString}
                        class={[
                          'h-7 w-7 mx-auto flex items-center justify-center rounded-md text-xs font-medium transition-colors select-none',
                          cell.isDisabled
                            ? 'opacity-30 cursor-not-allowed pointer-events-none'
                            : 'cursor-pointer',
                          cell.isSelected
                            ? themeClasses(
                                'bg-slate-100 text-slate-900 font-semibold ring-1 ring-slate-300 dark:bg-slate-800 dark:text-white dark:ring-slate-600',
                              )
                            : cell.isCurrentMonth
                              ? themeClasses(
                                  'text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/70',
                                )
                              : themeClasses(
                                  'text-slate-400 hover:bg-slate-50 dark:text-slate-600 dark:hover:bg-slate-800/40',
                                ),
                          !cell.isSelected && cell.isToday
                            ? themeClasses(
                                'underline decoration-[var(--zt-primary,#64748b)] decoration-2 underline-offset-4 dark:decoration-[var(--zt-primary,#94a3b8)]',
                              )
                            : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        onclick={() => selectDay(cell)}
                      >
                        {cell.dayNumber}
                      </button>
                    {/each}
                  </div>
                {/each}
              </div>
            </div>
          {/each}
        </div>
      </div>

      {#if enableTime}
        <div
          class={themeClasses(
            'mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 text-xs',
          )}
        >
          <div class={themeClasses('flex items-center gap-1.5 text-slate-500 dark:text-slate-400')}>
            <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path
                fill-rule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 000-1.5h-3.25V5z"
                clip-rule="evenodd"
              />
            </svg>
            <span class="font-medium">Time</span>
          </div>

          <div class="flex items-center gap-1">
            {#if time24h}
              <input
                value={selectedHour}
                type="number"
                min="0"
                max="23"
                aria-label={tableConfig.labels.hourLabel}
                class={themeClasses(
                  'w-10 h-7 rounded-md border border-slate-200 bg-white text-center font-mono text-xs font-semibold text-slate-800 focus:border-[var(--zt-primary,#64748b)] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-[var(--zt-primary,#94a3b8)]',
                )}
                oninput={(e) => handleHour24Change((e.currentTarget as HTMLInputElement).value)}
              />
            {:else}
              <input
                value={displayHour12}
                type="number"
                min="1"
                max="12"
                aria-label={tableConfig.labels.hourLabel}
                class={themeClasses(
                  'w-10 h-7 rounded-md border border-slate-200 bg-white text-center font-mono text-xs font-semibold text-slate-800 focus:border-[var(--zt-primary,#64748b)] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-[var(--zt-primary,#94a3b8)]',
                )}
                oninput={(e) => handleHour12Change((e.currentTarget as HTMLInputElement).value)}
              />
            {/if}

            <span class="font-bold text-slate-400">:</span>

            <input
              value={String(selectedMinute).padStart(2, '0')}
              type="number"
              min="0"
              max="59"
              aria-label={tableConfig.labels.minuteLabel}
              class={themeClasses(
                'w-10 h-7 rounded-md border border-slate-200 bg-white text-center font-mono text-xs font-semibold text-slate-800 focus:border-[var(--zt-primary,#64748b)] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-[var(--zt-primary,#94a3b8)]',
              )}
              oninput={(e) => handleMinuteChange((e.currentTarget as HTMLInputElement).value)}
            />

            {#if !time24h}
              <button
                type="button"
                class={themeClasses(
                  'ml-1 h-7 px-2 flex items-center justify-center rounded-md border border-slate-200 bg-slate-50 font-semibold text-[11px] text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors',
                )}
                onclick={toggleAmPm}
              >
                {isAm ? 'AM' : 'PM'}
              </button>
            {/if}
          </div>
        </div>
      {/if}

      <div
        class={themeClasses(
          'mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs',
        )}
      >
        <button
          type="button"
          class={themeClasses(
            'text-xs font-medium text-slate-500 hover:text-[var(--zt-primary,#0f172a)] dark:text-slate-400 dark:hover:text-[var(--zt-primary,#f8fafc)] transition-colors cursor-pointer',
          )}
          onclick={selectNow}
        >
          {enableTime ? 'Now' : 'Today'}
        </button>

        <div class="flex items-center gap-2">
          {#if clearable && value}
            <button
              type="button"
              class={themeClasses(
                'text-xs font-medium text-slate-400 hover:text-rose-600 dark:text-slate-500 dark:hover:text-rose-400 transition-colors cursor-pointer',
              )}
              onclick={clearValue}
            >
              Clear
            </button>
          {/if}
          <button
            type="button"
            class={themeClasses(
              'rounded-md bg-[var(--zt-primary,#0f172a)] px-3 py-1 text-xs font-medium text-[var(--zt-primary-foreground,#ffffff)] shadow-xs hover:opacity-90 focus:outline-none transition-colors cursor-pointer dark:bg-[var(--zt-primary,#f8fafc)] dark:text-[var(--zt-primary-foreground,#020617)]',
            )}
            onclick={close}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  {/if}

  <input
    type={enableTime ? 'datetime-local' : 'date'}
    {name}
    aria-label={ariaLabel}
    {disabled}
    value={nativeInputValue}
    class="sr-only"
    tabindex={-1}
    onchange={onNativeInputChange}
  />
</div>

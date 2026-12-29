<script module lang="ts">
  import type { PresetItem, PresetInput } from './CommonDatepicker.svelte';

  export type CommonDateRangePickerProps = {
    value?: [string, string] | [string | null, string | null] | string[] | null;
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
    ariaLabelStart?: string;
    ariaLabelEnd?: string;
    disabled?: boolean;
    compact?: boolean;
    name?: string;
    id?: string;
    teleport?: boolean;
    onChange?: (value: [string, string]) => void;
    onPresetSelect?: (preset: PresetItem) => void;
    onKeyDown?: (event: KeyboardEvent) => void;
  };

  export type CommonDateRangePickerRef = {
    open: () => void;
    close: () => void;
    focus: () => void;
  };
</script>

<script lang="ts">
  import { portal } from '../../actions/portal.js';
  import { useFloatingPopover } from '../../hooks/useFloatingPopover.svelte.js';
  import { useTableConfiguration, useTableDarkMode } from '../../config/tableConfig.svelte.js';

  interface ParsedDateTime {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    dateStr: string;
  }

  interface DayCell {
    date: Date;
    dateString: string;
    dayNumber: number;
    isCurrentMonth: boolean;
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

  const parseDateString = (val?: string | null): ParsedDateTime | null => {
    if (!val) return null;
    const str = String(val).trim();
    const match = str.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::\d{2})?)?/);
    if (!match) return null;
    return {
      year: parseInt(match[1], 10),
      month: parseInt(match[2], 10) - 1,
      day: parseInt(match[3], 10),
      hour: match[4] !== undefined ? parseInt(match[4], 10) : 0,
      minute: match[5] !== undefined ? parseInt(match[5], 10) : 0,
      dateStr: `${match[1]}-${match[2]}-${match[3]}`,
    };
  };

  const formatDateStr = (year: number, month: number, day: number): string => {
    const y = String(year).padStart(4, '0');
    const m = String(month + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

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

  let {
    value = $bindable<[string, string] | [string | null, string | null] | string[] | null>([
      '',
      '',
    ]),
    enableTime = false,
    time24h = false,
    presets,
    minDate,
    maxDate,
    numberOfMonths = 2,
    showWeekNumbers = false,
    weekStartsOn = 0,
    clearable = true,
    placeholder,
    ariaLabel = 'Date range picker',
    ariaLabelStart = 'Filter value 1',
    ariaLabelEnd = 'Filter value 2',
    disabled = false,
    compact = false,
    name,
    id,
    teleport = true,
    onChange,
    onPresetSelect,
    onKeyDown,
  }: CommonDateRangePickerProps = $props();

  let isOpen = $state(false);
  let containerRef = $state<HTMLDivElement | null>(null);
  let triggerRef = $state<HTMLDivElement | null>(null);
  let popoverRef = $state<HTMLDivElement | null>(null);

  const tableConfig = $derived(useTableConfiguration());
  const darkState = useTableDarkMode(() => tableConfig);

  const now = new Date();
  let viewYear = $state(now.getFullYear());
  let viewMonth = $state(now.getMonth());
  let tempStartDate = $state('');
  let tempEndDate = $state('');
  let hoverDate = $state('');
  let isSelectingRange = $state(false);
  let startHour = $state(0);
  let startMinute = $state(0);
  let endHour = $state(23);
  let endMinute = $state(59);

  export const close = (): void => {
    isOpen = false;
    isSelectingRange = false;
    hoverDate = '';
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
    defaultWidth: 530,
    defaultHeight: 330,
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

  const startDateModel = $derived(Array.isArray(value) && value[0] ? String(value[0]).trim() : '');
  const endDateModel = $derived(Array.isArray(value) && value[1] ? String(value[1]).trim() : '');

  const parsedStart = $derived(parseDateString(startDateModel));
  const parsedEnd = $derived(parseDateString(endDateModel));

  $effect(() => {
    if (parsedStart) {
      tempStartDate = parsedStart.dateStr;
      startHour = parsedStart.hour;
      startMinute = parsedStart.minute;
      viewYear = parsedStart.year;
      viewMonth = parsedStart.month;
    } else {
      tempStartDate = '';
    }

    if (parsedEnd) {
      tempEndDate = parsedEnd.dateStr;
      endHour = parsedEnd.hour;
      endMinute = parsedEnd.minute;
    } else {
      tempEndDate = '';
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

  const formatDisplayDate = (p: ParsedDateTime): string => {
    const monthName = monthNames[p.month];
    const datePart = `${monthName} ${p.day}, ${p.year}`;
    if (!enableTime) return datePart;

    if (time24h) {
      const hh = String(p.hour).padStart(2, '0');
      const mm = String(p.minute).padStart(2, '0');
      return `${datePart} ${hh}:${mm}`;
    }
    const h12 = p.hour % 12 || 12;
    const mm = String(p.minute).padStart(2, '0');
    const period = p.hour < 12 ? 'AM' : 'PM';
    return `${datePart} ${h12}:${mm} ${period}`;
  };

  const displayLabel = $derived.by(() => {
    if (parsedStart && parsedEnd) {
      return `${formatDisplayDate(parsedStart)} – ${formatDisplayDate(parsedEnd)}`;
    }
    if (parsedStart && !parsedEnd) {
      return `${formatDisplayDate(parsedStart)} – ...`;
    }
    return placeholder || (enableTime ? 'Select date and time range...' : 'Select date range...');
  });

  const hasValue = $derived(Boolean(startDateModel || endDateModel));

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

  const effectiveRange = $derived.by(() => {
    if (isSelectingRange && tempStartDate) {
      const start = tempStartDate;
      const end = hoverDate || tempStartDate;
      return {
        start: start <= end ? start : end,
        end: start <= end ? end : start,
        isSelecting: true,
      };
    }
    return {
      start: tempStartDate || (parsedStart ? parsedStart.dateStr : ''),
      end: tempEndDate || (parsedEnd ? parsedEnd.dateStr : ''),
      isSelecting: false,
    };
  });

  const isDayStart = (dStr: string): boolean => effectiveRange.start === dStr;
  const isDayEnd = (dStr: string): boolean => effectiveRange.end === dStr;
  const isDayInRange = (dStr: string): boolean => {
    const { start, end } = effectiveRange;
    if (!start || !end || start === end) return false;
    return dStr > start && dStr < end;
  };

  const emitRange = (nextRange: [string, string]): void => {
    value = nextRange;
    onChange?.(nextRange);
  };

  const commitRange = (startStr: string, endStr: string): void => {
    let finalStart = startStr;
    let finalEnd = endStr;

    if (enableTime) {
      const sH = String(startHour).padStart(2, '0');
      const sM = String(startMinute).padStart(2, '0');
      finalStart = `${startStr} ${sH}:${sM}:00`;

      const eH = String(endHour).padStart(2, '0');
      const eM = String(endMinute).padStart(2, '0');
      finalEnd = `${endStr} ${eH}:${eM}:00`;
    }

    emitRange([finalStart, finalEnd]);
  };

  const selectDay = (cell: DayCell): void => {
    if (cell.isDisabled) return;
    const dStr = cell.dateString;

    if (!isSelectingRange || !tempStartDate) {
      tempStartDate = dStr;
      tempEndDate = '';
      isSelectingRange = true;
    } else {
      let start = tempStartDate;
      let end = dStr;
      if (end < start) {
        [start, end] = [end, start];
      }
      tempStartDate = start;
      tempEndDate = end;
      isSelectingRange = false;

      commitRange(start, end);

      if (!enableTime) {
        close();
      }
    }
  };

  const onDayMouseEnter = (cell: DayCell): void => {
    if (isSelectingRange && !cell.isDisabled) {
      hoverDate = cell.dateString;
    }
  };

  const clearValue = (e?: MouseEvent): void => {
    e?.stopPropagation();
    tempStartDate = '';
    tempEndDate = '';
    isSelectingRange = false;
    hoverDate = '';
    emitRange(['', '']);
  };

  const selectPreset = (preset: PresetItem): void => {
    onPresetSelect?.(preset);
    if (Array.isArray(preset.value)) {
      const [startVal = '', endVal = ''] = preset.value;
      tempStartDate = startVal;
      tempEndDate = endVal;
      isSelectingRange = false;
      emitRange([startVal, endVal]);
      close();
    } else if (typeof preset.value === 'string') {
      tempStartDate = preset.value;
      tempEndDate = preset.value;
      isSelectingRange = false;
      emitRange([preset.value, preset.value]);
      close();
    }
  };

  const toggleOpen = (): void => {
    if (disabled) return;
    if (isOpen) {
      close();
    } else {
      open();
    }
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

  const nativeStartInputValue = $derived.by(() => {
    if (!startDateModel) return '';
    return enableTime
      ? startDateModel.replace(' ', 'T').substring(0, 16)
      : startDateModel.substring(0, 10);
  });

  const nativeEndInputValue = $derived.by(() => {
    if (!endDateModel) return '';
    return enableTime
      ? endDateModel.replace(' ', 'T').substring(0, 16)
      : endDateModel.substring(0, 10);
  });

  const onNativeStartChange = (event: Event): void => {
    emitRange([(event.currentTarget as HTMLInputElement).value, endDateModel]);
  };

  const onNativeEndChange = (event: Event): void => {
    emitRange([startDateModel, (event.currentTarget as HTMLInputElement).value]);
  };

  const popoverStyleText = $derived.by(() => {
    const base = teleport ? popover.floatingStyleText : '';
    const scheme = `color-scheme: ${isEffectiveDark ? 'dark' : 'light'}`;
    return [base, scheme].filter(Boolean).join('; ');
  });
</script>

<div bind:this={containerRef} class="zonvoir-common-date-range-picker relative w-full select-none">
  <div
    {id}
    bind:this={triggerRef}
    role="combobox"
    tabindex={0}
    aria-expanded={isOpen}
    aria-haspopup="dialog"
    aria-disabled={disabled}
    aria-label={ariaLabel}
    aria-controls={isOpen ? `${id ?? 'daterangepicker'}-popover` : undefined}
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
          hasValue
            ? themeClasses('text-slate-900 dark:text-slate-100')
            : themeClasses('text-slate-400 dark:text-slate-500'),
        ].join(' ')}
      >
        {displayLabel}
      </span>
    </div>

    <div class="flex items-center gap-1 shrink-0 ml-2">
      {#if clearable && hasValue && !disabled}
        <button
          type="button"
          class={themeClasses(
            'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 p-0.5 rounded transition-colors',
          )}
          aria-label={tableConfig.labels.clearDateRange}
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

  {#if isOpen}
    <div
      bind:this={popoverRef}
      use:portal={teleport ? 'body' : false}
      id={`${id ?? 'daterangepicker'}-popover`}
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
                  'rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer',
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
              <div class="flex items-center justify-between mb-2.5 px-0.5">
                <button
                  type="button"
                  class={[
                    themeClasses(
                      'h-7 w-7 flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors shrink-0 cursor-pointer',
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
                      'h-7 w-7 flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors shrink-0 cursor-pointer',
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
                      <div
                        class={[
                          'h-7 flex items-center justify-center relative p-0',
                          isDayInRange(cell.dateString)
                            ? themeClasses(
                                'bg-[var(--zt-primary-50,#f8fafc)] dark:bg-[var(--zt-primary-950,#020617)] text-[var(--zt-primary-900,#0f172a)] dark:text-[var(--zt-primary-200,#e2e8f0)]',
                              )
                            : '',
                          isDayStart(cell.dateString) &&
                          effectiveRange.end &&
                          effectiveRange.start !== effectiveRange.end
                            ? themeClasses(
                                'bg-gradient-to-r from-transparent to-[var(--zt-primary-50,#f8fafc)] dark:to-[var(--zt-primary-950,#020617)]',
                              )
                            : '',
                          isDayEnd(cell.dateString) &&
                          effectiveRange.start &&
                          effectiveRange.start !== effectiveRange.end
                            ? themeClasses(
                                'bg-gradient-to-l from-transparent to-[var(--zt-primary-50,#f8fafc)] dark:to-[var(--zt-primary-950,#020617)]',
                              )
                            : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <button
                          type="button"
                          disabled={cell.isDisabled}
                          data-date={cell.dateString}
                          class={[
                            'h-7 w-7 flex items-center justify-center text-xs font-medium transition-colors select-none cursor-pointer',
                            cell.isDisabled
                              ? 'opacity-30 cursor-not-allowed pointer-events-none'
                              : '',
                            isDayStart(cell.dateString) || isDayEnd(cell.dateString)
                              ? themeClasses(
                                  'bg-[var(--zt-primary,#0f172a)] text-[var(--zt-primary-foreground,#ffffff)] font-semibold rounded-md shadow-xs dark:bg-[var(--zt-primary,#f8fafc)] dark:text-[var(--zt-primary-foreground,#020617)]',
                                )
                              : isDayInRange(cell.dateString)
                                ? themeClasses(
                                    'text-[var(--zt-primary-900,#0f172a)] dark:text-[var(--zt-primary-200,#e2e8f0)] font-semibold',
                                  )
                                : cell.isCurrentMonth
                                  ? themeClasses(
                                      'text-slate-800 hover:bg-slate-100 rounded-md dark:text-slate-200 dark:hover:bg-slate-800/70',
                                    )
                                  : themeClasses(
                                      'text-slate-400 hover:bg-slate-50 rounded-md dark:text-slate-600 dark:hover:bg-slate-800/40',
                                    ),
                            !isDayStart(cell.dateString) &&
                            !isDayEnd(cell.dateString) &&
                            cell.isToday
                              ? themeClasses(
                                  'underline decoration-[var(--zt-primary,#64748b)] decoration-2 underline-offset-4 dark:decoration-[var(--zt-primary,#94a3b8)]',
                                )
                              : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          onclick={() => selectDay(cell)}
                          onmouseenter={() => onDayMouseEnter(cell)}
                        >
                          {cell.dayNumber}
                        </button>
                      </div>
                    {/each}
                  </div>
                {/each}
              </div>
            </div>
          {/each}
        </div>
      </div>

      <div
        class={themeClasses(
          'mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs',
        )}
      >
        <div
          class={themeClasses(
            'text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate max-w-[200px]',
          )}
        >
          {#if isSelectingRange}
            <span>Click end date</span>
          {:else if effectiveRange.start && effectiveRange.end}
            <span>Range selected</span>
          {:else}
            <span>Click start date</span>
          {/if}
        </div>

        <div class="flex items-center gap-2">
          {#if clearable && hasValue}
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
    name={name ? `${name}_start` : undefined}
    aria-label={ariaLabelStart}
    {disabled}
    value={nativeStartInputValue}
    class="sr-only"
    tabindex={-1}
    onchange={onNativeStartChange}
  />
  <input
    type={enableTime ? 'datetime-local' : 'date'}
    name={name ? `${name}_end` : undefined}
    aria-label={ariaLabelEnd}
    {disabled}
    value={nativeEndInputValue}
    class="sr-only"
    tabindex={-1}
    onchange={onNativeEndChange}
  />
</div>

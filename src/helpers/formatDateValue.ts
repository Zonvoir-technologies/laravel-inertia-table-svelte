import type { TableCellValue, TableColumn } from '../types/table.js';

const DEFAULT_DATE_FORMAT = 'Y-m-d';
const DEFAULT_DATE_TIME_FORMAT = 'Y-m-d H:i:s';

const stringMeta = (column: TableColumn, key: string, fallback = ''): string => {
  const value = column.meta[key];

  return typeof value === 'string' ? value : fallback;
};

const parseDate = (value: TableCellValue, dateOnly: boolean): Date | null => {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === 'number') {
    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof value !== 'string') {
    return null;
  }

  const trimmedValue = value.trim();

  if (trimmedValue === '') {
    return null;
  }

  if (dateOnly) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmedValue);

    if (match) {
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
  }

  const date = new Date(trimmedValue);

  return Number.isNaN(date.getTime()) ? null : date;
};

const formattersCache = new Map<string, Intl.DateTimeFormat>();

const getFormatter = (
  options: Intl.DateTimeFormatOptions,
  locale = 'en-US',
): Intl.DateTimeFormat => {
  const key = JSON.stringify([locale, options]);
  let formatter = formattersCache.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, options);
    formattersCache.set(key, formatter);
  }
  return formatter;
};

const partsFor = (date: Date, timezone: string | undefined): Record<string, string> => {
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  };

  if (timezone) {
    options.timeZone = timezone;
  }

  return Object.fromEntries(
    getFormatter(options)
      .formatToParts(date)
      .map((part: Intl.DateTimeFormatPart): [string, string] => [part.type, part.value]),
  );
};

const namedPart = (
  date: Date,
  part: 'month' | 'weekday',
  style: 'short' | 'long',
  timezone: string | undefined,
  locale: string,
): string => {
  const options: Intl.DateTimeFormatOptions = { [part]: style };

  if (timezone) {
    options.timeZone = timezone;
  }

  return getFormatter(options, locale).format(date);
};

const hour12 = (hour: number): number => {
  const value = hour % 12;

  return value === 0 ? 12 : value;
};

const pad = (value: number): string => String(value).padStart(2, '0');

// Matches mixed PHP date() and date-fns tokens; longer tokens precede single-letter tokens.
const FORMAT_TOKEN_RE = /yyyy|MMMM|MMM|MM|dd|yy|HH|hh|mm|ss|Y|y|F|M|m|n|d|j|D|l|H|G|h|g|i|s|A|a/g;

export function formatDateValue(
  column: TableColumn,
  value: TableCellValue,
  dateOnly = false,
  locale = 'en-US',
): string {
  const placeholder = stringMeta(column, 'placeholder', '-');

  if (value === null || value === undefined || value === '') {
    return placeholder;
  }

  const date = parseDate(value, dateOnly);

  if (!date) {
    return String(value);
  }

  const timezone = dateOnly ? undefined : stringMeta(column, 'timezone') || undefined;
  const format = stringMeta(
    column,
    'format',
    dateOnly ? DEFAULT_DATE_FORMAT : DEFAULT_DATE_TIME_FORMAT,
  );

  let parts: Record<string, string>;
  try {
    parts = partsFor(date, timezone);
  } catch {
    // Gracefully fall back to the raw value on invalid IANA timezone names (RangeError).
    return String(value);
  }

  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const hour = Number(parts.hour === '24' ? '0' : parts.hour);
  const minute = Number(parts.minute);
  const second = Number(parts.second);

  const resolveToken = (token: string): string => {
    switch (token) {
      case 'Y':
      case 'yyyy':
        return String(year);
      case 'y':
      case 'yy':
        return String(year).slice(-2);
      case 'F':
      case 'MMMM':
        return namedPart(date, 'month', 'long', timezone, locale);
      case 'M':
      case 'MMM':
        return namedPart(date, 'month', 'short', timezone, locale);
      case 'm':
      case 'MM':
        return pad(month);
      case 'n':
        return String(month);
      case 'd':
      case 'dd':
        return pad(day);
      case 'j':
        return String(day);
      case 'D':
        return namedPart(date, 'weekday', 'short', timezone, locale);
      case 'l':
        return namedPart(date, 'weekday', 'long', timezone, locale);
      case 'H':
      case 'HH':
        return pad(hour);
      case 'G':
        return String(hour);
      case 'h':
      case 'hh':
        return pad(hour12(hour));
      case 'g':
        return String(hour12(hour));
      case 'i':
      case 'mm':
        return pad(minute);
      case 's':
      case 'ss':
        return pad(second);
      case 'A':
        return hour < 12 ? 'AM' : 'PM';
      case 'a':
        return hour < 12 ? 'am' : 'pm';
      default:
        return token;
    }
  };

  return format.replace(FORMAT_TOKEN_RE, resolveToken);
}

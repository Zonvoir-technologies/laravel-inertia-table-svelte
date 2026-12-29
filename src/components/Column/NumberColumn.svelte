<script module lang="ts">
  import type { TableColumn, TableRow } from '../../types/table.js';

  export type NumberColumnProps = {
    column: TableColumn;
    row: TableRow;
  };
</script>

<script lang="ts">
  import { useRawValue } from '../../hooks/useCellValue.js';
  import type { TableCellValue } from '../../types/table.js';

  let { column, row }: NumberColumnProps = $props();

  const parseNumber = (value: TableCellValue): number | null => {
    if (typeof value === 'number') {
      return Number.isFinite(value) ? value : null;
    }

    if (typeof value !== 'string') {
      return null;
    }

    const trimmedValue: string = value.trim();

    if (trimmedValue === '') {
      return null;
    }

    const normalizedValue: string = trimmedValue.replace(/,/g, '');
    const numberValue: number = Number(normalizedValue);

    return Number.isFinite(numberValue) ? numberValue : null;
  };

  const groupInteger = (value: string, separator: string): string => {
    if (separator === '') {
      return value;
    }

    return value.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  };

  const formattedValue = $derived.by((): string => {
    const stringMeta = (key: string, fallback = ''): string => {
      const value = column.meta[key];
      return typeof value === 'string' ? value : fallback;
    };

    const precisionValue = column.meta.precision;
    const precision =
      Number.isInteger(precisionValue) && Number(precisionValue) >= 0
        ? Number(precisionValue)
        : null;

    const value: TableCellValue = useRawValue(column, row);
    const placeholder: string = stringMeta('placeholder', '-');

    if (value === null || value === undefined || value === '') {
      return placeholder;
    }

    const numericValue: number | null = parseNumber(value);

    if (numericValue === null) {
      return String(value);
    }

    const fixedValue: string =
      precision === null ? String(numericValue) : numericValue.toFixed(precision);
    const isNegative: boolean = fixedValue.startsWith('-');
    const unsignedValue: string = isNegative ? fixedValue.slice(1) : fixedValue;
    const [integerValue = '0', decimalValue] = unsignedValue.split('.');
    const thousandsSeparator: string = stringMeta('thousandsSeparator', '');
    const decimalSeparator: string = stringMeta('decimalSeparator', '.');
    const prefix: string = stringMeta('prefix');
    const suffix: string = stringMeta('suffix');
    const groupedInteger: string = groupInteger(integerValue, thousandsSeparator);
    const numberText: string = `${isNegative ? '-' : ''}${groupedInteger}${decimalValue !== undefined ? `${decimalSeparator}${decimalValue}` : ''}`;

    return `${prefix}${numberText}${suffix}`;
  });
</script>

<span>{formattedValue}</span>

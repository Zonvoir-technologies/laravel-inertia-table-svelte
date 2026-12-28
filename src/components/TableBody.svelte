<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type {
    CellUpdatedPayload,
    TableCellValue,
    TableColumn,
    TableDefinition,
    TableRow,
    TableRowKey,
  } from '../types/table.js';
  import type { CellClickPayload } from './TableCell.svelte';

  export type TableBodyProps<T extends TableRow = TableRow> = {
    columns: TableColumn[];
    rows: T[];
    table?: TableDefinition<T>;
    stickyOffsets: Record<string, number>;
    stickySides: Record<string, 'left' | 'right'>;
    rowNumberStart?: number;
    autoVisit?: boolean;
    hasCellClickListener?: boolean;
    hasRowClickListener?: boolean;
    onRowClick?: (row: T, column: TableColumn | null, event: MouseEvent) => void;
    onCellClick?: (payload: CellClickPayload<T> & { name?: string }) => void;
    onCellUpdated?: (payload: CellUpdatedPayload<T>) => void;
    onEditError?: (message: string) => void;
    renderRow?: Snippet<
      [
        {
          row: T;
          rowIndex: number;
          columns: TableColumn[];
          emitCellClick: (payload: CellClickPayload<TableRow> & { name?: string }) => void;
        },
      ]
    >;
    renderRowPrefix?: Snippet<[{ row: T; rowIndex: number }]>;
    renderCells?: Record<
      string,
      Snippet<[{ column: TableColumn; row: T; rowIndex: number; value: TableCellValue }]> | undefined
    >;
  };
</script>

<script lang="ts" generics="T extends TableRow = TableRow">
  import CellValue from './CellValue.svelte';
  import EditableValue from './EditableValue.svelte';
  import TableCell from './TableCell.svelte';
  import TableRowComponent from './TableRow.svelte';
  import { useTableConfiguration } from '../config/tableConfig.svelte.js';

  let {
    columns,
    rows,
    table,
    stickyOffsets,
    stickySides,
    rowNumberStart = 1,
    autoVisit = true,
    hasCellClickListener = false,
    hasRowClickListener = false,
    onRowClick,
    onCellClick,
    onCellUpdated,
    onEditError,
    renderRow,
    renderRowPrefix,
    renderCells,
  }: TableBodyProps<T> = $props();

  const tableConfig = $derived(useTableConfiguration());

  const columnAttr = (column: TableColumn): string => column.attribute || column.key || column.name || '';
  const hasEditor = (row: T, column: TableColumn): boolean =>
    Boolean(column.editor || row._column_editing?.[columnAttr(column)]);

  const columnFromEvent = (event: MouseEvent): TableColumn | null => {
    const target: Element | null = event.target instanceof Element ? event.target : null;
    const cell: HTMLElement | null | undefined = target?.closest<HTMLElement>('[data-column]');
    const attribute: string | undefined = cell?.dataset.column;

    return columns.find((column: TableColumn): boolean => column.attribute === attribute) ?? null;
  };

  const emitCellClick = (payload: CellClickPayload<TableRow> & { name?: string }): void => {
    onCellClick?.({
      ...payload,
      row: payload.row as T,
    });
  };

  const renderKeyForRow = (row: T, rowIndex: number): TableRowKey | number => {
    const key: string | null | undefined = table?.rowSelectionKey;
    const value = key ? row[key] : null;

    return typeof value === 'string' || typeof value === 'number' ? value : rowIndex;
  };

  const emitRowClick = (payload: { row: T; event: MouseEvent }): void => {
    onRowClick?.(payload.row, columnFromEvent(payload.event), payload.event);
  };

  const cellValueFor = (row: T, column: TableColumn, rowIndex: number): TableCellValue =>
    (column.type === 'serial-number' ? rowNumberStart + rowIndex : row[columnAttr(column)]) as TableCellValue;
</script>

<tbody class={tableConfig.classes.tbody}>
  {#each rows as row, rowIndex (renderKeyForRow(row, rowIndex))}
    <TableRowComponent {row} clickable={Boolean(hasRowClickListener || row._url)} onClick={emitRowClick}>
      {#if renderRow}
        {@render renderRow({ row, rowIndex, columns, emitCellClick })}
      {:else}
        {@render renderRowPrefix?.({ row, rowIndex })}
        {#each columns as column (column.attribute)}
          {@const value = cellValueFor(row, column, rowIndex)}
          {@const cellRenderer = renderCells?.[column.attribute] ?? renderCells?.[`cell(${column.attribute})`]}
          <TableCell
            {column}
            {row}
            {value}
            clickable
            {autoVisit}
            hasClickListener={hasCellClickListener}
            stickyOffset={stickyOffsets[column.attribute]}
            stickySide={stickySides[column.attribute]}
            onClick={emitCellClick}
          >
            {#if cellRenderer}
              {@render cellRenderer({ column, row, rowIndex, value })}
            {:else if hasEditor(row, column)}
              <EditableValue
                {column}
                {row}
                tableClass={typeof table?.meta?.table === 'string' ? table.meta.table : null}
                tableName={table?.name}
                {autoVisit}
                onInteraction={(event) =>
                  emitCellClick({
                    name: row._column_editing?.[columnAttr(column)]?.emit ?? column.editor?.emit ?? 'cell-click',
                    row,
                    column,
                    value,
                    event: event as MouseEvent,
                  })}
                onUpdated={(payload) => onCellUpdated?.({ row, column, ...payload })}
                onError={(message) => onEditError?.(message)}
              >
                {#snippet children({ row: editedRow })}
                  <CellValue
                    {column}
                    row={editedRow}
                    {rowIndex}
                    {rowNumberStart}
                  />
                {/snippet}
              </EditableValue>
            {:else}
              <CellValue
                {column}
                {row}
                {rowIndex}
                {rowNumberStart}
              />
            {/if}
          </TableCell>
        {/each}
      {/if}
    </TableRowComponent>
  {/each}
</tbody>

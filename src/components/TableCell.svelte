<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { TableCellValue, TableColumn, TableRow } from '../types/table.js';

  export type CellClickPayload<T extends TableRow = TableRow> = {
    name?: string;
    row: T;
    column: TableColumn;
    value: TableCellValue;
    event: MouseEvent;
  };

  export type TableCellProps = {
    as?: 'td' | 'th';
    column: TableColumn;
    row?: TableRow;
    value?: TableCellValue;
    stickyOffset?: number;
    stickySide?: 'left' | 'right';
    ariaSort?: 'ascending' | 'descending' | 'none' | 'other';
    clickable?: boolean;
    autoVisit?: boolean;
    hasClickListener?: boolean;
    className?: string;
    draggable?: boolean;
    children?: Snippet;
    onClick?: (payload: CellClickPayload) => void;
    onDragStart?: (event: DragEvent) => void;
    onDragOver?: (event: DragEvent) => void;
    onDragLeave?: (event: DragEvent) => void;
    onDrop?: (event: DragEvent) => void;
    onDragEnd?: (event: DragEvent) => void;
  };
</script>

<script lang="ts">
  import { twMerge } from 'tailwind-merge';
  import { visitUrl } from '../helpers/visitUrl.js';
  import { safeNavigationUrl } from '../helpers/safeUrl.js';
  import { usesBrowserNavigation } from '../hooks/useActions.svelte.js';
  import type { TableUrl, TableUrlValue } from '../types/table.js';
  import { useTableConfiguration } from '../config/tableConfig.svelte.js';

  const alignmentClasses: Record<string, string> = {
    center: 'text-center',
    left: 'text-left',
    right: 'text-right',
  };

  const cssSize = (val: string | number | null | undefined): string | undefined => {
    if (val === null || val === undefined) {
      return undefined;
    }

    return typeof val === 'number' ? `${val}px` : val;
  };

  let {
    as = 'td',
    column,
    row,
    value,
    stickyOffset,
    stickySide = 'left',
    ariaSort,
    clickable = false,
    autoVisit = true,
    hasClickListener = false,
    className,
    draggable,
    children,
    onClick,
    onDragStart,
    onDragOver,
    onDragLeave,
    onDrop,
    onDragEnd,
  }: TableCellProps = $props();

  const tableConfig = $derived(useTableConfiguration());

  const isSticky = $derived(Boolean(column.sticky ?? column.meta?.defaultToSticky));
  const columnUrl: TableUrlValue = $derived(row?._column_urls?.[column.attribute] ?? null);

  const cellValue: TableCellValue = $derived(
    value !== undefined ? value : ((row?.[column.attribute] ?? '') as TableCellValue),
  );

  const normalizedUrl: TableUrl | null = $derived.by(() => {
    if (!columnUrl) {
      return null;
    }

    const normalized = typeof columnUrl === 'string' ? { url: columnUrl, target: null } : columnUrl;
    const url = safeNavigationUrl(normalized.url);
    return url ? { ...normalized, url } : null;
  });

  const isLinked = $derived(Boolean(normalizedUrl?.url));

  const emitClick = (event: MouseEvent): void => {
    if (!row) {
      return;
    }

    onClick?.({
      row,
      column,
      value: cellValue,
      event,
    });
  };

  const handleCellClick = (event: MouseEvent): void => {
    emitClick(event);
  };

  const handleLinkClick = (event: MouseEvent): void => {
    event.stopPropagation();
    emitClick(event);

    const link: TableUrl | null = normalizedUrl;

    if (
      !link?.url ||
      link.target ||
      !autoVisit ||
      hasClickListener ||
      event.defaultPrevented ||
      usesBrowserNavigation(event, link)
    ) {
      return;
    }

    event.preventDefault();
    visitUrl(link.url, {
      preserveScroll: link.preserveScroll ?? false,
      preserveState: link.preserveState ?? false,
    });
  };

  const cellClasses = $derived(
    twMerge(
      [
        as === 'th' ? tableConfig.classes.headerCell : tableConfig.classes.bodyCell,
        alignmentClasses[column.alignment] ?? alignmentClasses.left,
        isSticky ? `${tableConfig.classes.stickyCell} ${as === 'th' ? 'z-40' : 'z-10'}` : '',
        clickable || isLinked ? 'cursor-pointer' : '',
        as === 'td' ? column.cellClass : column.headerClass,
        className,
      ]
        .filter(Boolean)
        .join(' '),
    ),
  );

  const displayFallback = $derived(
    cellValue === null || cellValue === undefined
      ? ''
      : cellValue instanceof Date
        ? cellValue.toString()
        : String(cellValue),
  );
</script>

{#snippet cellContent()}
  {#if isLinked && normalizedUrl?.url}
    <a
      href={normalizedUrl.url}
      target={normalizedUrl.target ?? undefined}
      rel={normalizedUrl.target === '_blank' ? 'noopener noreferrer' : undefined}
      class={tableConfig.classes.cellLink}
      onclick={handleLinkClick}
    >
      {#if children}
        {@render children()}
      {:else}
        {displayFallback}
      {/if}
    </a>
  {:else if children}
    {@render children()}
  {:else}
    {displayFallback}
  {/if}
{/snippet}

<svelte:element
  this={as}
  role={as === 'th' ? 'columnheader' : 'cell'}
  aria-sort={as === 'th' ? ariaSort : undefined}
  class={cellClasses}
  style:left={isSticky && stickySide === 'left' ? `${stickyOffset ?? 0}px` : undefined}
  style:right={isSticky && stickySide === 'right' ? `${stickyOffset ?? 0}px` : undefined}
  style:width={cssSize(column.width)}
  style:min-width={cssSize(column.minWidth ?? column.width)}
  style:max-width={cssSize(column.maxWidth)}
  data-column={column.attribute}
  {draggable}
  onclick={handleCellClick}
  ondragstart={onDragStart}
  ondragover={onDragOver}
  ondragleave={onDragLeave}
  ondrop={onDrop}
  ondragend={onDragEnd}
>
  {@render cellContent()}
</svelte:element>

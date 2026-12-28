import type { TableColumn } from '../types/table.js';

const isStickyColumn = (column: TableColumn): boolean =>
  Boolean(column.sticky ?? column.meta?.defaultToSticky);

const columnSelector = (attribute: string): string => {
  const escapedAttribute =
    typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
      ? CSS.escape(attribute)
      : attribute.replace(/"/g, '\\"');

  return `th[data-column="${escapedAttribute}"]`;
};

export function useStickyColumns(
  options: () => {
    tableElement: HTMLTableElement | null;
    visibleColumns: TableColumn[];
    isColumnSticky: (attribute: string) => boolean;
  },
) {
  let stickyOffsets = $state<Record<string, number>>({});
  let stickySides = $state<Record<string, 'left' | 'right'>>({});

  const stickySideFor = (column: TableColumn): 'left' | 'right' => {
    const visibleColumns = options().visibleColumns;
    const index = visibleColumns.findIndex(
      (visibleColumn: TableColumn): boolean => visibleColumn.attribute === column.attribute,
    );
    return index >= visibleColumns.length / 2 ? 'right' : 'left';
  };

  const measureStickyOffsets = async (): Promise<void> => {
    const { tableElement: tableEl, visibleColumns } = options();
    if (!tableEl) {
      stickyOffsets = {};
      stickySides = {};
      return;
    }

    const offsets: Record<string, number> = {};
    const sides: Record<string, 'left' | 'right'> = {};
    let leftOffset = 0;
    let rightOffset = 0;

    for (const column of visibleColumns) {
      if (!isStickyColumn(column) || stickySideFor(column) !== 'left') {
        continue;
      }

      offsets[column.attribute] = leftOffset;
      sides[column.attribute] = 'left';

      const headerCell = tableEl.querySelector<HTMLElement>(columnSelector(column.attribute));
      leftOffset += headerCell?.offsetWidth ?? 0;
    }

    for (const column of [...visibleColumns].reverse()) {
      if (!isStickyColumn(column) || stickySideFor(column) !== 'right') {
        continue;
      }

      offsets[column.attribute] = rightOffset;
      sides[column.attribute] = 'right';

      const headerCell = tableEl.querySelector<HTMLElement>(columnSelector(column.attribute));
      rightOffset += headerCell?.offsetWidth ?? 0;
    }

    stickyOffsets = offsets;
    stickySides = sides;
  };

  const stickySignature = $derived(
    options()
      .visibleColumns.map(
        (column: TableColumn): string =>
          `${column.attribute}:${options().isColumnSticky(column.attribute) ? 'sticky' : 'static'}`,
      )
      .join('|'),
  );

  $effect(() => {
    void stickySignature;
    void options().tableElement;
    void measureStickyOffsets();
  });

  $effect(() => {
    const tableEl = options().tableElement;
    void measureStickyOffsets();

    if (typeof ResizeObserver === 'undefined' || !tableEl) {
      return;
    }

    const observer = new ResizeObserver((): void => {
      void measureStickyOffsets();
    });
    observer.observe(tableEl);

    return () => {
      observer.disconnect();
    };
  });

  return {
    get stickyOffsets() {
      return stickyOffsets;
    },
    get stickySides() {
      return stickySides;
    },
    measureStickyOffsets,
  };
}

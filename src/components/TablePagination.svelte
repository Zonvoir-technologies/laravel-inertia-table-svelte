<script module lang="ts">
  import type { TablePagination as TablePaginationType, TableRowKey } from '../types/table.js';

  export type TablePaginationProps = {
    pagination: TablePaginationType;
    selectable?: boolean;
    selectedRows: Set<TableRowKey>;
    onPerPageChange?: (value: number) => void;
    onPageClick?: (url: string | null) => void;
  };
</script>

<script lang="ts">
  import RowsPerPageSelect from './RowsPerPageSelect.svelte';
  import type { PaginatorLink } from '../types/table.js';
  import CommonIcon from './Common/CommonIcon.svelte';
  import {
    useTableConfiguration,
    useTableDarkMode,
    type TableIcon,
  } from '../config/tableConfig.svelte.js';

  type PaginationButtonLink = {
    icon: TableIcon;
    label: string;
    ariaLabel: string;
    url: string | null;
    active: boolean;
  };

  let {
    pagination,
    selectable = true,
    selectedRows,
    onPerPageChange,
    onPageClick,
  }: TablePaginationProps = $props();

  const tableConfig = $derived(useTableConfiguration());
  const darkState = useTableDarkMode(() => tableConfig);

  const pageLabel = $derived(
    pagination.enabled ? tableConfig.labels.page(pagination.currentPage, pagination.lastPage) : '',
  );

  const onFirstPage = $derived(pagination.currentPage <= 1);
  const onLastPage = $derived(
    Boolean(pagination.lastPage && pagination.currentPage >= pagination.lastPage),
  );
  const numberedLinks = $derived(
    pagination.links.filter((link: PaginatorLink): boolean => typeof link.page === 'number'),
  );
  const firstPageUrl = $derived(pagination.firstPageUrl ?? numberedLinks.at(0)?.url ?? null);
  const lastPageUrl = $derived(
    pagination.lastPageUrl ?? numberedLinks.at(numberedLinks.length - 1)?.url ?? null,
  );

  const paginationLinks = $derived<PaginationButtonLink[]>([
    {
      icon: 'firstPage',
      label: '&laquo;',
      ariaLabel: tableConfig.labels.firstPage,
      url: onFirstPage ? null : firstPageUrl,
      active: false,
    },
    {
      icon: 'previousPage',
      label: '&lsaquo;',
      ariaLabel: tableConfig.labels.previousPage,
      url: pagination.previousPageUrl,
      active: false,
    },
    {
      icon: 'nextPage',
      label: '&rsaquo;',
      ariaLabel: tableConfig.labels.nextPage,
      url: pagination.nextPageUrl,
      active: false,
    },
    {
      icon: 'lastPage',
      label: '&raquo;',
      ariaLabel: tableConfig.labels.lastPage,
      url: onLastPage ? null : lastPageUrl,
      active: false,
    },
  ]);

  const selectedRowCount = $derived(selectedRows.size);
  const selectedRowLabel = $derived(tableConfig.labels.selectedRows(selectedRowCount));
</script>

<div class={tableConfig.classes.pagination}>
  <div class="flex min-w-0 flex-wrap items-center gap-3">
    {#if selectable && selectedRowCount > 0}
      <span
        class="whitespace-nowrap text-sm font-medium text-slate-600"
        data-test="selected-row-count"
      >
        {selectedRowLabel}
      </span>
    {/if}
    <label class="flex min-w-0 flex-wrap items-center gap-3">
      <span>{tableConfig.labels.rowsPerPage}</span>
      <RowsPerPageSelect
        value={pagination.perPage}
        options={pagination.perPageOptions}
        onChange={(value) => onPerPageChange?.(value)}
      />
    </label>
  </div>

  <div class="flex min-w-0 flex-wrap items-center gap-3">
    <span class="whitespace-nowrap">{pageLabel}</span>
    <div class="flex items-center gap-1">
      {#each paginationLinks as link (`${link.label}-${link.url ?? 'disabled'}`)}
        <button
          type="button"
          data-test="pagination-button"
          aria-label={link.ariaLabel}
          class={[
            tableConfig.classes.paginationButton,
            link.active ? 'bg-slate-100 text-slate-950' : 'bg-white text-slate-700',
            darkState.isDark
              ? link.active
                ? 'dark:bg-slate-800 dark:text-slate-100'
                : 'dark:bg-slate-900 dark:text-slate-200'
              : '',
          ]
            .filter(Boolean)
            .join(' ')}
          disabled={!link.url}
          onclick={() => onPageClick?.(link.url)}
        >
          <CommonIcon icon={link.icon} class="size-2.5" />
        </button>
      {/each}
    </div>
  </div>
</div>

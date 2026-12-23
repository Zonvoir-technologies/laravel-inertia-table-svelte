<script module lang="ts">
  import type { Page, PageProps, RequestPayload } from '@inertiajs/core';
  import type { TableExport, TableRowKey, TableState } from '../types/table';

  type ExportAlertPayload = { title?: string | null; message?: string | null };

  export interface ExportPageProps extends PageProps {
    flash?: {
      table_export_dialog?: ExportAlertPayload;
      table_export?: ExportAlertPayload;
    };
    table_export_dialog?: ExportAlertPayload;
    table_export?: ExportAlertPayload;
  }

  export type ExportExecutionPayload = { export: TableExport; response?: Response | Page<ExportPageProps> | null };

  export interface TableExportsProps {
    exports: TableExport[];
    selectedKeys?: TableRowKey[];
    state?: TableState;
    onExecuted?: (payload: ExportExecutionPayload) => void;
  }
</script>

<script lang="ts">
  import { router } from '@inertiajs/svelte';
  import type { TableDefinition, TableMeta, TableMetaValue } from '../types/table';
  import { useTableContext } from '../hooks/useTableContext.svelte';
  import CommonButton from './Common/CommonButton.svelte';
  import CommonDropdown from './Common/CommonDropdown.svelte';
  import CommonAlert from './Common/CommonAlert.svelte';
  import { useTableConfiguration } from '../config/tableConfig.svelte';

  type ExportRequestPayload = {
    table: TableMetaValue;
    export: string;
    keys: TableRowKey[];
    state: TableState;
    data: NonNullable<TableExport['data']>;
  };
  type FormFieldSerializable = TableMetaValue | TableState | TableRowKey[] | TableMeta | NonNullable<TableExport['data']>;

  const xsrfToken = (): string | null => {
    if (typeof document === 'undefined') {
      return null;
    }

    const cookie: string | undefined = document.cookie
      .split('; ')
      .find((value: string): boolean => value.startsWith('XSRF-TOKEN='));

    if (!cookie) {
      return null;
    }

    try {
      return decodeURIComponent(cookie.slice('XSRF-TOKEN='.length));
    } catch {
      return null;
    }
  };

  const xsrfHeaders = (): Record<string, string> => {
    const token: string | null = xsrfToken();

    return token ? { 'X-XSRF-TOKEN': token } : {};
  };

  const appendFormData = (formData: FormData, name: string, value: FormFieldSerializable): void => {
    if (value === null || typeof value === 'undefined') {
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item: FormFieldSerializable, index: number): void => appendFormData(formData, `${name}[${index}]`, item));
      return;
    }

    if (typeof value === 'object') {
      Object.entries(value as Record<string, FormFieldSerializable>).forEach(([key, item]: [string, FormFieldSerializable]): void =>
        appendFormData(formData, `${name}[${key}]`, item),
      );
      return;
    }

    formData.append(name, String(value));
  };

  const exportFormData = (payload: ExportRequestPayload): FormData => {
    const formData: FormData = new FormData();

    Object.entries(payload).forEach(([key, value]: [string, FormFieldSerializable]): void => appendFormData(formData, key, value));

    return formData;
  };

  const filenameFromResponse = (response: Response, fallback: string): string => {
    const disposition: string | null = response.headers.get('content-disposition');
    const match: RegExpMatchArray | null = disposition?.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i) ?? null;

    return match?.[1] ? decodeURIComponent(match[1]) : fallback;
  };

  const downloadBlob = (blob: Blob, filename: string): void => {
    const url: string = URL.createObjectURL(blob);
    const link: HTMLAnchorElement = document.createElement('a');

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const exportAlertPayloadFromPage = (page: Page<ExportPageProps>): ExportAlertPayload | null =>
    page.props.flash?.table_export_dialog
    ?? page.props.flash?.table_export
    ?? page.props.table_export_dialog
    ?? page.props.table_export
    ?? null;

  let {
    exports: exportsProp,
    selectedKeys = [],
    state: exportState = {},
    onExecuted,
  }: TableExportsProps = $props();

  const tableConfig = $derived(useTableConfiguration());
  const currentTable = $derived(useTableContext());

  let loadingExport = $state<string | null>(null);
  let exportAlertOpen = $state(false);
  let exportAlertTitle = $state('');
  let exportAlertMessage = $state('');

  const visibleExports = $derived(exportsProp.filter((exportAction: TableExport): boolean => !exportAction.hidden));

  const exportEndpoint = (exportAction: TableExport): string | null => {
    if (exportAction.endpoint) {
      return exportAction.endpoint;
    }

    return typeof currentTable?.meta.exportEndpoint === 'string' ? currentTable.meta.exportEndpoint : null;
  };

  const exportPayload = (table: TableDefinition, exportAction: TableExport): ExportRequestPayload => ({
    table: table.meta.table,
    export: exportAction.key,
    keys: selectedKeys,
    state: exportState,
    data: exportAction.data ?? {},
  });

  const showExportAlert = (payload: ExportAlertPayload | null = null): void => {
    exportAlertTitle =
      typeof payload?.title === 'string' && payload.title.trim() !== ''
        ? payload.title
        : tableConfig.labels.exportStarted;
    exportAlertMessage =
      typeof payload?.message === 'string' && payload.message.trim() !== ''
        ? payload.message
        : tableConfig.labels.exportProcessing;
    exportAlertOpen = true;
  };

  const shouldShowProcessingAlert = (exportAction: TableExport): boolean =>
    Boolean(exportAction.queued) || exportAction.asDownload === false;

  const isDisabled = (exportAction: TableExport): boolean =>
    Boolean(exportAction.disabled)
    || loadingExport === exportAction.key
    || (Boolean(exportAction.limitToSelectedRows) && selectedKeys.length === 0);

  const submitDownload = async (exportAction: TableExport): Promise<void> => {
    if (typeof document === 'undefined' || !currentTable) {
      return;
    }

    const endpoint: string | null = exportEndpoint(exportAction);

    if (!endpoint) {
      return;
    }

    loadingExport = exportAction.key;

    try {
      const response: Response = await fetch(endpoint, {
        method: 'POST',
        body: exportFormData(exportPayload(currentTable, exportAction)),
        credentials: 'same-origin',
        headers: xsrfHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Export failed with status ${response.status}.`);
      }

      downloadBlob(await response.blob(), filenameFromResponse(response, `${exportAction.key}.xlsx`));
      onExecuted?.({ export: exportAction });
    } finally {
      loadingExport = null;
    }
  };

  const execute = (exportAction: TableExport): void => {
    const table: TableDefinition | null = currentTable;

    if (isDisabled(exportAction) || !table) {
      return;
    }

    if (exportAction.asDownload) {
      void submitDownload(exportAction);
      return;
    }

    const endpoint: string | null = exportEndpoint(exportAction);

    if (!endpoint) {
      onExecuted?.({ export: exportAction });
      return;
    }

    loadingExport = exportAction.key;
    router.visit(endpoint, {
      method: 'post',
      data: exportPayload(table, exportAction) as RequestPayload,
      preserveScroll: true,
      preserveState: shouldShowProcessingAlert(exportAction),
      onSuccess: (page): void => {
        if (shouldShowProcessingAlert(exportAction)) {
          showExportAlert(exportAlertPayloadFromPage(page as Page<ExportPageProps>));
        }
      },
      onFinish: (): void => {
        loadingExport = null;
        onExecuted?.({ export: exportAction });
      },
    });
  };
</script>

{#if visibleExports.length > 0}
  <CommonDropdown align="end" width={176} ariaLabel={tableConfig.labels.exports}>
    {#snippet renderTrigger({ toggle })}
      <CommonButton
        type="button"
        variant="outline"
        leadingIcon={tableConfig.icons.export ? 'export' : undefined}
        onclick={(e) => {
          e.stopPropagation();
          toggle();
        }}
      >
        {tableConfig.labels.export}
      </CommonButton>
    {/snippet}

    {#snippet children({ close })}
      {#each visibleExports as exportAction (exportAction.key)}
        <CommonButton
          type="button"
          role="menuitem"
          size="sm"
          color="slate"
          disabled={isDisabled(exportAction)}
          class={tableConfig.classes.exportMenuItem}
          variant="ghost"
          loading={loadingExport === exportAction.key}
          leadingIcon="export"
          onclick={() => {
            close();
            execute(exportAction);
          }}
        >
          <span>{exportAction.label}</span>
        </CommonButton>
      {/each}
    {/snippet}
  </CommonDropdown>
{/if}

<CommonAlert
  bind:open={exportAlertOpen}
  title={exportAlertTitle || tableConfig.labels.exportStarted}
  message={exportAlertMessage || tableConfig.labels.exportProcessing}
  buttonLabel={tableConfig.labels.ok}
/>

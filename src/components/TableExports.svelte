<script module lang="ts">
  import type { TableExport, TableRowKey, TableState } from '../types/table.js';

  type ExportAlertPayload = { title?: string | null; message?: string | null };

  export interface ExportPageProps {
    flash?: {
      table_export_dialog?: ExportAlertPayload;
      table_export?: ExportAlertPayload;
    };
    table_export_dialog?: ExportAlertPayload;
    table_export?: ExportAlertPayload;
    [key: string]: unknown;
  }

  export interface ExportInertiaPage<TProps = ExportPageProps> {
    props: TProps;
  }

  export type ExportExecutionPayload = {
    export: TableExport;
    response?: Response | ExportInertiaPage | null;
  };
  export type ExportErrorPayload = { export: TableExport; message: string };

  export interface TableExportsProps {
    exports: TableExport[];
    selectedKeys?: TableRowKey[];
    state?: TableState;
    onExecuted?: (payload: ExportExecutionPayload) => void;
    onError?: (payload: ExportErrorPayload) => void;
  }
</script>

<script lang="ts">
  import { router } from '@inertiajs/svelte';
  import type { TableDefinition, TableMeta, TableMetaValue } from '../types/table.js';
  import { useTableContextStore } from '../hooks/useTableContext.svelte.js';
  import { xsrfHeaders } from '../helpers/requestHeaders.js';
  import { sameOriginUrl } from '../helpers/safeUrl.js';
  import CommonButton from './Common/CommonButton.svelte';
  import CommonDropdown from './Common/CommonDropdown.svelte';
  import CommonAlert from './Common/CommonAlert.svelte';
  import { useTableConfiguration } from '../config/tableConfig.svelte.js';

  type ExportRequestPayload = {
    table: TableMetaValue;
    export: string;
    keys: TableRowKey[];
    state: TableState;
    data: NonNullable<TableExport['data']>;
  };
  type FormFieldSerializable =
    TableMetaValue | TableState | TableRowKey[] | TableMeta | NonNullable<TableExport['data']>;

  const appendFormData = (formData: FormData, name: string, value: FormFieldSerializable): void => {
    if (value === null || typeof value === 'undefined') {
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item: FormFieldSerializable, index: number): void =>
        appendFormData(formData, `${name}[${index}]`, item),
      );
      return;
    }

    if (typeof value === 'object') {
      Object.entries(value as Record<string, FormFieldSerializable>).forEach(
        ([key, item]: [string, FormFieldSerializable]): void =>
          appendFormData(formData, `${name}[${key}]`, item),
      );
      return;
    }

    formData.append(name, String(value));
  };

  const exportFormData = (payload: ExportRequestPayload): FormData => {
    const formData: FormData = new FormData();

    Object.entries(payload).forEach(([key, value]: [string, FormFieldSerializable]): void =>
      appendFormData(formData, key, value),
    );

    return formData;
  };

  const filenameFromResponse = (response: Response, fallback: string): string => {
    const disposition: string | null = response.headers.get('content-disposition');
    const match: RegExpMatchArray | null =
      disposition?.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i) ?? null;

    if (!match?.[1]) {
      return fallback;
    }

    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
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

  const exportAlertPayloadFromPage = (page: ExportInertiaPage): ExportAlertPayload | null =>
    page.props.flash?.table_export_dialog ??
    page.props.flash?.table_export ??
    page.props.table_export_dialog ??
    page.props.table_export ??
    null;

  let {
    exports: exportsProp,
    selectedKeys = [],
    state: exportState = {},
    onExecuted,
    onError,
  }: TableExportsProps = $props();

  const tableConfig = $derived(useTableConfiguration());
  // Read context synchronously during component init so Svelte 5.0 can resolve it.
  const currentTableStore = useTableContextStore();
  const currentTable = $derived(currentTableStore ? currentTableStore.value : null);

  let loadingExport = $state<string | null>(null);
  let exportAlertFailed = $state(false);
  let exportAlertOpen = $state(false);
  let exportAlertTitle = $state('');
  let exportAlertMessage = $state('');

  const visibleExports = $derived(
    exportsProp.filter((exportAction: TableExport): boolean => !exportAction.hidden),
  );

  const exportEndpoint = (exportAction: TableExport): string | null => {
    if (exportAction.endpoint) {
      return exportAction.endpoint;
    }

    return typeof currentTable?.meta.exportEndpoint === 'string'
      ? currentTable.meta.exportEndpoint
      : null;
  };

  const exportPayload = (
    table: TableDefinition,
    exportAction: TableExport,
  ): ExportRequestPayload => ({
    table: table.meta.table,
    export: exportAction.key,
    keys: selectedKeys,
    state: exportState,
    data: exportAction.data ?? {},
  });

  const showExportAlert = (payload: ExportAlertPayload | null = null): void => {
    exportAlertFailed = false;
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

  const showExportError = (message: string): void => {
    exportAlertFailed = true;
    exportAlertTitle = tableConfig.labels.exportFailed;
    exportAlertMessage = message;
    exportAlertOpen = true;
  };

  const shouldShowProcessingAlert = (exportAction: TableExport): boolean =>
    Boolean(exportAction.queued) || exportAction.asDownload === false;

  const isDisabled = (exportAction: TableExport): boolean =>
    Boolean(exportAction.disabled) ||
    loadingExport === exportAction.key ||
    (Boolean(exportAction.limitToSelectedRows) && selectedKeys.length === 0);

  const submitDownload = async (exportAction: TableExport): Promise<void> => {
    if (typeof document === 'undefined' || !currentTable) {
      return;
    }

    const rawEndpoint: string | null = exportEndpoint(exportAction);

    if (!rawEndpoint) {
      return;
    }

    const endpoint = sameOriginUrl(rawEndpoint);
    if (!endpoint) {
      const message = tableConfig.labels.exportFailed;
      showExportError(message);
      onError?.({ export: exportAction, message });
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

      downloadBlob(
        await response.blob(),
        filenameFromResponse(response, `${exportAction.key}.xlsx`),
      );
      onExecuted?.({ export: exportAction });
    } catch (error) {
      const message = error instanceof Error ? error.message : tableConfig.labels.exportFailed;
      showExportError(message);
      onError?.({ export: exportAction, message });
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

    const rawEndpoint: string | null = exportEndpoint(exportAction);

    if (!rawEndpoint) {
      onExecuted?.({ export: exportAction });
      return;
    }

    const endpoint = sameOriginUrl(rawEndpoint);
    if (!endpoint) {
      const message = tableConfig.labels.exportFailed;
      showExportError(message);
      onError?.({ export: exportAction, message });
      return;
    }

    loadingExport = exportAction.key;
    router.visit(endpoint, {
      method: 'post',
      data: exportPayload(table, exportAction) as unknown as Parameters<
        typeof router.visit
      >[1] extends { data?: infer D }
        ? D
        : never,
      preserveScroll: true,
      preserveState: shouldShowProcessingAlert(exportAction),
      onSuccess: (page): void => {
        onExecuted?.({ export: exportAction });
        if (shouldShowProcessingAlert(exportAction)) {
          showExportAlert(exportAlertPayloadFromPage(page as unknown as ExportInertiaPage));
        }
      },
      onError: (errors: Record<string, string | string[]>): void => {
        const first = Object.values(errors)[0];
        const message = Array.isArray(first)
          ? String(first[0] ?? tableConfig.labels.exportFailed)
          : (first ?? tableConfig.labels.exportFailed);
        showExportError(message);
        onError?.({ export: exportAction, message });
      },
      onFinish: (): void => {
        loadingExport = null;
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
  open={exportAlertOpen}
  onOpenChange={(value) => (exportAlertOpen = value)}
  icon={exportAlertFailed ? 'heroicons:exclamation-circle' : 'heroicons:check-circle'}
  title={exportAlertTitle || tableConfig.labels.exportStarted}
  message={exportAlertMessage || tableConfig.labels.exportProcessing}
  buttonLabel={tableConfig.labels.ok}
/>

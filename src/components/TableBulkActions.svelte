<script module lang="ts">
  import type { CustomActionHandler } from '../hooks/useActions.svelte';
  import type { TableAction, TableDefinition, TableMetaValue, TableRow, TableRowKey } from '../types/table';

  export type BulkActionExecutionPayload = { action: TableAction; response?: TableMetaValue };
  type SelectionMode = 'page' | 'all';

  export type TableBulkActionsProps = {
    actions: TableAction[];
    table: TableDefinition;
    row?: TableRow;
    selectedKeys?: TableRowKey[];
    selectionMode?: SelectionMode;
    dropdown?: boolean;
    onCustomAction?: CustomActionHandler;
    onExecuted?: (payload: BulkActionExecutionPayload) => void;
  };
</script>

<script lang="ts">
  import { router } from '@inertiajs/svelte';
  import { dispatchCustomAction, useCustomActionHandler } from '../hooks/useTableContext.svelte';
  import { visitUrl } from '../helpers/visitUrl';
  import { openExternalUrl, safeNavigationUrl, sameOriginUrl } from '../helpers/safeUrl';
  import CommonButton from './Common/CommonButton.svelte';
  import TableActionConfirmDialog, { type TableActionConfirmDialogRef } from './TableActionConfirmDialog.svelte';
  import CommonDropdown from './Common/CommonDropdown.svelte';
  import { useTableConfiguration } from '../config/tableConfig.svelte';

  let {
    actions,
    table,
    row,
    selectedKeys = [],
    selectionMode = 'page',
    dropdown: _dropdown = true,
    onCustomAction,
    onExecuted,
  }: TableBulkActionsProps = $props();

  const customActionHandler = useCustomActionHandler();
  const tableConfig = $derived(useTableConfiguration());

  let loadingAction = $state<string | null>(null);
  let actionConfirmDialogRef = $state<TableActionConfirmDialogRef | null>(null);

  const setLoadingAction = (updater: string | null | ((prev: string | null) => string | null)): void => {
    loadingAction = typeof updater === 'function' ? updater(loadingAction) : updater;
  };

  const visibleActions = $derived(actions.filter((action: TableAction): boolean => !action.hidden));

  const actionText = (action: TableAction): string => action.label || action.tooltip || action.key;
  const actionUrl = (action: TableAction): string | null => safeNavigationUrl(action.url?.url);
  const isDisabled = (action: TableAction): boolean =>
    Boolean(action.disabled) || selectedKeys.length === 0 || loadingAction === action.key;

  const keyForRow = (): TableRowKey | null => {
    const key: string | null = table.rowSelectionKey;

    if (!key || !row) {
      return null;
    }

    const value = row[key];

    return typeof value === 'string' || typeof value === 'number' ? value : null;
  };

  const performAction = (action: TableAction): void => {
    if (action.url?.url) {
      const url = actionUrl(action);
      if (!url) return;
      if (action.url.target) {
        openExternalUrl(url, action.url.target);
        onExecuted?.({ action });
        return;
      }

      visitUrl(url, {
        method: action.url.method ?? 'get',
        preserveScroll: action.url.preserveScroll ?? false,
        preserveState: action.url.preserveState ?? false,
      });
      return;
    }

    if (!action.endpoint || action.type === 'custom') {
      const keys = row
        ? [keyForRow()].filter((key): key is TableRowKey => key !== null)
        : selectedKeys;

      dispatchCustomAction({
        action,
        keys,
        setLoadingAction,
        hasChildListener: Boolean(onCustomAction),
        onCustomAction,
        parentHandler: customActionHandler,
        context: { selectionMode },
        onExecuted,
      });

      return;
    }

    const keys: TableRowKey[] = row
      ? [keyForRow()].filter((key): key is TableRowKey => key !== null)
      : selectedKeys;

    const endpoint = sameOriginUrl(action.endpoint);
    if (!endpoint) return;

    loadingAction = action.key;
    router.visit(endpoint, {
      method: 'post',
      data: {
        table: table.meta.table,
        action: action.key,
        keys,
        selectionMode,
        data: action.data ?? {},
      },
      preserveScroll: true,
      preserveState: false,
      onFinish: (): void => {
        loadingAction = null;
        onExecuted?.({ action });
      },
    });
  };

  const execute = (action: TableAction, event: MouseEvent): void => {
    event.stopPropagation();

    if (isDisabled(action)) {
      event.preventDefault();
      return;
    }

    event.preventDefault();

    if (actionConfirmDialogRef?.confirm(action, performAction)) {
      return;
    }

    performAction(action);
  };
</script>

{#if visibleActions.length > 0}
  <CommonDropdown align="end" ariaLabel={tableConfig.labels.actions}>
    {#snippet renderTrigger({ toggle })}
      <CommonButton
        type="button"
        variant="outline"
        trailingIcon="actions"
        onclick={(e) => {
          e.stopPropagation();
          toggle();
        }}
      >
        {tableConfig.labels.actions}
      </CommonButton>
    {/snippet}

    {#snippet children({ close })}
      {#each visibleActions as action (action.key)}
        <CommonButton
          as={action.url?.url ? 'a' : 'button'}
          type={action.url?.url ? undefined : 'button'}
          size="sm"
          role="menuitem"
          href={actionUrl(action) ?? undefined}
          target={action.url?.target ?? undefined}
          rel={action.url?.target === '_blank' ? 'noopener noreferrer' : undefined}
          download={action.url?.download ? '' : undefined}
          aria-disabled={isDisabled(action) ? 'true' : undefined}
          disabled={isDisabled(action)}
          class={[
            tableConfig.classes.actionMenuItem,
            'w-full flex items-center justify-start gap-2 px-2 text-left',
          ].join(' ')}
          variant="ghost"
          leadingIcon={action.icon ? action.icon : undefined}
          loading={loadingAction === action.key}
          onclick={(event) => {
            close();
            execute(action, event);
          }}
        >
          <span>{loadingAction === action.key ? tableConfig.labels.working : actionText(action)}</span>
        </CommonButton>
      {/each}
    {/snippet}
  </CommonDropdown>
{/if}

<TableActionConfirmDialog bind:this={actionConfirmDialogRef} />

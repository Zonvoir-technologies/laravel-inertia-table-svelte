<script module lang="ts">
  import type { CustomActionHandler } from '../hooks/useActions.svelte.js';
  import type {
    TableAction,
    TableDefinition,
    TableMetaValue,
    TableRow,
    TableRowKey,
  } from '../types/table.js';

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
  import { useCustomActionHandler } from '../hooks/useTableContext.svelte.js';
  import { runActionClick } from '../hooks/actionRunner.js';
  import { safeNavigationUrl } from '../helpers/safeUrl.js';
  import CommonButton from './Common/CommonButton.svelte';
  import TableActionConfirmDialog, {
    type TableActionConfirmDialogRef,
  } from './TableActionConfirmDialog.svelte';
  import CommonDropdown from './Common/CommonDropdown.svelte';
  import { useTableConfiguration } from '../config/tableConfig.svelte.js';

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

  const setLoadingAction = (
    updater: string | null | ((prev: string | null) => string | null),
  ): void => {
    loadingAction = typeof updater === 'function' ? updater(loadingAction) : updater;
  };

  const visibleActions = $derived(actions.filter((action: TableAction): boolean => !action.hidden));

  const actionText = (action: TableAction): string => action.label || action.tooltip || action.key;
  const actionUrl = (action: TableAction): string | null => safeNavigationUrl(action.url?.url);
  const isDisabled = (action: TableAction): boolean =>
    Boolean(action.disabled) || selectedKeys.length === 0 || loadingAction === action.key;

  const execute = (action: TableAction, event: MouseEvent): void =>
    runActionClick(action, event, {
      table: table,
      row,
      selectedKeys,
      selectionMode,
      setLoadingAction,
      onExecuted,
      onCustomAction,
      customActionHandler,
      actionConfirmDialogRef,
      isDisabled,
    });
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
          <span
            >{loadingAction === action.key ? tableConfig.labels.working : actionText(action)}</span
          >
        </CommonButton>
      {/each}
    {/snippet}
  </CommonDropdown>
{/if}

<TableActionConfirmDialog bind:this={actionConfirmDialogRef} />

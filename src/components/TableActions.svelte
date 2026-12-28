<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { CustomActionContext, CustomActionHandler } from '../hooks/useActions.svelte.js';
  import type { TableAction, TableDefinition, TableMetaValue, TableRow, TableRowKey } from '../types/table.js';

  export type ActionExecutionPayload = { action: TableAction; response?: TableMetaValue };
  type SelectionMode = 'page' | 'all';

  export type TableActionsProps = {
    actions: TableAction[];
    table?: TableDefinition;
    row?: TableRow;
    selectedKeys?: TableRowKey[];
    selectionMode?: SelectionMode;
    dropdown?: boolean;
    triggerDataTest?: string;
    scrollLockSelector?: string;
    renderAfter?: Snippet<[{ close: () => void }]>;
    onCustomAction?: CustomActionHandler;
    onExecuted?: (payload: ActionExecutionPayload) => void;
  };

  export type { CustomActionContext };
</script>

<script lang="ts">
  import { dispatchCustomAction, useCustomActionHandler, useTableContextStore } from '../hooks/useTableContext.svelte.js';
  import { executeTableAction, usesBrowserNavigation } from '../hooks/useActions.svelte.js';
  import type { ButtonVariants } from '../types/table.js';
  import { safeNavigationUrl } from '../helpers/safeUrl.js';
  import CommonButton from './Common/CommonButton.svelte';
  import TableActionConfirmDialog, { type TableActionConfirmDialogRef } from './TableActionConfirmDialog.svelte';
  import CommonDropdown from './Common/CommonDropdown.svelte';
  import CommonTooltip from './Common/CommonTooltip.svelte';
  import CommonIcon from './Common/CommonIcon.svelte';
  import { useTableConfiguration } from '../config/tableConfig.svelte.js';

  let {
    actions,
    table: tableProp,
    row,
    selectedKeys = [],
    selectionMode = 'page',
    dropdown = false,
    triggerDataTest,
    scrollLockSelector,
    renderAfter,
    onCustomAction,
    onExecuted,
  }: TableActionsProps = $props();

  const customActionHandler = useCustomActionHandler();
  // Read context synchronously during component init so Svelte 5.0 can resolve it.
  const injectedTableStore = useTableContextStore();
  const injectedTable = $derived(injectedTableStore ? injectedTableStore.value : null);
  const tableConfig = $derived(useTableConfiguration());

  let loadingAction = $state<string | null>(null);
  let actionConfirmDialogRef = $state<TableActionConfirmDialogRef | null>(null);

  const setLoadingAction = (updater: string | null | ((prev: string | null) => string | null)): void => {
    loadingAction = typeof updater === 'function' ? updater(loadingAction) : updater;
  };

  const currentTable = $derived(tableProp ?? injectedTable ?? null);
  const visibleActions = $derived(actions.filter((action: TableAction): boolean => !action.hidden));

  const actionText = (action: TableAction): string => action.label || action.tooltip || action.key;
  const showsButtonLabel = (action: TableAction): boolean => action.showLabel !== false && Boolean(action.label);
  const actionUrl = (action: TableAction): string | null => safeNavigationUrl(action.url?.url);
  const isDisabled = (action: TableAction): boolean =>
    Boolean(action.disabled) ||
    loadingAction === action.key ||
    Boolean(action.endpoint && action.type !== 'custom' && !currentTable);

  const buttonVariant = (action: TableAction): ButtonVariants => {
    if (action.variant) {
      return action.variant as ButtonVariants;
    }

    return action.url?.url ? 'link' : 'solid';
  };

  const keyForRow = (): TableRowKey | null => {
    const key: string | null | undefined = currentTable?.rowSelectionKey;

    if (!key || !row) {
      return null;
    }

    const value = row[key];

    return typeof value === 'string' || typeof value === 'number' ? value : null;
  };

  const performAction = (action: TableAction): void => {
    const keys: TableRowKey[] = row
      ? [keyForRow()].filter((key): key is TableRowKey => key !== null)
      : selectedKeys;

    executeTableAction({
      action,
      table: currentTable,
      keys,
      selectionMode,
      setLoadingAction,
      onExecuted,
      onCustom: (targetAction, targetKeys) =>
        dispatchCustomAction({
          action: targetAction,
          keys: targetKeys,
          setLoadingAction,
          hasChildListener: Boolean(onCustomAction),
          onCustomAction,
          parentHandler: customActionHandler,
          context: { selectionMode },
          onExecuted,
        }),
    });
  };

  const execute = (action: TableAction, event: MouseEvent): void => {
    event.stopPropagation();

    if (isDisabled(action)) {
      event.preventDefault();
      return;
    }

    if (action.url?.url && usesBrowserNavigation(event, action.url)) {
      if (action.url.download && action.confirm && actionConfirmDialogRef?.confirm(action, performAction)) {
        event.preventDefault();
      }
      return;
    }

    event.preventDefault();

    if (actionConfirmDialogRef?.confirm(action, performAction)) {
      return;
    }

    performAction(action);
  };
</script>

{#if dropdown}
  <CommonDropdown
    align="end"
    width={176}
    ariaLabel={tableConfig.labels.rowActions}
    {scrollLockSelector}
  >
    {#snippet renderTrigger({ open, toggle })}
      <CommonButton
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={tableConfig.labels.rowActions}
        leadingIcon="actions"
        data-test={triggerDataTest}
        onclick={(e) => {
          e.stopPropagation();
          toggle();
        }}
      />
    {/snippet}

    {#snippet children({ close })}
      {#each visibleActions as action (action.key)}
        {@const disabled = isDisabled(action)}
        {@const resolvedUrl = actionUrl(action)}
        {@const classes = [
          tableConfig.classes.actionMenuItem,
          disabled ? 'cursor-not-allowed text-slate-300' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        {#if action.url?.url}
          <a
            role="menuitem"
            href={resolvedUrl ?? undefined}
            target={action.url.target ?? undefined}
            rel={action.url.target === '_blank' ? 'noopener noreferrer' : undefined}
            download={action.url.download ? '' : undefined}
            aria-disabled={disabled ? 'true' : undefined}
            class={classes}
            onclick={(event) => {
              close();
              execute(action, event);
            }}
          >{#if action.icon}<CommonIcon icon={action.icon} class="h-4 w-4" />{/if}<span>{loadingAction === action.key ? tableConfig.labels.working : actionText(action)}</span></a>
        {:else}
          <button
            type="button"
            role="menuitem"
            aria-disabled={disabled ? 'true' : undefined}
            {disabled}
            class={classes}
            onclick={(event) => {
              close();
              execute(action, event);
            }}
          >{#if action.icon}<CommonIcon icon={action.icon} class="h-4 w-4" />{/if}<span>{loadingAction === action.key ? tableConfig.labels.working : actionText(action)}</span></button>
        {/if}
      {/each}
      {@render renderAfter?.({ close })}
    {/snippet}
  </CommonDropdown>
{:else}
  <div class={tableConfig.classes.actions}>
    {#each visibleActions as action (action.key)}
      <CommonTooltip text={action.tooltip || actionText(action)}>
        <CommonButton
          as={action.url?.url ? 'a' : 'button'}
          variant={buttonVariant(action)}
          color={action.variantColor ?? undefined}
          size={action.icon && !showsButtonLabel(action) ? 'icon-sm' : 'sm'}
          disabled={isDisabled(action)}
          class={action.class ?? undefined}
          href={actionUrl(action) ?? undefined}
          target={action.url?.target ?? undefined}
          rel={action.url?.target === '_blank' ? 'noopener noreferrer' : undefined}
          download={action.url?.download ? '' : undefined}
          aria-disabled={action.disabled ? 'true' : undefined}
          aria-label={actionText(action)}
          leadingIcon={action.icon ? action.icon : undefined}
          loading={loadingAction === action.key}
          onclick={(event) => execute(action, event)}
        >{#if showsButtonLabel(action)}<span>{action.label}</span>{/if}</CommonButton>
      </CommonTooltip>
    {/each}
  </div>
{/if}

<TableActionConfirmDialog bind:this={actionConfirmDialogRef} />

import { dispatchCustomAction, type NestedCustomActionHandler } from './useTableContext.svelte.js';
import {
  executeTableAction,
  usesBrowserNavigation,
  canFollowActionLink,
  type CustomActionHandler,
  type ActionSelectionMode,
  type ActionExecutionPayload,
} from './useActions.svelte.js';
import type { TableAction, TableDefinition, TableRow, TableRowKey } from '../types/table.js';
import type { TableActionConfirmDialogRef } from '../components/TableActionConfirmDialog.svelte';

export function runActionClick(
  action: TableAction,
  event: MouseEvent,
  options: {
    table: TableDefinition | null;
    row?: TableRow | null;
    selectedKeys: TableRowKey[];
    selectionMode: ActionSelectionMode;
    setLoadingAction: (value: string | null | ((previous: string | null) => string | null)) => void;
    onExecuted?: (payload: ActionExecutionPayload) => void;
    onCustomAction?: CustomActionHandler;
    customActionHandler: NestedCustomActionHandler | null;
    actionConfirmDialogRef: TableActionConfirmDialogRef | null;
    isDisabled: (action: TableAction) => boolean;
  },
): void {
  const {
    table,
    row,
    selectedKeys,
    selectionMode,
    setLoadingAction,
    onExecuted,
    onCustomAction,
    customActionHandler,
    actionConfirmDialogRef,
    isDisabled,
  } = options;
  event.stopPropagation();
  if (isDisabled(action)) {
    event.preventDefault();
    return;
  }
  if (canFollowActionLink(action) && usesBrowserNavigation(event, action.url)) return;
  event.preventDefault();
  const perform = (action: TableAction): void => {
    const key = table?.rowSelectionKey;
    const value = key && row ? row[key] : null;
    const keys = row
      ? typeof value === 'number' || typeof value === 'string'
        ? [value]
        : []
      : selectedKeys;
    executeTableAction({
      action,
      table,
      keys,
      selectionMode,
      setLoadingAction,
      onExecuted,
      onCustom: (action, keys) =>
        dispatchCustomAction({
          action,
          keys,
          setLoadingAction,
          hasChildListener: Boolean(onCustomAction),
          onCustomAction,
          parentHandler: customActionHandler,
          context: { selectionMode },
          onExecuted,
        }),
    });
  };
  if (!actionConfirmDialogRef?.confirm(action, perform)) perform(action);
}

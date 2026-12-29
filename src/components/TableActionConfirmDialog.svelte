<script module lang="ts">
  import type { TableAction } from '../types/table.js';

  export type ConfirmHandler = (action: TableAction) => void;
  export type TableActionConfirmDialogRef = {
    confirm: (action: TableAction, handler: ConfirmHandler) => boolean;
    open: (action: TableAction, handler: ConfirmHandler) => void;
  };
</script>

<script lang="ts">
  import ConfirmDialog from './ConfirmDialog.svelte';
  import { useTableConfiguration } from '../config/tableConfig.svelte.js';

  type ConfirmConfig = Exclude<TableAction['confirm'], boolean | undefined>;

  const tableConfig = $derived(useTableConfiguration());
  let confirmOpen = $state(false);
  let confirmTitle = $state('');
  let confirmButton = $state('');
  let cancelButton = $state('');
  let confirmMessage = $state('');
  let pendingAction = $state<TableAction | null>(null);
  let pendingConfirmHandler: ConfirmHandler | null = null;

  const configForAction = (action: TableAction): ConfirmConfig => {
    if (action.confirm && action.confirm !== true) {
      return action.confirm;
    }
    return {};
  };

  const clearPending = (): void => {
    pendingAction = null;
    pendingConfirmHandler = null;
  };

  export const open = (action: TableAction, handler: ConfirmHandler): void => {
    const cfg: ConfirmConfig = configForAction(action);
    confirmTitle = cfg.title ?? tableConfig.labels.confirmTitle;
    confirmMessage = cfg.message ?? tableConfig.labels.confirmMessage;
    confirmButton = cfg.confirmButton ?? tableConfig.labels.confirmButton;
    cancelButton = cfg.cancelButton ?? tableConfig.labels.cancelButton;
    pendingAction = action;
    pendingConfirmHandler = handler;
    confirmOpen = true;
  };

  export const confirm = (action: TableAction, handler: ConfirmHandler): boolean => {
    if (!action.confirm) {
      return false;
    }

    open(action, handler);
    return true;
  };

  const onConfirm = (): void => {
    if (pendingAction && pendingConfirmHandler) {
      pendingConfirmHandler(pendingAction);
    }

    clearPending();
  };
</script>

<ConfirmDialog
  open={confirmOpen}
  onOpenChange={(value) => (confirmOpen = value)}
  title={confirmTitle || tableConfig.labels.confirmTitle}
  message={confirmMessage}
  confirmLabel={confirmButton || tableConfig.labels.confirmButton}
  cancelLabel={cancelButton || tableConfig.labels.cancelButton}
  variant={pendingAction?.variant ?? undefined}
  variantColor={pendingAction?.variantColor ?? undefined}
  {onConfirm}
  onCancel={clearPending}
/>

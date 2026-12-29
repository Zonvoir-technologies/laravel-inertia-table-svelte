import { router } from '@inertiajs/svelte';
import { normalizeTable } from '../helpers/normalizeTable.js';
import { isTableDefinition } from '../helpers/isTableDefinition.js';
import { visitUrl } from '../helpers/visitUrl.js';
import { openExternalUrl, safeNavigationUrl, sameOriginUrl } from '../helpers/safeUrl.js';
import type {
  TableAction,
  TableDefinition,
  TableMetaValue,
  TableResource,
  TableRow,
  TableRowKey,
  TableUrl,
} from '../types/table.js';

export const canFollowActionLink = (action: TableAction): boolean =>
  Boolean(action.url?.url && !action.confirm && (action.url.method ?? 'get') === 'get');

export const usesBrowserNavigation = (event: MouseEvent, link?: TableUrl | null): boolean =>
  Boolean(link?.download) || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0;

export type ActionExecutionPayload = { action: TableAction; response?: TableMetaValue };
export type ActionSelectionMode = 'page' | 'all';
export type CustomActionContext = { selectionMode?: ActionSelectionMode };
export type CustomActionHandler = (
  action: TableAction,
  keys: TableRowKey[],
  onFinish: () => void,
  context?: CustomActionContext,
) => void | PromiseLike<void>;

export type LoadingActionSetter = (
  valueOrUpdater: string | null | ((prev: string | null) => string | null),
) => void;

export const performCustomAction = (
  action: TableAction,
  keys: TableRowKey[],
  setLoadingAction: LoadingActionSetter,
  handler?: CustomActionHandler,
  onExecuted?: (payload: ActionExecutionPayload) => void,
  context?: CustomActionContext,
): void => {
  setLoadingAction(action.key);

  let finished = false;

  const onFinish = (): void => {
    if (finished) {
      return;
    }

    finished = true;

    setLoadingAction((prev) => (prev === action.key ? null : prev));

    onExecuted?.({ action });
  };

  try {
    if (handler) {
      const result = handler(action, [...keys], onFinish, context);

      if (result && typeof result.then === 'function') {
        result.then(undefined, onFinish);
      }
    } else {
      onFinish();
    }
  } catch (error) {
    onFinish();
    throw error;
  }
};

export type UseActionsOptions = {
  selectedKeys?: TableRowKey[];
  selectionMode?: ActionSelectionMode;
  onCustomAction?: CustomActionHandler;
  onExecuted?: (payload: ActionExecutionPayload) => void;
};

export type UseActionsApi = {
  readonly selectedItems: TableRowKey[];
  readonly loadingAction: string | null;
  readonly isPerformingAction: boolean;
  readonly allItemsAreSelected: boolean;
  toggleItem: (key: TableRowKey | '*') => void;
  clearSelection: () => void;
  performAction: (
    action: TableAction,
    keys?: TableRowKey[],
    selectionMode?: ActionSelectionMode,
  ) => void;
};

const normalizeCurrentTable = <T extends TableRow>(
  table: TableResource<T> | TableDefinition<T> | undefined,
): TableDefinition<T> | null => {
  if (!table) {
    return null;
  }

  return isTableDefinition(table) ? table : normalizeTable(table);
};

const rowKey = <T extends TableRow>(table: TableDefinition<T>, row: T): TableRowKey | null => {
  const key: string | null = table.rowSelectionKey;

  if (!key) {
    return null;
  }

  const value = row[key];

  return typeof value === 'string' || typeof value === 'number' ? value : null;
};

export const triggerDownload = (url: string): void => {
  if (typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = url;
  link.download = '';
  document.body.appendChild(link);
  link.click();
  link.remove();
};

export type ExecuteTableActionParams = {
  action: TableAction;
  table: TableDefinition | null;
  keys: TableRowKey[];
  selectionMode: ActionSelectionMode;
  setLoadingAction: LoadingActionSetter;
  onCustom: (action: TableAction, keys: TableRowKey[]) => void;
  onExecuted?: (payload: ActionExecutionPayload) => void;
};

export const executeTableAction = ({
  action,
  table,
  keys,
  selectionMode,
  setLoadingAction,
  onCustom,
  onExecuted,
}: ExecuteTableActionParams): void => {
  if (action.disabled) {
    return;
  }

  if (action.url?.url) {
    const url = safeNavigationUrl(action.url.url);
    if (!url) return;
    if (action.url.download && (action.url.method ?? 'get') === 'get') {
      triggerDownload(url);
      onExecuted?.({ action });
      return;
    }
    if (action.url.target && (action.url.method ?? 'get') === 'get') {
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
    onCustom(action, keys);
    return;
  }

  if (!table) {
    return;
  }

  const endpoint = sameOriginUrl(action.endpoint);
  if (!endpoint) return;

  setLoadingAction(action.key);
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
      setLoadingAction((prev) => (prev === action.key ? null : prev));
      onExecuted?.({ action });
    },
  });
};

export function useActions<T extends TableRow = TableRow>(
  table:
    | TableResource<T>
    | TableDefinition<T>
    | undefined
    | (() => TableResource<T> | TableDefinition<T> | undefined),
  options: UseActionsOptions | (() => UseActionsOptions) = {},
): UseActionsApi {
  const getTable = () => (typeof table === 'function' ? table() : table);
  const getOptions = () => (typeof options === 'function' ? options() : options);

  let selectedItems = $state<TableRowKey[]>([]);
  let loadingAction = $state<string | null>(null);

  const setLoadingAction: LoadingActionSetter = (valueOrUpdater) => {
    loadingAction =
      typeof valueOrUpdater === 'function' ? valueOrUpdater(loadingAction) : valueOrUpdater;
  };

  const currentTable = $derived(normalizeCurrentTable(getTable()));

  const selectableKeys = $derived.by<TableRowKey[]>(() => {
    if (!currentTable) {
      return [];
    }

    return currentTable.rows
      .filter((row: T): boolean => row._selectable !== false)
      .map((row: T): TableRowKey | null => rowKey(currentTable, row))
      .filter((key): key is TableRowKey => key !== null);
  });

  const activeSelectedKeys = $derived(getOptions().selectedKeys ?? selectedItems);

  const allItemsAreSelected = $derived(
    selectableKeys.length > 0 &&
      selectableKeys.every((key: TableRowKey): boolean => activeSelectedKeys.includes(key)),
  );

  const toggleItem = (key: TableRowKey | '*'): void => {
    if (getOptions().selectedKeys) {
      return;
    }

    if (key === '*') {
      const allSelected =
        selectableKeys.length > 0 && selectableKeys.every((k) => selectedItems.includes(k));
      selectedItems = allSelected ? [] : [...selectableKeys];
      return;
    }

    selectedItems = selectedItems.includes(key)
      ? selectedItems.filter((selectedKey: TableRowKey): boolean => selectedKey !== key)
      : [...selectedItems, key];
  };

  const clearSelection = (): void => {
    if (!getOptions().selectedKeys) {
      selectedItems = [];
    }
  };

  const performAction = (
    action: TableAction,
    keys?: TableRowKey[],
    selectionMode?: ActionSelectionMode,
  ): void => {
    const currentOptions = getOptions();
    const resolvedKeys =
      keys ?? (currentOptions.selectedKeys ? [...currentOptions.selectedKeys] : [...selectedItems]);
    const resolvedMode = selectionMode ?? currentOptions.selectionMode ?? 'page';

    executeTableAction({
      action,
      table: currentTable,
      keys: resolvedKeys,
      selectionMode: resolvedMode,
      setLoadingAction,
      onExecuted: currentOptions.onExecuted,
      onCustom: (targetAction, targetKeys) =>
        performCustomAction(
          targetAction,
          targetKeys,
          setLoadingAction,
          currentOptions.onCustomAction,
          currentOptions.onExecuted,
          { selectionMode: resolvedMode },
        ),
    });
  };

  const isPerformingAction = $derived(loadingAction !== null);

  return {
    get selectedItems() {
      return selectedItems;
    },
    get loadingAction() {
      return loadingAction;
    },
    get isPerformingAction() {
      return isPerformingAction;
    },
    get allItemsAreSelected() {
      return allItemsAreSelected;
    },
    toggleItem,
    clearSelection,
    performAction,
  };
}

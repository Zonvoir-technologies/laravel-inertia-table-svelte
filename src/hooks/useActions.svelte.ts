import { router } from '@inertiajs/svelte';
import { normalizeTable } from '../helpers/normalizeTable';
import { visitUrl } from '../helpers/visitUrl';
import { openExternalUrl, safeNavigationUrl, sameOriginUrl } from '../helpers/safeUrl';
import type { TableAction, TableDefinition, TableMetaValue, TableResource, TableRow, TableRowKey } from '../types/table';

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
  performAction: (action: TableAction, keys?: TableRowKey[], selectionMode?: ActionSelectionMode) => void;
};

const isTableDefinition = <T extends TableRow>(
  table: TableResource<T> | TableDefinition<T> | undefined,
): table is TableDefinition<T> => {
  return (
    Boolean(table) &&
    Array.isArray((table as TableDefinition<T>).rows) &&
    Array.isArray((table as TableDefinition<T>).columns) &&
    typeof (table as TableDefinition<T>).pagination === 'object' &&
    typeof (table as TableDefinition<T>).sorting === 'object'
  );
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

export function useActions<T extends TableRow = TableRow>(
  table: TableResource<T> | TableDefinition<T> | undefined | (() => TableResource<T> | TableDefinition<T> | undefined),
  options: UseActionsOptions | (() => UseActionsOptions) = {},
): UseActionsApi {
  const getTable = () => (typeof table === 'function' ? table() : table);
  const getOptions = () => (typeof options === 'function' ? options() : options);

  let selectedItems = $state<TableRowKey[]>([]);
  let loadingAction = $state<string | null>(null);

  const setLoadingAction: LoadingActionSetter = (valueOrUpdater) => {
    loadingAction = typeof valueOrUpdater === 'function' ? valueOrUpdater(loadingAction) : valueOrUpdater;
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
    selectableKeys.length > 0 && selectableKeys.every((key: TableRowKey): boolean => activeSelectedKeys.includes(key)),
  );

  const toggleItem = (key: TableRowKey | '*'): void => {
    if (getOptions().selectedKeys) {
      return;
    }

    if (key === '*') {
      const allSelected = selectableKeys.length > 0 && selectableKeys.every((k) => selectedItems.includes(k));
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
    const resolvedKeys = keys ?? (currentOptions.selectedKeys ? [...currentOptions.selectedKeys] : [...selectedItems]);
    const resolvedMode = selectionMode ?? currentOptions.selectionMode ?? 'page';

    if (action.url?.url) {
      const url = safeNavigationUrl(action.url.url);
      if (!url) return;
      if (action.url.target) {
        openExternalUrl(url, action.url.target);
        currentOptions.onExecuted?.({ action });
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
      performCustomAction(
        action,
        resolvedKeys,
        setLoadingAction,
        currentOptions.onCustomAction,
        currentOptions.onExecuted,
        { selectionMode: resolvedMode },
      );
      return;
    }

    if (!currentTable) {
      return;
    }

    const endpoint = sameOriginUrl(action.endpoint);
    if (!endpoint) return;

    loadingAction = action.key;
    router.visit(endpoint, {
      method: 'post',
      data: {
        table: currentTable.meta.table,
        action: action.key,
        keys: resolvedKeys,
        selectionMode: resolvedMode,
        data: action.data ?? {},
      },
      preserveScroll: true,
      preserveState: false,
      onFinish: (): void => {
        loadingAction = null;
        currentOptions.onExecuted?.({ action });
      },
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

import { getContext, setContext, type Component, type Snippet } from 'svelte';
import {
  performCustomAction,
  type ActionExecutionPayload,
  type CustomActionContext,
  type CustomActionHandler,
  type LoadingActionSetter,
} from './useActions.svelte.js';
import type { TableAction, TableDefinition, TableRow, TableRowKey } from '../types/table.js';
import type {
  FilterComponentProps,
  FilterDefinition,
  FilterDraftState,
  FilterValue,
  TableFilterSource,
} from './useTableFilters.svelte.js';

type TableContextValue = TableDefinition;

const TABLE_CONTEXT_KEY = Symbol('zonvoir-table-context');
const CUSTOM_ACTION_CONTEXT_KEY = Symbol('zonvoir-custom-action-context');
const FILTER_SLOTS_CONTEXT_KEY = Symbol('zonvoir-filter-slots-context');
const CUSTOM_FILTER_COMPONENTS_CONTEXT_KEY = Symbol('zonvoir-custom-filter-components-context');

export function provideTableContext<T extends TableRow>(table: () => TableDefinition<T>): void {
  setContext(TABLE_CONTEXT_KEY, {
    get value(): TableDefinition {
      return table() as TableDefinition;
    },
  });
}

export type TableContextStore = { readonly value: TableContextValue };

export const useTableContextStore = (): TableContextStore | null => {
  try {
    return getContext<TableContextStore | undefined>(TABLE_CONTEXT_KEY) ?? null;
  } catch {
    return null;
  }
};

export const useTableContext = (): TableContextValue | null => {
  const store = useTableContextStore();
  return store ? store.value : null;
};

export type NestedCustomActionHandler = (
  action: TableAction,
  keys: TableRowKey[],
  onFinish: () => void,
  context?: CustomActionContext,
  hasChildListener?: boolean,
) => void | PromiseLike<void>;

export function provideCustomActionHandler(handler: () => NestedCustomActionHandler): void {
  setContext(CUSTOM_ACTION_CONTEXT_KEY, {
    get value(): NestedCustomActionHandler {
      return handler();
    },
  });
}

export const useCustomActionHandler = (): NestedCustomActionHandler | null => {
  try {
    const store = getContext<{ readonly value: NestedCustomActionHandler } | undefined>(
      CUSTOM_ACTION_CONTEXT_KEY,
    );
    return store ? store.value : null;
  } catch {
    return null;
  }
};

export type CustomFilterSlotProps = {
  filter: FilterDefinition;
  value: FilterValue | undefined;
  comparator?: string;
  draft?: FilterDraftState;
  update: (val: FilterValue | FilterDraftState | null) => void;
  setDisplayValue: (val: string) => void;
  table: TableFilterSource & { resetAllFilters: () => void };
  close?: () => void;
};

export type CustomFilterRenderer = Snippet<[CustomFilterSlotProps]>;

export type FilterSlotsMap = Record<string, CustomFilterRenderer | undefined>;

export function provideFilterSlots(slots: () => FilterSlotsMap): void {
  setContext(FILTER_SLOTS_CONTEXT_KEY, {
    get value(): FilterSlotsMap {
      return slots();
    },
  });
}

export const useFilterSlots = (): FilterSlotsMap | null => {
  try {
    const store = getContext<{ readonly value: FilterSlotsMap } | undefined>(
      FILTER_SLOTS_CONTEXT_KEY,
    );
    return store ? store.value : null;
  } catch {
    return null;
  }
};

export type CustomFilterComponentMap = Record<string, Component<FilterComponentProps>>;

export function provideCustomFilterComponents(components: () => CustomFilterComponentMap): void {
  setContext(CUSTOM_FILTER_COMPONENTS_CONTEXT_KEY, {
    get value(): CustomFilterComponentMap {
      return components();
    },
  });
}

export const useCustomFilterComponents = (): CustomFilterComponentMap | null => {
  try {
    const store = getContext<{ readonly value: CustomFilterComponentMap } | undefined>(
      CUSTOM_FILTER_COMPONENTS_CONTEXT_KEY,
    );
    return store ? store.value : null;
  } catch {
    return null;
  }
};

export const hasCustomActionListener = (props?: {
  onCustomAction?: CustomActionHandler;
}): boolean => {
  return Boolean(props?.onCustomAction);
};

type DispatchCustomActionOptions = {
  action: TableAction;
  keys: TableRowKey[];
  setLoadingAction: LoadingActionSetter;
  hasChildListener: boolean;
  onCustomAction?: CustomActionHandler;
  parentHandler: NestedCustomActionHandler | null;
  context?: CustomActionContext;
  onExecuted?: (payload: ActionExecutionPayload) => void;
};

export const dispatchCustomAction = (options: DispatchCustomActionOptions): void => {
  performCustomAction(
    options.action,
    options.keys,
    options.setLoadingAction,
    (action, keys, onFinish, context) => {
      const childResult = options.onCustomAction?.(action, keys, onFinish, context);

      if (options.parentHandler) {
        const parentResult = options.parentHandler(
          action,
          keys,
          onFinish,
          context,
          options.hasChildListener,
        );
        return childResult && typeof childResult.then === 'function'
          ? parentResult && typeof parentResult.then === 'function'
            ? Promise.all([childResult, parentResult]).then(() => undefined)
            : childResult
          : parentResult;
      }

      if (!options.hasChildListener) {
        onFinish();
      }

      return childResult;
    },
    options.onExecuted,
    options.context,
  );
};

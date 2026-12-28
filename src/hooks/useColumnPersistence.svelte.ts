import { jsonRequestHeaders } from '../helpers/requestHeaders.js';
import { sameOriginUrl } from '../helpers/safeUrl.js';
import type { TableColumn, TableDefinition, TableResource } from '../types/table.js';

export interface UseColumnPersistenceOptions {
  table?: TableDefinition | TableResource;
  tableName?: string;
  endpoint?: string;
  resetEndpoint?: string;
  debounceMs?: number;
  onError?: (message: string) => void;
}

export interface UseColumnPersistenceReturn {
  readonly isSaving: boolean;
  persistColumnOrder: (columns: Array<string | TableColumn>) => Promise<boolean>;
  resetColumnOrder: () => Promise<boolean>;
}

export function useColumnPersistence(
  options: UseColumnPersistenceOptions | (() => UseColumnPersistenceOptions) = {},
): UseColumnPersistenceReturn {
  const getOptions = (): UseColumnPersistenceOptions =>
    typeof options === 'function' ? options() : options;

  let isSaving = $state(false);
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let pendingResolve: ((saved: boolean) => void) | null = null;

  let flushPending: (() => Promise<void>) | undefined;
  $effect(() => () => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      void flushPending?.();
    }
  });
  const cancelPending = (): void => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    if (pendingResolve) {
      const resolve = pendingResolve;
      pendingResolve = null;
      resolve(false);
    }
  };

  const resolveTableName = (): string => {
    const current = getOptions();
    if (current.tableName) {
      return current.tableName;
    }

    const table = current.table;
    if (table) {
      if (typeof table.name === 'string' && table.name !== '') {
        return table.name;
      }
      const tableMetaVal = table.meta?.table;
      if (typeof tableMetaVal === 'string' && tableMetaVal !== '') {
        return tableMetaVal;
      }
    }

    return '';
  };

  const resolveEndpoint = (isReset = false): string => {
    const current = getOptions();
    const meta = current.table?.meta;
    if (isReset) {
      if (current.resetEndpoint) {
        return current.resetEndpoint;
      }
      if (typeof meta?.preferenceResetEndpoint === 'string') {
        return meta.preferenceResetEndpoint;
      }
    } else {
      if (current.endpoint) {
        return current.endpoint;
      }
      if (typeof meta?.preferenceEndpoint === 'string') {
        return meta.preferenceEndpoint;
      }
    }

    return '/zonvoir-table/preferences';
  };

  const reportError = (message: string): void => {
    getOptions().onError?.(message);
  };

  const persistColumnOrder = (columns: Array<string | TableColumn>): Promise<boolean> => {
    const tableName = resolveTableName();
    if (!tableName) {
      return Promise.resolve(false);
    }

    const columnKeys: string[] = columns
      .map((col: string | TableColumn): string =>
        typeof col === 'string' ? col : (col.attribute ?? col.key ?? col.name ?? ''),
      )
      .filter(Boolean);

    cancelPending();

    const debounceMs = getOptions().debounceMs ?? 300;

    return new Promise<boolean>((resolve) => {
      pendingResolve = resolve;
      const save = async () => {
        debounceTimer = null;
        pendingResolve = null;
        const endpoint = sameOriginUrl(resolveEndpoint(false));
        if (!endpoint) {
          reportError('Column preference endpoint must use the same origin.');
          resolve(false);
          return;
        }

        isSaving = true;
        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            credentials: 'same-origin',
            keepalive: true,
            headers: jsonRequestHeaders(),
            body: JSON.stringify({
              table: tableName,
              columns: columnKeys,
            }),
          });

          if (!response.ok) {
            reportError(`Failed to save column order (status ${response.status}).`);
          }

          resolve(response.ok);
        } catch (error) {
          reportError(error instanceof Error ? error.message : 'Failed to save column order.');
          resolve(false);
        } finally {
          isSaving = false;
        }
      };
      debounceTimer = setTimeout(save, debounceMs);
      flushPending = save;
    });
  };

  const resetColumnOrder = async (): Promise<boolean> => {
    const tableName = resolveTableName();
    if (!tableName) {
      return false;
    }

    cancelPending();

    const endpoint = sameOriginUrl(resolveEndpoint(true));
    if (!endpoint) {
      reportError('Column preference endpoint must use the same origin.');
      return false;
    }

    isSaving = true;
    try {
      const response = await fetch(endpoint, {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: jsonRequestHeaders(),
        body: JSON.stringify({
          table: tableName,
        }),
      });

      if (!response.ok) {
        reportError(`Failed to reset column order (status ${response.status}).`);
      }

      return response.ok;
    } catch (error) {
      reportError(error instanceof Error ? error.message : 'Failed to reset column order.');
      return false;
    } finally {
      isSaving = false;
    }
  };

  return {
    get isSaving() {
      return isSaving;
    },
    persistColumnOrder,
    resetColumnOrder,
  };
}

import type { TableColumn, TableDefinition, TableResource } from '../types/table';

export interface UseColumnPersistenceOptions {
  table?: TableDefinition | TableResource;
  tableName?: string;
  endpoint?: string;
  resetEndpoint?: string;
  debounceMs?: number;
}

export interface UseColumnPersistenceReturn {
  readonly isSaving: boolean;
  persistColumnOrder: (columns: Array<string | TableColumn>) => Promise<boolean>;
  resetColumnOrder: () => Promise<boolean>;
}

const xsrfToken = (): string | null => {
  if (typeof document === 'undefined') {
    return null;
  }

  const cookie: string | undefined = document.cookie
    .split('; ')
    .find((value: string): boolean => value.startsWith('XSRF-TOKEN='));

  if (!cookie) {
    return null;
  }

  try {
    return decodeURIComponent(cookie.slice('XSRF-TOKEN='.length));
  } catch {
    return null;
  }
};

const xsrfHeaders = (): Record<string, string> => {
  const token: string | null = xsrfToken();

  return token ? { 'X-XSRF-TOKEN': token } : {};
};

export function useColumnPersistence(
  options: UseColumnPersistenceOptions | (() => UseColumnPersistenceOptions) = {},
): UseColumnPersistenceReturn {
  const getOptions = (): UseColumnPersistenceOptions =>
    typeof options === 'function' ? options() : options;

  let isSaving = $state(false);
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  try {
    $effect(() => {
      return () => {
        if (debounceTimer) {
          clearTimeout(debounceTimer);
          debounceTimer = null;
        }
      };
    });
  } catch {
    // Allow calling outside component effect root in unit tests.
  }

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

    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    const debounceMs = getOptions().debounceMs ?? 300;

    return new Promise<boolean>((resolve) => {
      debounceTimer = setTimeout(async () => {
        isSaving = true;
        try {
          const endpoint = resolveEndpoint(false);
          const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            ...xsrfHeaders(),
          };

          const response = await fetch(endpoint, {
            method: 'POST',
            credentials: 'same-origin',
            headers,
            body: JSON.stringify({
              table: tableName,
              columns: columnKeys,
            }),
          });

          resolve(response.ok);
        } catch {
          resolve(false);
        } finally {
          isSaving = false;
        }
      }, debounceMs);
    });
  };

  const resetColumnOrder = async (): Promise<boolean> => {
    const tableName = resolveTableName();
    if (!tableName) {
      return false;
    }

    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }

    isSaving = true;
    try {
      const endpoint = resolveEndpoint(true);
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...xsrfHeaders(),
      };

      const response = await fetch(endpoint, {
        method: 'DELETE',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          table: tableName,
        }),
      });

      return response.ok;
    } catch {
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

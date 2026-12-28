import { SvelteSet, SvelteURL } from 'svelte/reactivity';
import { visitUrl, type VisitUrlOptions } from '../helpers/visitUrl.js';
import type { TableDefinition, TableMetaValue } from '../types/table.js';

export type QueryStateKey =
  'columns' | 'cursor' | 'direction' | 'page' | 'perPage' | 'search' | 'sort' | 'sticky' | 'view';
export type QueryValue = string | number | string[] | null;

export const currentLocationUrl = (): string =>
  typeof window === 'undefined' ? '/' : `${window.location.pathname}${window.location.search}`;

export function useTableQuery(getTable: () => TableDefinition) {
  let pendingUrl: string | null = null;
  let latestVisit = 0;

  const queryKey = (key: QueryStateKey): string => {
    const tableDefinition = getTable();
    if (key === 'view') {
      const kanbanViewKey = tableDefinition.kanban?.queryString?.view;
      if (typeof kanbanViewKey === 'string' && kanbanViewKey !== '') {
        return kanbanViewKey;
      }
    }

    const queryString: TableMetaValue = tableDefinition.meta.queryString;
    if (queryString && typeof queryString === 'object' && !Array.isArray(queryString)) {
      const configuredKey = queryString[key];
      if (typeof configuredKey === 'string') {
        return configuredKey;
      }
    }

    return tableDefinition.name ? `${tableDefinition.name}[${key}]` : key;
  };

  // Named tables must only touch their own prefixed keys so other tables' or page params stay intact.
  const queryKeyAliases = (key: QueryStateKey): string[] => {
    const tableDefinition = getTable();
    const keys: string[] = tableDefinition.name ? [queryKey(key)] : [queryKey(key), key];

    if (tableDefinition.name) {
      keys.push(`${tableDefinition.name}[${key}]`);
    }

    if (key === 'view' && tableDefinition.kanban?.queryString?.view) {
      keys.push(tableDefinition.kanban.queryString.view);
    }

    return [...new SvelteSet(keys)];
  };

  const applyQueryUpdates = (baseUrl: string, updates: Record<string, QueryValue>): string => {
    const origin = typeof window === 'undefined' ? 'http://localhost' : window.location.origin;
    const url = new SvelteURL(baseUrl, origin);

    Object.entries(updates).forEach(([key, value]: [string, QueryValue]): void => {
      const stateKey = key as QueryStateKey;
      const normalizedKey = queryKey(stateKey);

      queryKeyAliases(stateKey).forEach((alias: string): void => {
        url.searchParams.delete(alias);

        [...url.searchParams.keys()]
          .filter((currentKey: string): boolean => currentKey.startsWith(`${alias}[`))
          .forEach((currentKey: string): void => url.searchParams.delete(currentKey));
      });

      if (value === null || value === '') {
        return;
      }

      if (Array.isArray(value) && value.length === 0) {
        if (stateKey === 'sticky') {
          url.searchParams.set(normalizedKey, '');
        }
        return;
      }

      if (Array.isArray(value)) {
        value.forEach((item: string, index: number): void =>
          url.searchParams.append(`${normalizedKey}[${index}]`, item),
        );
        return;
      }

      url.searchParams.set(normalizedKey, String(value));
    });

    return `${url.pathname}${url.search}`;
  };

  const baseUrl = () => pendingUrl ?? currentLocationUrl();
  const visitWithQuery = (
    updates: Record<string, QueryValue>,
    options: VisitUrlOptions = {},
  ): void => {
    const target = applyQueryUpdates(pendingUrl ?? currentLocationUrl(), updates);
    navigate(target, options);
  };

  const navigate = (target: string, options: VisitUrlOptions = {}): void => {
    let started = false;
    let visitId = 0;

    const userOnFinish = options.onFinish;
    visitUrl(target, {
      ...options,
      onStart: () => {
        started = true;
        visitId = ++latestVisit;
        pendingUrl = target;
        options.onStart?.();
      },
      onFinish: () => {
        if (visitId === latestVisit) {
          pendingUrl = null;
        }
        userOnFinish?.();
      },
    });
    if (!started) userOnFinish?.();
  };

  const currentQueryValue = (key: QueryStateKey): string | null => {
    if (typeof window === 'undefined') {
      return null;
    }

    const url = new SvelteURL(pendingUrl ?? currentLocationUrl(), window.location.origin);
    for (const alias of queryKeyAliases(key)) {
      const value = url.searchParams.get(alias);
      if (value) {
        return value;
      }
    }

    return null;
  };

  return {
    baseUrl,
    navigate,
    queryKey,
    queryKeyAliases,
    applyQueryUpdates,
    visitWithQuery,
    currentQueryValue,
  };
}

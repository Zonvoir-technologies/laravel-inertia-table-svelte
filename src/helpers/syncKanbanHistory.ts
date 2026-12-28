import { router } from '@inertiajs/svelte';
import type { KanbanColumnPayload, KanbanPayload, TableDefinition } from '../types/table.js';

type PropRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is PropRecord =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const isSameKanban = (candidate: unknown, source: KanbanPayload): candidate is KanbanPayload =>
  isRecord(candidate)
  && Array.isArray(candidate.columns)
  && candidate.table === source.table
  && (candidate.name ?? null) === (source.name ?? null);

const replaceKanban = (
  value: unknown,
  sourceKanban: KanbanPayload,
  sourceTable: TableDefinition | undefined,
  columns: KanbanColumnPayload[],
  replaced: { value: boolean },
): unknown => {
  if (replaced.value) return value;

  if (Array.isArray(value)) {
    let changed = false;
    const next = value.map((item) => {
      const replacement = replaceKanban(item, sourceKanban, sourceTable, columns, replaced);
      if (replacement !== item) changed = true;
      return replacement;
    });
    return changed ? next : value;
  }

  if (!isRecord(value)) return value;

  const record = value;
  const nestedKanban = record.kanban;

  if (isRecord(nestedKanban) && (
    (sourceTable !== undefined && (record as object) === (sourceTable as object))
    || isSameKanban(nestedKanban, sourceKanban)
  )) {
    replaced.value = true;
    return { ...record, kanban: { ...nestedKanban, columns } };
  }

  if ((record as object) === (sourceKanban as object) || isSameKanban(record, sourceKanban)) {
    replaced.value = true;
    return { ...record, columns };
  }

  for (const [key, item] of Object.entries(record)) {
    const replacement = replaceKanban(item, sourceKanban, sourceTable, columns, replaced);
    if (replacement !== item) return { ...record, [key]: replacement };
  }

  return value;
};

export const syncKanbanHistory = (
  kanban: KanbanPayload,
  table: TableDefinition | undefined,
  columns: KanbanColumnPayload[],
): Promise<void> => {
  if (typeof window === 'undefined' || typeof router?.replace !== 'function') return Promise.resolve();

  return new Promise((resolve) => {
    router.replace({
      preserveState: true,
      preserveScroll: true,
      props: (currentProps) => replaceKanban(
        currentProps,
        kanban,
        table,
        columns,
        { value: false },
      ) as Record<string, unknown>,
      onFinish: () => resolve(),
    });
  });
};

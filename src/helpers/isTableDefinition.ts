import type { TableDefinition, TableResource, TableRow } from '../types/table.js';

export const isTableDefinition = <T extends TableRow = TableRow>(
  table: TableResource<T> | TableDefinition<T> | null | undefined,
): table is TableDefinition<T> =>
  Boolean(table) &&
  Array.isArray((table as TableDefinition<T>).rows) &&
  Array.isArray((table as TableDefinition<T>).columns) &&
  typeof (table as TableDefinition<T>).pagination === 'object' &&
  typeof (table as TableDefinition<T>).sorting === 'object';

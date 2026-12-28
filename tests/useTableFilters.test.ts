import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  useTableFilters,
  type ActiveFilterState,
  type TableFilterSource,
} from '../src/hooks/useTableFilters.svelte';
import { router } from '@inertiajs/svelte';
import { mountHook } from './hooks/runeBox.svelte';

describe('useTableFilters hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({}, '', '/');
  });

  it('reads filter definitions and active state correctly', () => {
    const table: TableFilterSource = {
      name: 'users',
      hasFilters: true,
      filters: [
        {
          key: 'name',
          label: 'Name',
          type: 'text',
          comparators: [
            { key: 'equals', label: 'Equals', minValues: 1, maxValues: 1 },
            { key: 'contains', label: 'Contains', minValues: 1, maxValues: 1 },
          ],
        },
        {
          key: 'email',
          label: 'Email',
          type: 'text',
          comparators: [{ key: 'equals', label: 'Equals', minValues: 1, maxValues: 1 }],
        },
      ],
      state: {
        filters: [{ key: 'name', comparator: 'contains', value: 'John' }],
      },
    };

    const { result, unmount } = mountHook(() => useTableFilters(table));

    expect(result.filterDefinitions).toHaveLength(2);
    expect(result.activeFilters).toHaveLength(1);
    expect(result.activeCount).toBe(1);

    result.initDraft();
    expect(result.draftFilters['name']).toEqual({
      comparator: 'contains',
      value: 'John',
    });
    expect(result.draftFilters['email']).toEqual({
      comparator: 'equals',
      value: '',
    });
    unmount();
  });

  it('calls router.visit with serialized JSON filters on apply', () => {
    const table: TableFilterSource = {
      name: 'users',
      filters: [
        {
          key: 'name',
          label: 'Name',
          type: 'text',
          comparators: [{ key: 'contains', label: 'Contains' }],
        },
      ],
      state: { filters: [] },
      meta: { queryString: { filters: 'users[filters]' } },
    };

    const { result, unmount } = mountHook(() => useTableFilters(table));
    result.initDraft();
    result.setDraftFilters((prev) => ({
      ...prev,
      name: { comparator: 'contains', value: 'Jane' },
    }));
    result.applyFilters();

    expect(router.visit).toHaveBeenCalledTimes(1);
    const visitedUrl = vi.mocked(router.visit).mock.calls[0][0];
    expect(visitedUrl).toContain(
      'users%5Bfilters%5D=%5B%7B%22key%22%3A%22name%22%2C%22comparator%22%3A%22contains%22%2C%22value%22%3A%22Jane%22%7D%5D',
    );
    unmount();
  });

  it('sends an explicit empty list on clearFilters', () => {
    const table: TableFilterSource = {
      name: 'users',
      filters: [],
      state: { filters: [] },
      meta: { queryString: { filters: 'filters' } },
    };

    const { result, unmount } = mountHook(() => useTableFilters(table));
    result.clearFilters();

    expect(router.visit).toHaveBeenCalledTimes(1);
    const visitedUrl = vi.mocked(router.visit).mock.calls[0][0];
    expect(new URL(String(visitedUrl), window.location.origin).searchParams.has('filters')).toBe(
      false,
    );
    unmount();
  });

  it.each([
    { filters: [] },
    { filters: [{ key: 'email', comparator: 'equals', value: 'jane@example.com' }] },
  ])('does not restore definition defaults missing from server state: %j', ({ filters }) => {
    const table: TableFilterSource = {
      filters: [
        {
          key: 'name',
          label: 'Name',
          type: 'text',
          comparators: [{ key: 'equals', label: 'Equals' }],
          default: { comparator: 'equals', value: 'John' },
        } as never,
      ],
      state: { filters },
      meta: { queryString: { filters: 'filters' } },
    };
    const { result, unmount } = mountHook(() => useTableFilters(table));
    result.initDraft();
    expect(result.draftFilters.name.value).toBe('');
    result.applyFilters();
    const url = new URL(String(vi.mocked(router.visit).mock.calls[0][0]), window.location.origin);
    const filtersParam = url.searchParams.get('filters');
    expect(filtersParam ? JSON.parse(filtersParam) : []).toEqual(filters);
    unmount();
  });

  it.each(['', 'people'])(
    'resets pagination and replaces bracket filters for namespace %s',
    (namespace) => {
      const key = (field: string) => (namespace ? `${namespace}[${field}]` : field);
      const url = new URL(window.location.href);
      url.searchParams.set(key('cursor'), 'old-cursor');
      url.searchParams.set(key('page'), '3');
      url.searchParams.set(`${key('filters')}[0][key]`, 'name');
      url.searchParams.set(`${key('filters')}[0][comparator]`, 'equals');
      url.searchParams.set(`${key('filters')}[0][value]`, 'John');
      url.searchParams.set('other[cursor]', 'keep-me');
      window.history.replaceState({}, '', url);

      const { result, unmount } = mountHook(() =>
        useTableFilters({
          meta: {
            queryString: { filters: key('filters'), page: key('page'), cursor: key('cursor') },
          },
        }),
      );

      result.setDraftFilters({ name: { comparator: 'equals', value: 'Jane' } });
      result.applyFilters();

      const target = new URL(
        String(vi.mocked(router.visit).mock.calls[0][0]),
        window.location.origin,
      );
      expect(target.searchParams.has(key('cursor'))).toBe(false);
      expect(target.searchParams.has(key('page'))).toBe(false);
      expect(target.searchParams.get('other[cursor]')).toBe('keep-me');
      expect(
        Array.from(target.searchParams.keys()).some((param) =>
          param.startsWith(`${key('filters')}[`),
        ),
      ).toBe(false);
      expect(JSON.parse(target.searchParams.get(key('filters'))!)).toEqual([
        { key: 'name', comparator: 'equals', value: 'Jane' },
      ]);

      result.clearFilters();
      const cleared = new URL(
        String(vi.mocked(router.visit).mock.calls[1][0]),
        window.location.origin,
      );
      expect(cleared.searchParams.has(key('filters'))).toBe(false);
      expect(cleared.searchParams.has(key('cursor'))).toBe(false);
      unmount();
    },
  );

  it('preserves null and empty-string filter values through initDraft and applyFilters', () => {
    const table: TableFilterSource = {
      name: 'users',
      filters: [
        {
          key: 'status',
          label: 'Status',
          type: 'text',
          nullable: true,
          comparators: [{ key: 'equals', label: 'Equals' }],
        } as never,
        {
          key: 'notes',
          label: 'Notes',
          type: 'text',
          comparators: [{ key: 'equals', label: 'Equals' }],
        },
      ],
      state: {
        filters: [
          { key: 'status', comparator: 'equals', value: null },
          { key: 'notes', comparator: 'equals', value: '' },
        ],
      },
    };

    const { result, unmount } = mountHook(() => useTableFilters(table));

    expect(result.activeCount).toBe(2);
    result.initDraft();
    expect(result.isFilterActive('status')).toBe(true);
    expect(result.isFilterActive('notes')).toBe(true);
    expect(result.draftFilters['status'].value).toBeNull();
    expect(result.draftFilters['notes'].value).toBe('');

    result.applyFilters();

    expect(router.visit).toHaveBeenCalledTimes(1);
    const visitedUrl = vi.mocked(router.visit).mock.calls[0][0];
    const url = new URL(String(visitedUrl), window.location.origin);
    const filtersParam = JSON.parse(url.searchParams.get('users[filters]')!);

    expect(filtersParam).toEqual([
      { key: 'status', comparator: 'equals', value: null },
      { key: 'notes', comparator: 'equals', value: '' },
    ]);
    unmount();
  });

  it('preserves repeated filter conditions for the same key', () => {
    const table: TableFilterSource = {
      name: 'users',
      filters: [
        {
          key: 'name',
          label: 'Name',
          type: 'text',
          comparators: [{ key: 'contains', label: 'Contains' }],
        },
      ],
      state: {
        filters: [
          { key: 'name', comparator: 'contains', value: 'John' },
          { key: 'name', comparator: 'contains', value: 'Doe' },
        ],
      },
    };

    const { result, unmount } = mountHook(() => useTableFilters(table));
    expect(result.activeCount).toBe(2);

    result.initDraft();
    result.applyFilters();

    expect(router.visit).toHaveBeenCalledTimes(1);
    const visitedUrl = vi.mocked(router.visit).mock.calls[0][0];
    const url = new URL(String(visitedUrl), window.location.origin);
    const filtersParam = JSON.parse(url.searchParams.get('users[filters]')!);

    expect(filtersParam).toEqual([
      { key: 'name', comparator: 'contains', value: 'John' },
      { key: 'name', comparator: 'contains', value: 'Doe' },
    ]);
    unmount();
  });

  it('respects autoVisit=false without triggering router.visit and triggers onFilterChange', () => {
    const onFilterChange = vi.fn();
    const table: TableFilterSource = {
      name: 'users',
      filters: [
        {
          key: 'role',
          label: 'Role',
          type: 'text',
          comparators: [{ key: 'equals', label: 'Equals' }],
        },
      ],
      state: { filters: [] },
    };

    const { result, unmount } = mountHook(() =>
      useTableFilters(table, {
        autoVisit: false,
        onFilterChange,
      }),
    );

    result.initDraft();
    result.setDraftFilters((prev) => ({ ...prev, role: { comparator: 'equals', value: 'admin' } }));
    const applied: ActiveFilterState[] = result.applyFilters();

    expect(router.visit).not.toHaveBeenCalled();
    expect(applied).toEqual([{ key: 'role', comparator: 'equals', value: 'admin' }]);
    expect(onFilterChange).toHaveBeenCalledWith([
      { key: 'role', comparator: 'equals', value: 'admin' },
    ]);
    unmount();
  });

  it('omits filter with explicit active: false even if value is populated and handles deleted drafts', () => {
    const table: TableFilterSource = {
      name: 'users',
      filters: [
        {
          key: 'name',
          label: 'Name',
          type: 'text',
          comparators: [{ key: 'equals', label: 'Equals' }],
        },
      ],
      state: {
        filters: [{ key: 'name', comparator: 'equals', value: 'John' }],
      },
    };

    const { result, unmount } = mountHook(() => useTableFilters(table, { autoVisit: false }));

    result.initDraft();
    expect(result.isFilterActive('name')).toBe(true);

    result.setDraftFilters((prev) => ({
      ...prev,
      name: { comparator: 'equals', value: 'John', active: false },
    }));
    expect(result.isFilterActive('name')).toBe(false);
    expect(result.applyFilters()).toEqual([]);

    result.setDraftFilters((prev) => {
      const next = { ...prev };
      delete next['name'];
      return next;
    });
    expect(result.isFilterActive('name')).toBe(false);
    expect(result.applyFilters()).toEqual([]);
    unmount();
  });

  it('correctly treats empty array values as inactive for between comparator', () => {
    const table: TableFilterSource = {
      name: 'users',
      filters: [
        {
          key: 'created_at',
          label: 'Created At',
          type: 'text',
          comparators: [{ key: 'between', label: 'Between', minValues: 2, maxValues: 2 }],
        },
      ],
      state: { filters: [] },
    };

    const { result, unmount } = mountHook(() => useTableFilters(table, { autoVisit: false }));

    result.initDraft();

    result.setDraftFilters((prev) => ({
      ...prev,
      created_at: { comparator: 'between', value: ['', ''] },
    }));
    expect(result.isFilterActive('created_at')).toBe(false);
    expect(result.applyFilters()).toEqual([]);

    result.setDraftFilters((prev) => ({
      ...prev,
      created_at: { comparator: 'between', value: ['2024-01-01', ''] },
    }));
    expect(result.isFilterActive('created_at')).toBe(true);
    expect(result.applyFilters()).toEqual([]);
    expect(router.visit).not.toHaveBeenCalled();
    unmount();
  });
});

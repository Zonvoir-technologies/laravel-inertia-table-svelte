import { describe, it, expect, vi } from 'vitest';
import { tick } from 'svelte';
import { render } from '@testing-library/svelte';
import { router } from '@inertiajs/svelte';
import { Table, type TableRef } from '../src';
import { installTableTestHooks } from './tableTestUtils';

installTableTestHooks();

describe('Table exposed API coverage', () => {
  it('exposes reactive getters and mutator methods on Table component instance', async () => {
    const onFilterChange = vi.fn();

    const { component } = render(Table, {
      props: {
        autoVisit: false,
        onFilterChange,
        table: {
          name: 'Users',
          rowSelectionKey: 'id',
          columns: [
            { attribute: 'name', label: 'Name', sortable: true, stickable: true, toggleable: true },
            { attribute: 'email', label: 'Email', sortable: true, toggleable: true },
          ],
          rows: [
            { id: 1, name: 'Ada', email: 'ada@example.com' },
            { id: 2, name: 'Grace', email: 'grace@example.com' },
          ],
          hasFilters: true,
          filterLayout: 'header',
          filters: [
            {
              key: 'name',
              label: 'Name',
              type: 'text',
              comparators: [{ key: 'equals', label: 'Equals' }],
            },
          ],
          pagination: {
            enabled: true,
            currentPage: 1,
            perPage: 15,
            defaultPerPage: 15,
            perPageOptions: [15, 25],
          },
        },
      },
    });

    const api = component as unknown as TableRef;

    expect(api).not.toBeNull();
    expect(api.getRows()).toHaveLength(2);
    expect(api.getVisibleColumns()).toHaveLength(2);
    expect(api.getHideableColumns()).toHaveLength(2);
    expect(api.getHasFilters()).toBe(true);
    expect(api.getHasSelectableRows()).toBe(true);
    expect(api.getIsFiltersOpen()).toBe(false);
    expect(api.getActiveView()).toBe('table');
    expect(api.getAvailableViews()).toEqual(['table']);

    api.switchView('kanban');
    await tick();
    expect(api.getActiveView()).toBe('kanban');

    api.switchView('table');
    await tick();
    expect(api.getActiveView()).toBe('table');

    api.toggleFilters();
    await tick();
    expect(api.getIsFiltersOpen()).toBe(true);

    api.closeFilters();
    await tick();
    expect(api.getIsFiltersOpen()).toBe(false);

    api.toggleItem(1);
    await tick();
    expect(api.getSelectedItems()).toEqual([1]);
    expect(api.getSelectedRows()).toEqual([1]);
    expect(api.getAllItemsAreSelected()).toBe(false);

    api.toggleItem('*');
    await tick();
    expect(api.getSelectedItems()).toEqual([1, 2]);
    expect(api.getAllItemsAreSelected()).toBe(true);

    api.clearSelection();
    await tick();
    expect(api.getSelectedItems()).toEqual([]);

    api.toggleColumn('email');
    api.setSort('name', 'desc');
    api.setPerPage(25);
    api.setSearch('ada');
    api.reorderColumns(['email', 'name']);
    await tick();
    expect(api.getVisibleColumns().map((c) => c.attribute)).toEqual(['name']);

    api.toggleColumnVisibility('email');
    await tick();
    expect(api.getVisibleColumns().map((c) => c.attribute)).toContain('email');

    await api.makeSticky('name');
    await api.removeSticky('name');
    await api.setColumnSticky('name', true);
    await tick();

    api.putState({ page: 2, search: 'grace' });
    await tick();
    expect(router.visit).not.toHaveBeenCalled();

    const onCustomAction = vi.fn();
    const { component: component2 } = render(Table, {
      props: {
        onCustomAction,
        table: {
          name: 'Users',
          columns: [{ attribute: 'name', label: 'Name' }],
          rows: [{ id: 1, name: 'Ada' }],
        },
      },
    });

    (component2 as unknown as TableRef).performAction(
      { key: 'ping', label: 'Ping', type: 'custom' },
      [1],
    );
    expect(onCustomAction).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'ping' }),
      [1],
      expect.any(Function),
      { selectionMode: 'page' },
    );
  });
});

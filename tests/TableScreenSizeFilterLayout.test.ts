import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { tick } from 'svelte';
import { render, fireEvent } from '@testing-library/svelte';
import Table, { type TableRef } from '../src/components/Table.svelte';
import { setScreenSize, resetScreenSize } from '../src/hooks/useScreenSize.svelte';
import { installTableTestHooks } from './tableTestUtils';

installTableTestHooks();

describe('Table filter layout based on screen size', () => {
  const tableData = {
    name: 'Users',
    columns: [{ attribute: 'name', label: 'Name' }],
    rows: [],
    hasFilters: true,
    filterLayout: 'drawer' as const,
    filters: [
      {
        key: 'name',
        label: 'Name',
        type: 'text',
        comparators: [{ key: 'equals', label: 'Equals' }],
      },
    ],
  };

  beforeEach(() => {
    resetScreenSize();
  });

  afterEach(() => {
    resetScreenSize();
  });

  it('renders TableFilterPanel on large screens when filterLayout is drawer', async () => {
    setScreenSize(1280);

    const { container, component } = render(Table, { props: { table: tableData } });
    const api = component as unknown as TableRef;

    api.toggleFilters();
    await tick();

    expect(api.getIsLargeScreen()).toBe(true);
    expect(container.querySelector('.zonvoir-table-filter-panel')).not.toBeNull();
    expect(document.body.querySelector('.zonvoir-table-filter-drawer')).toBeNull();
  });

  it('renders TableFilterDrawer on smaller screens when filterLayout is drawer', async () => {
    setScreenSize(768);

    const { container, component } = render(Table, { props: { table: tableData } });
    const api = component as unknown as TableRef;

    api.toggleFilters();
    await tick();

    expect(api.getIsLargeScreen()).toBe(false);
    expect(container.querySelector('.zonvoir-table-filter-panel')).toBeNull();
    expect(document.body.querySelector('.zonvoir-table-filter-drawer')).not.toBeNull();
  });

  it('dynamically switches between TableFilterPanel and TableFilterDrawer when screen size changes', async () => {
    setScreenSize(1200);

    const { container, component } = render(Table, { props: { table: tableData } });
    const api = component as unknown as TableRef;

    api.toggleFilters();
    await tick();

    expect(container.querySelector('.zonvoir-table-filter-panel')).not.toBeNull();
    expect(document.body.querySelector('.zonvoir-table-filter-drawer')).toBeNull();

    setScreenSize(600);
    await tick();
    expect(container.querySelector('.zonvoir-table-filter-panel')).toBeNull();
    expect(document.body.querySelector('.zonvoir-table-filter-drawer')).not.toBeNull();

    setScreenSize(1400);
    await tick();
    expect(container.querySelector('.zonvoir-table-filter-panel')).not.toBeNull();
    expect(document.body.querySelector('.zonvoir-table-filter-drawer')).toBeNull();
  });

  it('respects custom filterBreakpoint prop', async () => {
    setScreenSize(900);

    const { container, component } = render(Table, {
      props: { table: tableData, filterBreakpoint: 800 },
    });
    const api = component as unknown as TableRef;

    api.toggleFilters();
    await tick();

    expect(api.getIsLargeScreen()).toBe(true);
    expect(container.querySelector('.zonvoir-table-filter-panel')).not.toBeNull();
    expect(document.body.querySelector('.zonvoir-table-filter-drawer')).toBeNull();
  });

  it('forwards onFilterChange and close events from responsive filter component', async () => {
    setScreenSize(1200);
    const onFilterChange = vi.fn();

    const { container, component } = render(Table, {
      props: {
        table: tableData,
        autoVisit: false,
        onFilterChange,
      },
    });
    const api = component as unknown as TableRef;

    api.toggleFilters();
    await tick();

    const panel = container.querySelector('.zonvoir-table-filter-panel')!;
    expect(panel).not.toBeNull();

    const input = panel.querySelector('input[aria-label="Filter value"]') as HTMLInputElement;
    fireEvent.input(input, { target: { value: 'Bob' } });
    fireEvent.click(panel.querySelector('button[aria-label="Close filters panel"]')!);

    expect(api.getIsFiltersOpen()).toBe(false);
  });
});

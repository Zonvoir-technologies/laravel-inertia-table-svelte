import { describe, it, expect } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/svelte';
import { Table } from '../src';
import { installTableTestHooks, makeTableColumn, makeTableDefinition } from './tableTestUtils';
import TableSlotsHost from './TableSlotsHost.svelte';

installTableTestHooks();

describe('Table slots', () => {
  it('supports toolbar, search, actions, header, cell, row, emptyState, and pagination slots', async () => {
    const baseTable = makeTableDefinition({
      name: 'Users',
      columns: [
        makeTableColumn({ attribute: 'name', label: 'Name' }),
        makeTableColumn({ attribute: 'role', label: 'Role' }),
      ],
      rows: [{ id: 1, name: 'Ada', role: 'Admin' }],
      pagination: {
        enabled: true,
        type: 'full',
        perPage: 15,
        defaultPerPage: 15,
        perPageOptions: [15, 25],
        currentPage: 1,
        from: 1,
        to: 1,
        total: 1,
        lastPage: 1,
        links: [],
        nextPageUrl: null,
        previousPageUrl: null,
        nextCursor: null,
        previousCursor: null,
        firstPageUrl: null,
        lastPageUrl: null,
      },
      exports: [{ key: 'csv', label: 'CSV' }],
      hasExports: true,
    });

    const { container, rerender } = render(TableSlotsHost, {
      props: {
        mode: 'full-slots',
        tableProps: { table: baseTable },
      },
    });

    expect(container.querySelector('[data-test="before-search"]')?.textContent).toBe(
      'BeforeSearch',
    );
    expect(container.querySelector('[data-test="after-search"]')?.textContent).toBe('AfterSearch');
    expect(container.querySelector('[data-test="before-actions"]')?.textContent).toBe(
      'BeforeActions',
    );
    expect(container.querySelector('[data-test="after-actions"]')?.textContent).toBe(
      'AfterActions',
    );
    expect(container.querySelector('[data-test="custom-col-toggle"]')?.textContent).toBe('Cols');
    expect(container.querySelector('[data-test="custom-exports"]')?.textContent).toBe('Exp');
    expect(container.querySelector('[data-test="custom-header"]')?.textContent).toBe('Name!');
    expect(container.querySelector('[data-test="custom-cell"]')?.textContent).toBe('Admin');
    expect(container.querySelector('[data-test="custom-pagination"]')?.textContent).toBe('Page 1');

    await rerender({
      mode: 'empty-slot',
      tableProps: { table: { ...baseTable, rows: [] } },
    });

    expect(container.querySelector('[data-test="custom-empty"]')?.textContent).toBe('Zero users');

    await rerender({
      mode: 'loading-slot',
      tableProps: { table: baseTable, loading: true },
    });

    expect(container.querySelector('[data-test="custom-loading"]')?.textContent).toContain(
      'Fetching...',
    );
  });

  it('supports error state retry callback', () => {
    let retried = false;

    render(Table, {
      props: {
        onRetry: () => {
          retried = true;
        },
      },
    });

    const retryBtn = screen.getByRole('button', { name: 'Try again' });
    fireEvent.click(retryBtn);
    expect(retried).toBe(true);
  });
});

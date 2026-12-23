import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { resetTableConfiguration } from '../src/config/tableConfig.svelte';
import { installTableTestHooks, makeTableColumn, makeTableDefinition } from './tableTestUtils';
import TableSlotsHost from './TableSlotsHost.svelte';

describe('Svelte Table compatibility (slots, providers, config overrides)', () => {
  installTableTestHooks();

  beforeEach(() => {
    resetTableConfiguration();
  });

  it('supports TableConfigurationProvider wrapping Table and per-table config overrides', () => {
    const table = makeTableDefinition({
      columns: [makeTableColumn({ attribute: 'name', label: 'Name' })],
      rows: [],
      emptyState: {
        title: 'Custom Empty',
        message: 'Zero items found.',
      },
    });

    render(TableSlotsHost, {
      props: {
        mode: 'provider-and-slots',
        providerConfig: {
          darkMode: true,
          labels: { noSearchResults: 'No matching items from provider' },
        },
        tableProps: {
          table,
          config: {
            classes: { root: 'custom-table-shell' },
          },
        },
      },
    });

    expect(screen.getByText('Custom Empty')).toBeInTheDocument();
    const wrapper = document.querySelector('.custom-table-shell');
    expect(wrapper).not.toBeNull();
    expect(wrapper).toHaveAttribute('data-dark-mode', 'enabled');
  });

  it('renders named slots (beforeSearch, header, cell, filter)', () => {
    const table = makeTableDefinition({
      columns: [makeTableColumn({ attribute: 'name', label: 'Name' })],
      rows: [{ id: 1, name: 'Ada Lovelace' }],
      filterLayout: 'header',
      filters: [
        {
          key: 'role',
          label: 'Role',
          type: 'text',
          comparators: [{ key: 'equals', label: 'Equals' }],
        },
      ],
      state: {},
    });

    render(TableSlotsHost, {
      props: {
        mode: 'provider-and-slots',
        tableProps: { table },
      },
    });

    expect(screen.getByTestId('slot-before-search')).toHaveTextContent('Toolbar Prefix');
    expect(screen.getByTestId('slot-col-header')).toHaveTextContent('Col: Name');
    expect(screen.getByTestId('slot-cell')).toHaveTextContent('ADA LOVELACE');

    fireEvent.click(screen.getByRole('button', { name: 'Toggle table filters' }));
    fireEvent.click(screen.getByRole('button', { name: 'Filter by Role' }));
    expect(screen.getByTestId('slot-filter')).toHaveTextContent('Role Custom Filter');
  });
});

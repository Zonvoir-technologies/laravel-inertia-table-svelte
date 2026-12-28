import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import TextColumn from '../src/components/Column/TextColumn.svelte';
import NumberColumn from '../src/components/Column/NumberColumn.svelte';
import BadgeColumn from '../src/components/Column/BadgeColumn.svelte';
import { makeTableColumn as createColumn } from './tableTestUtils';
import { configureTable, resetTableConfiguration } from '../src/config/tableConfig.svelte';
import IconifyStub from './stubs/IconifyStub.svelte';
import ColumnHost from './ColumnHost.svelte';

describe('Column components', () => {
  beforeEach(() => {
    resetTableConfiguration();
  });

  it('TextColumn renders attribute text and falls back to defaultValue', () => {
    const column = createColumn({ attribute: 'profile.title', defaultValue: 'Member' });
    const { rerender } = render(TextColumn, {
      props: { column, row: { id: 1, 'profile.title': 'Director' } },
    });
    expect(screen.getByText('Director')).toBeInTheDocument();

    rerender({ column, row: { id: 2 } });
    expect(screen.getByText('Member')).toBeInTheDocument();
  });

  it('NumberColumn formats precision, separators, prefix, suffix, and placeholder', () => {
    const column = createColumn({
      attribute: 'amount',
      type: 'number',
      meta: {
        precision: 2,
        thousandsSeparator: ',',
        decimalSeparator: '.',
        prefix: '$',
        suffix: ' USD',
        placeholder: 'N/A',
      },
    });

    const { rerender } = render(NumberColumn, {
      props: { column, row: { id: 1, amount: -12345.6 } },
    });
    expect(screen.getByText('$-12,345.60 USD')).toBeInTheDocument();

    rerender({ column, row: { id: 1, amount: null } });
    expect(screen.getByText('N/A')).toBeInTheDocument();

    rerender({ column, row: { id: 1, amount: 'invalid' } });
    expect(screen.getByText('invalid')).toBeInTheDocument();
  });

  it('DateColumn and DateTimeColumn format dates and respect config defaults', () => {
    const dateCol = createColumn({ attribute: 'born_on', type: 'date', meta: { format: 'Y-m-d' } });
    const dtCol = createColumn({
      attribute: 'created_at',
      type: 'datetime',
      meta: { format: 'Y-m-d H:i' },
    });

    render(ColumnHost, {
      props: { mode: 'dates', dateCol, dtCol },
    });

    expect(screen.getByText('2025-06-05')).toBeInTheDocument();
    expect(screen.getByText('2025-06-05 14:30')).toBeInTheDocument();
  });

  it('BadgeColumn maps colors, icons, and variants from column meta', () => {
    configureTable({
      icons: {
        'heroicons:check': IconifyStub,
      },
    });
    const column = createColumn({
      attribute: 'status',
      type: 'badge',
      meta: {
        variant: 'solid',
        colors: { Active: 'green' },
        icons: { Active: 'heroicons:check' },
      },
    });

    render(BadgeColumn, { props: { column, row: { id: 1, status: 'Active' } } });
    const badge = screen.getByText('Active').closest('span');
    expect(badge).toHaveAttribute('data-variant', 'solid');
    expect(badge).toHaveAttribute('data-color', 'green');
  });

  it('BooleanColumn renders label mode and icon mode with darkMode support', () => {
    configureTable({ darkMode: true });
    const textCol = createColumn({
      attribute: 'enabled',
      type: 'boolean',
      meta: { trueLabel: 'Enabled', falseLabel: 'Disabled' },
    });
    const iconCol = createColumn({
      attribute: 'enabled',
      type: 'boolean',
      meta: {
        displayAs: 'icon',
        trueIcon: 'heroicons:check-circle',
        falseIcon: 'heroicons:x-circle',
      },
    });

    const { container } = render(ColumnHost, {
      props: { mode: 'booleans', textCol, iconCol },
    });

    expect(screen.getByText('Enabled')).toBeInTheDocument();
    expect(screen.getByText('Disabled')).toBeInTheDocument();
    expect(container.querySelector('.dark\\:bg-green-950')).not.toBeNull();
    expect(container.querySelector('.dark\\:bg-red-950')).not.toBeNull();
  });
});

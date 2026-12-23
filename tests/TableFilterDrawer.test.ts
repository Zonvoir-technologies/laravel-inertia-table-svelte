import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import TableFilterDrawer from '../src/components/TableFilterDrawer.svelte';
import type { CustomFilterSlotProps } from '../src/hooks/useTableContext.svelte';
import type { FilterDefinition } from '../src/hooks/useTableFilters.svelte';
import TableSubcomponentHost from './TableSubcomponentHost.svelte';

describe('TableFilterDrawer', () => {
  const filters: FilterDefinition[] = [
    {
      key: 'name',
      label: 'Name',
      type: 'text',
      comparators: [{ key: 'equals', label: 'Equals' }],
    },
  ];

  it('renders drawer when open is true', () => {
    render(TableFilterDrawer, {
      props: {
        open: true,
        teleport: false,
        filters,
        value: {},
        activeCount: 0,
      },
    });

    expect(screen.getByText('Filters')).toBeInTheDocument();
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close filters drawer' })).toBeInTheDocument();
  });

  it('emits onClear and onOpenChange(false) when Reset All is clicked', () => {
    const onClear = vi.fn();
    const onOpenChange = vi.fn();

    render(TableFilterDrawer, {
      props: {
        open: true,
        teleport: false,
        filters,
        value: {},
        activeCount: 1,
        onClear,
        onOpenChange,
      },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Reset All' }));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('emits onApply and onOpenChange(false) when Apply Filters is clicked', () => {
    const onApply = vi.fn();
    const onOpenChange = vi.fn();

    render(TableFilterDrawer, {
      props: {
        open: true,
        teleport: false,
        filters,
        value: { name: { comparator: 'equals', value: 'John' } },
        activeCount: 1,
        onApply,
        onOpenChange,
      },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Apply Filters' }));
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('supports table prop integration with useTableFilters', () => {
    const table = {
      name: 'users',
      filters,
      state: {
        filters: [{ key: 'name', comparator: 'equals', value: 'Jane' }],
      },
    };

    render(TableFilterDrawer, {
      props: {
        open: true,
        teleport: false,
        table,
      },
    });

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    const input = screen.getByDisplayValue('Jane') as HTMLInputElement;
    expect(input.value).toBe('Jane');
  });

  it('renders custom filter slot filter(key) with slot props in drawer', () => {
    let capturedProps: CustomFilterSlotProps | null = null;

    render(TableSubcomponentHost, {
      props: {
        mode: 'drawer-slot',
        filters: [
          {
            key: 'role',
            label: 'Role',
            type: 'text',
            comparators: [{ key: 'equals', label: 'Equals' }],
          },
        ],
        onSlotCaptured: (props: CustomFilterSlotProps) => {
          capturedProps = props;
        },
      },
    });

    expect(screen.getByTestId('custom-drawer-slot')).toHaveTextContent('Custom Role Drawer');
    expect(capturedProps).not.toBeNull();
    expect(capturedProps!.filter.key).toBe('role');
    expect(capturedProps!.value).toBe('admin');
    expect(typeof capturedProps!.update).toBe('function');
  });

  it('supports controlled open state transitions via parent wrapper', () => {
    render(TableSubcomponentHost, {
      props: {
        mode: 'drawer-controlled',
        filters: [
          {
            key: 'status',
            label: 'Status',
            type: 'text',
            comparators: [{ key: 'equals', label: 'Equals' }],
          },
        ],
      },
    });

    expect(screen.getByText('Custom Status Drawer Slot Content')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close filters drawer' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

import { describe, it, expect, vi, afterEach } from 'vitest';
import { tick } from 'svelte';
import { render, screen, fireEvent } from '@testing-library/svelte';
import TableFilterHeader from '../src/components/TableFilterHeader.svelte';
import type { CustomFilterSlotProps } from '../src/hooks/useTableContext.svelte';
import type { FilterDefinition } from '../src/hooks/useTableFilters.svelte';
import { installTableTestHooks } from './tableTestUtils';
import TableSubcomponentHost from './TableSubcomponentHost.svelte';

describe('TableFilterHeader', () => {
  installTableTestHooks();

  afterEach(() => {
    vi.useRealTimers();
  });

  const filters: FilterDefinition[] = [
    {
      key: 'name',
      label: 'Name',
      type: 'text',
      comparators: [
        { key: 'equals', label: 'Equals' },
        { key: 'contains', label: 'Contains' },
      ],
    },
    {
      key: 'email',
      label: 'Email',
      type: 'text',
      comparators: [{ key: 'contains', label: 'Contains' }],
    },
  ];

  it('renders header section with filter pills when open is true', () => {
    const { container } = render(TableFilterHeader, {
      props: {
        open: true,
        filters,
        value: {},
        activeCount: 0,
      },
    });

    const section = container.querySelector('section');
    expect(section).not.toBeNull();
    expect(section).toHaveAttribute('aria-label', 'Table filters');
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Email')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Filter by / })).toHaveLength(2);
  });

  it('does not render when open is false', () => {
    const { container } = render(TableFilterHeader, {
      props: {
        open: false,
        filters,
        value: {},
        activeCount: 0,
      },
    });

    expect(container.querySelector('section')).toBeNull();
  });

  it('displays active comparator and value on active pill and clears on x click', () => {
    const onChange = vi.fn();
    const onApply = vi.fn();

    render(TableFilterHeader, {
      props: {
        open: true,
        filters,
        value: { name: { comparator: 'equals', value: 'John' } },
        activeCount: 1,
        onChange,
        onApply,
      },
    });

    const pill = screen.getByRole('button', { name: 'Filter by Name' });
    expect(pill).toHaveTextContent('Equals');
    expect(pill).toHaveTextContent('John');

    const clearBtn = screen.getByRole('button', { name: 'Clear filter' });
    fireEvent.click(clearBtn);

    expect(onChange).toHaveBeenCalledWith({});
    expect(onApply).toHaveBeenCalledTimes(1);
  });

  it('emits onClear through the exposed handleClearAll method', () => {
    const onClear = vi.fn();

    const { component } = render(TableFilterHeader, {
      props: {
        open: true,
        filters,
        value: { name: { comparator: 'equals', value: 'John' } },
        activeCount: 1,
        onClear,
      },
    });

    (component as { handleClearAll: () => void }).handleClearAll();

    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('calls onApply when value is typed and debounced', async () => {
    vi.useFakeTimers();
    const onApply = vi.fn();

    render(TableFilterHeader, {
      props: {
        open: true,
        filters,
        value: {},
        activeCount: 0,
        onApply,
      },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Filter by Name' }));
    const input = document.body.querySelector(
      'input[aria-label="Filter value"]',
    ) as HTMLInputElement;
    expect(input).not.toBeNull();

    fireEvent.input(input, { target: { value: 'ray' } });
    expect(onApply).not.toHaveBeenCalled();

    vi.advanceTimersByTime(450);
    await tick();
    expect(onApply).toHaveBeenCalledTimes(1);
  });

  it('calls onApply when pressing Enter in input', () => {
    const onApply = vi.fn();
    render(TableFilterHeader, {
      props: {
        open: true,
        filters,
        value: {},
        activeCount: 0,
        onApply,
      },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Filter by Name' }));
    const input = document.body.querySelector(
      'input[aria-label="Filter value"]',
    ) as HTMLInputElement;
    expect(input).not.toBeNull();

    fireEvent.input(input, { target: { value: 'john' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onApply).toHaveBeenCalledTimes(1);
  });

  it('preserves comparator selection when value is empty and uses it when typing', () => {
    render(TableFilterHeader, {
      props: {
        open: true,
        filters,
        activeCount: 0,
      },
    });

    const trigger = screen.getByRole('button', { name: 'Filter by Name' });
    expect(trigger).toHaveTextContent('Equals');

    fireEvent.click(trigger);

    const select = document.body.querySelector(
      'select[aria-label="Filter comparator"]',
    ) as HTMLSelectElement;
    expect(select).not.toBeNull();

    fireEvent.change(select, { target: { value: 'contains' } });
    expect(trigger).toHaveTextContent('Contains');
    expect(select.value).toBe('contains');

    const input = document.body.querySelector(
      'input[aria-label="Filter value"]',
    ) as HTMLInputElement;
    fireEvent.input(input, { target: { value: 'foo' } });

    expect(trigger).toHaveTextContent('Contains');
    expect(trigger).toHaveTextContent('foo');
  });

  it('renders custom filter slot filter(key) with slot props', () => {
    let capturedProps: CustomFilterSlotProps | null = null;

    render(TableSubcomponentHost, {
      props: {
        mode: 'header-slot',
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

    fireEvent.click(screen.getByRole('button', { name: 'Filter by Role' }));

    expect(screen.getByTestId('custom-header-slot')).toHaveTextContent('Custom Role Popover');
    expect(capturedProps).not.toBeNull();
    expect(capturedProps!.filter.key).toBe('role');
    expect(capturedProps!.value).toBe('admin');
    expect(typeof capturedProps!.update).toBe('function');
    expect(typeof capturedProps!.setDisplayValue).toBe('function');
  });
});

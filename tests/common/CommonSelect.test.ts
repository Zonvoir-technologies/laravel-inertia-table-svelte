import { flushSync } from 'svelte';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/svelte';
import CommonSelect, {
  type CommonSelectRef,
} from '../../src/components/Common/CommonSelect.svelte';

describe('CommonSelect', () => {
  it('opens menu and selects single option', () => {
    const onChange = vi.fn();
    const { container } = render(CommonSelect, {
      props: {
        value: '',
        placeholder: 'Choose role',
        ariaLabel: 'Role',
        options: [
          { value: 'admin', label: 'Admin' },
          { value: 'editor', label: 'Editor' },
        ],
        onChange,
      },
    });

    const trigger = container.querySelector('[role="combobox"]') as HTMLElement;
    expect(trigger).toHaveTextContent('Choose role');

    fireEvent.click(trigger);
    const listbox = screen.getByRole('listbox', { name: 'Role' });
    expect(listbox).toBeInTheDocument();

    fireEvent.click(within(listbox).getByRole('option', { name: 'Editor' }));
    expect(onChange).toHaveBeenCalledWith('editor');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('supports multiple selection, search filtering, keyboard navigation, and useIndexValue', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(CommonSelect, {
      props: {
        multiple: true,
        searchable: true,
        searchPlaceholder: 'Find tag...',
        ariaLabel: 'Tags',
        value: ['a'],
        options: [
          { value: 'a', label: 'Alpha', group: 'Primary' },
          { value: 'b', label: 'Beta', group: 'Primary' },
          { value: 'c', label: 'Gamma', disabled: true },
        ],
        onChange,
      },
    });

    const trigger = container.querySelector('[role="combobox"]') as HTMLElement;
    expect(trigger).toHaveTextContent('Alpha');

    fireEvent.click(trigger);
    const searchInput = screen.getByPlaceholderText('Find tag...');
    fireEvent.input(searchInput, { target: { value: 'Beta' } });

    const listbox = container.querySelector('[role="listbox"]') as HTMLElement;
    expect(within(listbox).queryByRole('option', { name: 'Alpha' })).toBeNull();
    fireEvent.click(within(listbox).getByRole('option', { name: 'Beta' }));
    expect(onChange).toHaveBeenCalledWith(['a', 'b']);

    fireEvent.keyDown(searchInput, { key: 'Escape' });
    expect(container.querySelector('[role="listbox"]')).toBeNull();

    rerender({
      multiple: false,
      searchable: false,
      useIndexValue: true,
      ariaLabel: 'Indexed',
      value: 0,
      options: [
        { key: 'k1', label: 'First' },
        { key: 'k2', label: 'Second' },
      ],
      onChange,
    });

    fireEvent.click(container.querySelector('[role="combobox"]') as HTMLElement);
    const idxListbox = container.querySelector('[role="listbox"]') as HTMLElement;
    fireEvent.click(within(idxListbox).getByRole('option', { name: 'Second' }));
    expect(onChange).toHaveBeenLastCalledWith('k2');
  });

  it('exposes imperative open/close/focus methods and supports native fallback select', () => {
    const onChange = vi.fn();

    const { component } = render(CommonSelect, {
      props: {
        ariaLabel: 'Country',
        name: 'country',
        options: ['US', 'CA'],
        value: 'US',
        onChange,
      },
    });
    const inst = component as unknown as CommonSelectRef;

    inst.open();
    flushSync();
    expect(screen.getByRole('listbox', { name: 'Country' })).toBeInTheDocument();

    inst.close();
    flushSync();
    expect(screen.queryByRole('listbox')).toBeNull();

    const nativeSelect = document.querySelector('select[name="country"]') as HTMLSelectElement;
    fireEvent.change(nativeSelect, { target: { value: 'CA' } });
    expect(onChange).toHaveBeenCalledWith('CA');
  });
});

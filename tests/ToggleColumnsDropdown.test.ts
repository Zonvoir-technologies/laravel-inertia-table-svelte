import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/svelte';
import ToggleColumnsDropdown from '../src/components/ToggleColumnsDropdown.svelte';
import type { TableColumn } from '../src/types/table';
import { installTableTestHooks } from './tableTestUtils';

installTableTestHooks();

const columns: TableColumn[] = [
  {
    attribute: 'name',
    label: 'Name',
    sortable: false,
    toggleable: true,
    visible: true,
    alignment: 'left',
    meta: {},
  },
  {
    attribute: 'email',
    label: 'Email',
    sortable: false,
    toggleable: true,
    visible: true,
    alignment: 'left',
    meta: {},
  },
];

describe('ToggleColumnsDropdown', () => {
  it('filters columns, shows the empty state, and toggles by row and switch', () => {
    const onToggle = vi.fn();

    render(ToggleColumnsDropdown, {
      props: {
        columns,
        isColumnVisible: (attribute: string) => attribute === 'name',
        onToggle,
      },
    });

    fireEvent.click(screen.getByRole('button', { name: /Columns/ }));
    expect(document.body.querySelectorAll('[role="menuitemcheckbox"]')).toHaveLength(2);

    const input = document.body.querySelector<HTMLInputElement>('input[type="search"]')!;
    fireEvent.input(input, { target: { value: 'mail' } });
    expect(document.body.querySelectorAll('[role="menuitemcheckbox"]')).toHaveLength(1);

    fireEvent.input(input, { target: { value: 'missing' } });
    expect(document.body.textContent).toContain('No columns found.');

    fireEvent.input(input, { target: { value: '' } });
    const items = document.body.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]');
    fireEvent.click(items[0]);
    expect(onToggle).toHaveBeenCalledWith('name');

    const switchButton = items[1].querySelector<HTMLButtonElement>('[role="switch"]')!;
    fireEvent.click(switchButton);
    expect(onToggle).toHaveBeenCalledWith('email');
  });
});

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { configureTable, resetTableConfiguration } from '../../src/config/tableConfig.svelte';
import CommonHosts from './CommonHosts.svelte';

describe('CommonDropdown branches', () => {
  beforeEach(() => {
    resetTableConfiguration();
  });

  it('opens and closes with default trigger and closes via render prop, Escape, and outside pointerdown', () => {
    render(CommonHosts, {
      props: {
        kind: 'dropdown-close',
        dropdownProps: { ariaLabel: 'Actions menu' },
      },
    });

    const triggerBtn = screen.getByRole('button', { name: 'Actions menu' });
    expect(triggerBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).toBeNull();

    fireEvent.click(triggerBtn);
    expect(triggerBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close item' }));
    expect(screen.queryByRole('menu')).toBeNull();

    fireEvent.click(triggerBtn);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();

    fireEvent.click(triggerBtn);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.pointerDown(screen.getByTestId('outside'));
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('keeps menu open when clicking inside linked datepicker/floating popover or when containing filter popover', () => {
    configureTable({ darkMode: { enabled: true, class: 'my-dark', attribute: 'data-theme' } });

    render(CommonHosts, {
      props: {
        kind: 'dropdown-filter',
        dropdownProps: { ariaLabel: 'Filter menu' },
      },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Filter menu' }));
    const menu = screen.getByRole('menu');
    expect(menu).toHaveAttribute('data-dark-mode', 'enabled');
    expect(menu).toHaveAttribute('data-dark-class', 'my-dark');

    const floatingPopover = document.createElement('div');
    floatingPopover.className = 'zonvoir-datepicker-popover';
    const insideChild = document.createElement('button');
    floatingPopover.appendChild(insideChild);
    document.body.appendChild(floatingPopover);

    fireEvent.pointerDown(insideChild);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    document.body.removeChild(floatingPopover);
  });
});

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import Switch from '../src/components/Switch.svelte';
import { resetTableConfiguration } from '../src/config/tableConfig.svelte';

describe('Switch', () => {
  beforeEach(() => {
    resetTableConfiguration();
  });

  it('renders unchecked switch and calls onChange with toggled state', () => {
    let latest: boolean | null = null;
    render(Switch, {
      props: {
        checked: false,
        ariaLabel: 'Enable alerts',
        onChange: (next: boolean) => {
          latest = next;
        },
      },
    });

    const toggle = screen.getByRole('switch', { name: 'Enable alerts' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(toggle).toHaveAttribute('data-state', 'unchecked');

    fireEvent.click(toggle);
    expect(latest).toBe(true);
  });

  it('supports sizes, color aliases, checked state, and disabled', () => {
    render(Switch, {
      props: {
        checked: true,
        size: 'lg',
        color: 'danger',
        disabled: true,
        ariaLabel: 'Danger switch',
      },
    });

    const toggle = screen.getByRole('switch', { name: 'Danger switch' });
    expect(toggle).toBeDisabled();
    expect(toggle).toHaveAttribute('data-state', 'checked');
    expect(toggle.className).toContain('h-8 w-14');
    expect(toggle.className).toContain('bg-red-500');
  });
});

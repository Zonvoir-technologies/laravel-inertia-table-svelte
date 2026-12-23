import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { resetTableConfiguration, configureTable } from '../../src/config/tableConfig.svelte';
import IconifyStub from '../stubs/IconifyStub.svelte';
import CommonHosts from './CommonHosts.svelte';

describe('CommonBadge', () => {
  beforeEach(() => {
    resetTableConfiguration();
  });

  it('renders default outline badge with text and normalized attributes', () => {
    render(CommonHosts, {
      props: { kind: 'badge', label: 'Active' },
    });
    const badge = screen.getByText('Active').closest('span');
    expect(badge).not.toBeNull();
    expect(badge).toHaveAttribute('data-variant', 'outline');
    expect(badge).toHaveAttribute('data-color', 'primary');
    expect(badge?.className).toContain('bg-[var(--zt-primary-50');
  });

  it('supports color aliases, variants, sizes, rounded pill, and icon', () => {
    configureTable({
      icons: {
        'heroicons:star': IconifyStub,
      },
    });
    render(CommonHosts, {
      props: {
        kind: 'badge',
        label: 'Banned',
        badgeProps: {
          variant: 'solid',
          color: 'destructive',
          size: 'sm',
          round: true,
          icon: 'heroicons:star',
        },
      },
    });
    const badge = screen.getByText('Banned').closest('span');
    expect(badge).toHaveAttribute('data-variant', 'solid');
    expect(badge).toHaveAttribute('data-color', 'red');
    expect(badge?.className).toContain('rounded-full');
    expect(badge?.className).toContain('bg-red-500');
  });

  it('falls back invalid variant to outline and renders primary & dynamic colors with darkMode', () => {
    configureTable({ darkMode: true });

    const { rerender } = render(CommonHosts, {
      props: {
        kind: 'badge',
        label: 'Primary',
        badgeProps: { variant: 'unknown', color: 'primary', size: 'xs' },
      },
    });
    let badge = screen.getByText('Primary').closest('span');
    expect(badge).toHaveAttribute('data-variant', 'outline');
    expect(badge).toHaveAttribute('data-color', 'primary');
    expect(badge?.className).toContain('dark:border-[var(--zt-primary,#f8fafc)]');

    rerender({
      kind: 'badge',
      label: 'Custom',
      badgeProps: { variant: 'ghost', color: 'indigo' },
    });
    badge = screen.getByText('Custom').closest('span');
    expect(badge).toHaveAttribute('data-variant', 'ghost');
    expect(badge?.className).toContain('bg-transparent');
  });
});

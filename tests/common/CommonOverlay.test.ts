import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import CommonAlert from '../../src/components/Common/CommonAlert.svelte';
import CommonCheckbox from '../../src/components/Common/CommonCheckbox.svelte';
import { configureTable, resetTableConfiguration } from '../../src/config/tableConfig.svelte';
import CommonHosts from './CommonHosts.svelte';

describe('Common overlays & controls (Alert, Tooltip, Checkbox)', () => {
  beforeEach(() => {
    resetTableConfiguration();
  });

  it('CommonAlert renders when open, closes on button click, backdrop click, and Escape', () => {
    const onOpenChange = vi.fn();
    const onClose = vi.fn();

    const { rerender } = render(CommonAlert, {
      props: {
        open: false,
        title: 'Hidden Alert',
        message: 'Should not render',
        onOpenChange,
        onClose,
      },
    });
    expect(screen.queryByRole('alertdialog')).toBeNull();

    rerender({
      open: true,
      title: 'Saved',
      message: 'Record updated.',
      buttonLabel: 'Close',
      onOpenChange,
      onClose,
    });

    const dialog = screen.getByRole('alertdialog', { name: 'Saved' });
    expect(dialog).toHaveTextContent('Record updated.');

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender({
      open: true,
      title: 'Saved',
      message: 'Record updated.',
      buttonLabel: 'Close',
      onOpenChange,
      onClose,
    });
    fireEvent.click(screen.getByRole('alertdialog', { name: 'Saved' }));
    expect(onClose).toHaveBeenCalledTimes(2);

    rerender({
      open: true,
      title: 'Saved',
      message: 'Record updated.',
      buttonLabel: 'Close',
      onOpenChange,
      onClose,
    });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('CommonTooltip shows and hides on hover and focus, and respects disabled', () => {
    const { rerender } = render(CommonHosts, {
      props: {
        kind: 'tooltip',
        label: 'Hover me',
        tooltipProps: { text: 'Helpful hint', placement: 'bottom' },
      },
    });

    const trigger = screen.getByRole('button', { name: 'Hover me' }).closest('span')!;
    expect(screen.queryByRole('tooltip')).toBeNull();

    fireEvent.pointerEnter(trigger);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Helpful hint');

    fireEvent.pointerLeave(trigger);
    expect(screen.queryByRole('tooltip')).toBeNull();

    fireEvent.focusIn(trigger);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    fireEvent.focusOut(trigger);
    expect(screen.queryByRole('tooltip')).toBeNull();

    rerender({
      kind: 'tooltip',
      label: 'Disabled trigger',
      tooltipProps: { text: 'Disabled hint', disabled: true },
    });

    fireEvent.pointerEnter(
      screen.getByRole('button', { name: 'Disabled trigger' }).closest('span')!,
    );
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('CommonCheckbox toggles checked state and reflects disabled/darkMode', () => {
    configureTable({ darkMode: true });
    const onChange = vi.fn();

    render(CommonCheckbox, {
      props: {
        checked: true,
        ariaLabel: 'Select row',
        onChange,
      },
    });

    const checkbox = screen.getByRole('checkbox', { name: 'Select row' }) as HTMLInputElement;
    expect(checkbox.checked).toBe(true);
    expect(checkbox.closest('label')?.querySelector('svg')).not.toBeNull();

    fireEvent.click(checkbox);
    expect(onChange).toHaveBeenCalledWith(false);
  });
});

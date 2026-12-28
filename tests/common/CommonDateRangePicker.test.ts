import { flushSync } from 'svelte';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import CommonDateRangePicker, {
  type CommonDateRangePickerRef,
} from '../../src/components/Common/CommonDateRangePicker.svelte';
import { resetTableConfiguration } from '../../src/config/tableConfig.svelte';

describe('CommonDateRangePicker', () => {
  afterEach(() => {
    resetTableConfiguration();
    document.documentElement.removeAttribute('data-theme');
  });

  it('selects start and end dates and emits normalized tuple', () => {
    const onChange = vi.fn();
    render(CommonDateRangePicker, {
      props: {
        value: ['2025-04-02', '2025-04-05'],
        ariaLabel: 'Date range',
        teleport: false,
        onChange,
      },
    });

    const trigger = screen.getByRole('combobox', { name: 'Date range' });
    expect(trigger).toHaveTextContent('Apr 2, 2025 – Apr 5, 2025');

    fireEvent.click(trigger);
    expect(screen.getByText('Range selected')).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: '12' })[0]);
    expect(screen.getByText('Click end date')).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: '10' })[0]);
    expect(onChange).toHaveBeenCalledWith(['2025-04-10', '2025-04-12']);
  });

  it('supports presets, clearable, imperative methods, and native inputs', () => {
    const onChange = vi.fn();
    const onPresetSelect = vi.fn();

    const { component } = render(CommonDateRangePicker, {
      props: {
        value: ['2025-04-01', '2025-04-07'],
        clearable: true,
        presets: [{ label: 'Last Week', value: ['2025-03-20', '2025-03-27'] }],
        name: 'created',
        ariaLabelStart: 'Start',
        ariaLabelEnd: 'End',
        teleport: false,
        onChange,
        onPresetSelect,
      },
    });
    const inst = component as unknown as CommonDateRangePickerRef;

    inst.open();
    flushSync();
    fireEvent.click(screen.getByRole('button', { name: 'Last Week' }));
    expect(onPresetSelect).toHaveBeenCalledWith({
      label: 'Last Week',
      value: ['2025-03-20', '2025-03-27'],
    });
    expect(onChange).toHaveBeenCalledWith(['2025-03-20', '2025-03-27']);

    fireEvent.click(screen.getByRole('button', { name: 'Clear date range' }));
    expect(onChange).toHaveBeenCalledWith(['', '']);

    const startInput = document.querySelector('input[name="created_start"]') as HTMLInputElement;
    const endInput = document.querySelector('input[name="created_end"]') as HTMLInputElement;
    fireEvent.change(startInput, { target: { value: '2025-04-03' } });
    expect(onChange).toHaveBeenCalledWith(['2025-04-03', '']);

    fireEvent.change(endInput, { target: { value: '2025-04-09' } });
    expect(onChange).toHaveBeenCalledWith(['2025-04-03', '2025-04-09']);

    inst.close();
    flushSync();
    expect(screen.queryByRole('button', { name: 'Done' })).toBeNull();
  });

  it('stays light when the host page is dark but table dark mode is disabled', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    const { container } = render(CommonDateRangePicker, {
      props: { teleport: false, ariaLabel: 'Light range' },
    });

    fireEvent.click(screen.getByRole('combobox'));

    const popover = container.querySelector('.zonvoir-datepicker-popover') as HTMLElement;
    expect(popover).not.toBeNull();
    expect(popover.className.split(/\s+/)).toContain('bg-white');
    expect(popover.className.split(/\s+/)).not.toContain('bg-slate-900');
    expect(popover.getAttribute('data-dark-mode')).toBe('disabled');
    expect(popover.getAttribute('style')).toContain('color-scheme: light');
    const allClasses = Array.from(container.querySelectorAll('*')).flatMap((n) =>
      Array.from(n.classList),
    );
    expect(allClasses.some((c) => c.startsWith('dark:'))).toBe(false);
  });
});

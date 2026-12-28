import { flushSync } from 'svelte';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import CommonDatepicker, {
  type CommonDatepickerRef,
} from '../../src/components/Common/CommonDatepicker.svelte';
import { resetTableConfiguration } from '../../src/config/tableConfig.svelte';

describe('CommonDatepicker', () => {
  afterEach(() => {
    resetTableConfiguration();
    document.documentElement.removeAttribute('data-theme');
  });

  it('opens calendar dialog, selects a date, and emits ISO string', () => {
    const onChange = vi.fn();
    render(CommonDatepicker, {
      props: {
        value: '2025-03-10',
        placeholder: 'Pick date',
        ariaLabel: 'Start date',
        teleport: false,
        onChange,
      },
    });

    const trigger = screen.getByRole('combobox');
    expect(trigger).toHaveTextContent('Mar 10, 2025');

    fireEvent.click(trigger);
    expect(screen.getByLabelText('Select month')).toHaveValue('2');
    expect(screen.getByLabelText('Select year')).toHaveValue('2025');

    fireEvent.click(screen.getByRole('button', { name: '15' }));
    expect(onChange).toHaveBeenCalledWith('2025-03-15');
  });

  it('supports time selection, presets, week numbers, clearable, and imperative methods', () => {
    const onChange = vi.fn();
    const onPresetSelect = vi.fn();

    const { component } = render(CommonDatepicker, {
      props: {
        value: '2025-05-20 14:30',
        enableTime: true,
        time24h: false,
        showWeekNumbers: true,
        clearable: true,
        presets: [{ label: 'New Year', value: '2025-01-01 00:00' }],
        teleport: false,
        ariaLabel: 'Meeting time',
        onChange,
        onPresetSelect,
      },
    });
    const inst = component as unknown as CommonDatepickerRef;

    inst.open();
    flushSync();
    expect(screen.getByText('#')).toBeInTheDocument();

    fireEvent.input(screen.getByLabelText('Hour'), { target: { value: '3' } });
    fireEvent.input(screen.getByLabelText('Minute'), { target: { value: '45' } });
    expect(onChange).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'PM' }));
    expect(onChange).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'New Year' }));
    expect(onPresetSelect).toHaveBeenCalledWith({ label: 'New Year', value: '2025-01-01 00:00' });
    expect(onChange).toHaveBeenCalledWith('2025-01-01 00:00');

    fireEvent.click(screen.getByRole('button', { name: 'Clear date' }));
    expect(onChange).toHaveBeenLastCalledWith('');

    inst.open();
    flushSync();
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('button', { name: 'Done' })).toBeNull();
  });

  it('respects minDate/maxDate constraints and native input sync', () => {
    const onChange = vi.fn();
    render(CommonDatepicker, {
      props: {
        value: '2025-03-15',
        minDate: '2025-03-10',
        maxDate: '2025-03-20',
        teleport: false,
        ariaLabel: 'Bounded date',
        name: 'bounded',
        onChange,
      },
    });

    fireEvent.click(screen.getByRole('combobox'));
    const disabledDays = screen.getAllByRole('button', { name: '25' });
    expect(disabledDays.some((day) => day.hasAttribute('disabled'))).toBe(true);

    const nativeInput = document.querySelector('input[name="bounded"]') as HTMLInputElement;
    fireEvent.change(nativeInput, { target: { value: '2025-03-18' } });
    expect(onChange).toHaveBeenCalledWith('2025-03-18');
  });

  it('stays light when the host page is dark but table dark mode is disabled', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    const { container } = render(CommonDatepicker, {
      props: { teleport: false, ariaLabel: 'Light date' },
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

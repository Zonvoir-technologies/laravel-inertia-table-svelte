<script lang="ts">
  export type SwitchSize = 'sm' | 'md' | 'lg';

  export interface SwitchProps {
    checked?: boolean;
    disabled?: boolean;
    size?: SwitchSize;
    color?: string;
    ariaLabel?: string;
    onChange?: (checked: boolean) => void;
  }

  interface SwitchClasses {
    switch: string;
    thumb: string;
    on: string;
    off: string;
  }

  let {
    checked = $bindable(false),
    disabled = false,
    size = 'md',
    color = 'primary',
    ariaLabel,
    onChange,
  }: SwitchProps = $props();

  const normalizeColor = (value: string = 'primary'): string => {
    const normalized = value.toLowerCase();
    const aliases: Record<string, string> = {
      default: 'primary',
      destructive: 'red',
      danger: 'red',
      success: 'green',
      warning: 'amber',
      muted: 'gray',
    };

    return aliases[normalized] ?? normalized;
  };

  const switchTrackClasses = $derived.by((): string => {
    const normalized = normalizeColor(color);

    if (normalized === 'primary') {
      const light = checked ? 'bg-[var(--zt-primary,#0f172a)]' : 'bg-slate-300';
      const dark = checked ? 'dark:bg-[var(--zt-primary,#0f172a)]' : 'dark:bg-slate-700';

      return `${light} ${dark}`;
    }

    const light = checked ? `bg-${normalized}-500` : 'bg-slate-300';
    const dark = checked ? `dark:bg-${normalized}-500` : 'dark:bg-slate-700';

    return `${light} ${dark}`;
  });

  const sizes = $derived.by((): SwitchClasses => {
    switch (size) {
      case 'sm':
        return {
          switch: 'h-4 w-7',
          thumb: 'h-3 w-3',
          on: 'translate-x-3.5',
          off: 'translate-x-0.5',
        };

      case 'lg':
        return {
          switch: 'h-8 w-14',
          thumb: 'h-6 w-6',
          on: 'translate-x-7',
          off: 'translate-x-1',
        };

      default:
        return {
          switch: 'h-6 w-11',
          thumb: 'h-5 w-5',
          on: 'translate-x-5',
          off: 'translate-x-0.5',
        };
    }
  });

  const handleClick = (): void => {
    const next = !checked;
    checked = next;
    onChange?.(next);
  };
</script>

<button
  type="button"
  role="switch"
  {disabled}
  aria-checked={checked}
  aria-label={ariaLabel}
  data-state={checked ? 'checked' : 'unchecked'}
  class={[
    'cursor-pointer inline-flex shrink-0 items-center rounded-full transition-all duration-200 ease-out disabled:cursor-not-allowed disabled:opacity-50',
    sizes.switch,
    switchTrackClasses,
  ].join(' ')}
  onclick={handleClick}
>
  <span
    class={[
      'rounded-full bg-white shadow-md transition-transform duration-200 ease-out',
      sizes.thumb,
      checked ? sizes.on : sizes.off,
    ].join(' ')}
  ></span>
</button>

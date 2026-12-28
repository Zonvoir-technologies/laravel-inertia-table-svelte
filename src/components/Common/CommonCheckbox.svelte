<script lang="ts">
  import { useTableDarkMode } from '../../config/tableConfig.svelte.js';

  export interface CommonCheckboxProps {
    checked?: boolean;
    disabled?: boolean;
    ariaLabel: string;
    onChange?: (checked: boolean) => void;
    onClick?: (event: MouseEvent) => void;
  }

  let {
    checked = $bindable(false),
    disabled = false,
    ariaLabel,
    onChange,
    onClick,
  }: CommonCheckboxProps = $props();

  const darkState = useTableDarkMode();

  const checkboxClasses = $derived.by(() => {
    const light = checked
      ? 'border-[var(--zt-primary,#0f172a)] bg-[var(--zt-primary,#0f172a)]'
      : 'border-slate-300 bg-white';
    const dark = checked
      ? 'dark:border-[var(--zt-primary,#f8fafc)] dark:bg-[var(--zt-primary,#f8fafc)]'
      : 'dark:border-slate-600 dark:bg-slate-950';
    return darkState.isDark ? `${light} ${dark}` : light;
  });

  const handleChange = (event: Event): void => {
    const target = event.currentTarget as HTMLInputElement;
    checked = target.checked;
    onChange?.(target.checked);
  };
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<label
  class={[
    'relative inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-[6px]',
    disabled ? 'cursor-not-allowed opacity-50' : '',
  ]
    .filter(Boolean)
    .join(' ')}
  onclick={onClick}
>
  <input
    type="checkbox"
    class="absolute inset-0 h-full w-full cursor-pointer appearance-none"
    {checked}
    {disabled}
    aria-label={ariaLabel}
    onchange={handleChange}
  />

  <span
    class={[
      'pointer-events-none flex h-5 w-5 items-center justify-center rounded-[4px] border-2 transition-colors',
      checkboxClasses,
    ].join(' ')}
  >
    {#if checked}
      <svg
        class={[
          'absolute h-3 w-3 text-[var(--zt-primary-foreground,#ffffff)]',
          darkState.isDark ? 'dark:text-[var(--zt-primary-foreground,#020617)]' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        viewBox="0 0 12 12"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M2.5 6.2 4.8 8.5 9.5 3.5"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    {/if}
  </span>
</label>

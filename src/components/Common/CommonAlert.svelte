<script lang="ts">
  import type { Snippet } from 'svelte';
  import CommonButton from './CommonButton.svelte';
  import CommonIcon from './CommonIcon.svelte';
  import { portal } from '../../actions/portal.js';
  import { focusTrap } from '../../actions/focusTrap.js';
  import { useTableDarkMode } from '../../config/tableConfig.svelte.js';

  export interface CommonAlertProps {
    open?: boolean;
    title?: string;
    message?: string;
    buttonLabel?: string;
    icon?: string;
    onOpenChange?: (value: boolean) => void;
    onClose?: () => void;
    children?: Snippet;
  }

  let {
    open = $bindable(false),
    title = 'Done',
    message = '',
    buttonLabel = 'OK',
    icon = 'heroicons:check-circle',
    onOpenChange,
    onClose,
    children,
  }: CommonAlertProps = $props();

  const darkState = useTableDarkMode();

  const close = (): void => {
    if (!open) return;
    open = false;
    onOpenChange?.(false);
    onClose?.();
  };

  $effect(() => {
    if (typeof document === 'undefined') return;
    const onKeydown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && open) {
        close();
      }
    };

    document.addEventListener('keydown', onKeydown);
    return () => document.removeEventListener('keydown', onKeydown);
  });
</script>

{#if open}
  <div
    use:portal={'body'}
    use:focusTrap={{ enabled: open }}
    class={[
      'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4',
      darkState.isDark ? 'dark' : '',
    ]
      .filter(Boolean)
      .join(' ')}
    role="alertdialog"
    aria-modal="true"
    aria-label={title}
    tabindex="-1"
    onclick={(e) => {
      if (e.target === e.currentTarget) {
        close();
      }
    }}
    onkeydown={(e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
      }
    }}
  >
    <div
      class="w-full max-w-md rounded-xl border border-transparent bg-white p-6 shadow-lg dark:border-slate-700 dark:bg-slate-900"
    >
      <div class="flex items-start gap-3">
        <CommonIcon
          {icon}
          class={icon === 'heroicons:exclamation-circle'
            ? 'mt-0.5 size-6 shrink-0 text-red-600 dark:text-red-400'
            : 'mt-0.5 size-6 shrink-0 text-green-600 dark:text-green-400'}
        />

        <div class="min-w-0 flex-1">
          <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h2>
          {#if message}
            <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {message}
            </p>
          {/if}
          {@render children?.()}
        </div>
      </div>

      <div class="mt-6 flex justify-end">
        <CommonButton type="button" color="slate" onclick={close}>
          {buttonLabel}
        </CommonButton>
      </div>
    </div>
  </div>
{/if}

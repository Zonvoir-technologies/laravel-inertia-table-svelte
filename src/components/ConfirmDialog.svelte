<script module lang="ts">
  import type { Snippet } from 'svelte';

  export interface ConfirmDialogProps {
    open?: boolean;
    title?: string;
    message?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: string;
    variantColor?: string;
    onOpenChange?: (value: boolean) => void;
    onConfirm?: () => void;
    onCancel?: () => void;
    children?: Snippet;
  }
</script>

<script lang="ts">
  import { portal } from '../actions/portal.js';
  import { focusTrap } from '../actions/focusTrap.js';
  import CommonButton from './Common/CommonButton.svelte';
  import { usePageScrollLock } from '../hooks/usePageScrollLock.js';
  import { useTableDarkMode } from '../config/tableConfig.svelte.js';

  type DialogResult = 'confirm' | 'cancel';

  let {
    open = $bindable(false),
    title = 'Are you absolutely sure?',
    message = '',
    confirmLabel = 'Continue',
    cancelLabel = 'Cancel',
    variant: _variant,
    variantColor,
    onOpenChange,
    onConfirm,
    onCancel,
    children,
  }: ConfirmDialogProps = $props();

  const { lockPageScroll, unlockPageScroll } = usePageScrollLock();
  const darkState = useTableDarkMode();

  const close = (result: DialogResult): void => {
    open = false;
    onOpenChange?.(false);

    if (result === 'confirm') {
      onConfirm?.();
    } else {
      onCancel?.();
    }
  };

  $effect(() => {
    if (typeof document === 'undefined') return;
    const onKeydown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && open) {
        close('cancel');
      }
    };

    document.addEventListener('keydown', onKeydown);
    return () => document.removeEventListener('keydown', onKeydown);
  });

  $effect(() => {
    if (open) {
      lockPageScroll();
    } else {
      unlockPageScroll();
    }
    return () => {
      unlockPageScroll();
    };
  });
</script>

{#if open}
  <div
    use:portal={'body'}
    use:focusTrap={{ enabled: open, onEscape: () => close('cancel') }}
    class={[
      'zt-confirm-dialog fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4',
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
        close('cancel');
      }
    }}
    onkeydown={(e) => {
      if (e.key === 'Escape') {
        close('cancel');
      }
    }}
  >
    <div class="w-full max-w-md rounded-xl border border-transparent bg-white p-6 shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">
        {title}
      </h2>
      {#if message}
        <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {message}
        </p>
      {/if}
      {@render children?.()}

      <div class="mt-6 flex justify-end gap-2">
        <CommonButton
          variant="outline"
          color="slate"
          onclick={() => close('cancel')}
        >
          {cancelLabel}
        </CommonButton>
        <CommonButton
          color={variantColor}
          onclick={() => close('confirm')}
        >
          {confirmLabel}
        </CommonButton>
      </div>
    </div>
  </div>
{/if}

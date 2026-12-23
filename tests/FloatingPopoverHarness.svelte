<script lang="ts">
  import { untrack } from 'svelte';
  import { useFloatingPopover } from '../src/hooks/useFloatingPopover.svelte';

  let {
    triggerEl,
    popoverEl,
    containerEl,
    isOpenInitially = false,
    defaultWidth,
    defaultHeight,
    onClose,
  }: {
    triggerEl: HTMLElement;
    popoverEl: HTMLElement;
    containerEl: HTMLElement;
    isOpenInitially?: boolean;
    defaultWidth?: number;
    defaultHeight?: number;
    onClose?: () => void;
  } = $props();

  let open = $state(untrack(() => isOpenInitially));

  const api = useFloatingPopover({
    triggerRef: () => triggerEl,
    popoverRef: () => popoverEl,
    containerRef: () => containerEl,
    isOpen: () => open,
    defaultWidth: untrack(() => defaultWidth),
    defaultHeight: untrack(() => defaultHeight),
    onClose: (...args) => onClose?.(...args),
  });

  export function setOpen(next: boolean): void {
    open = next;
  }

  export { api };
</script>

<div></div>

<script lang="ts">
  import {
    useFloatingPosition,
    type FloatingPositionStyle,
  } from '../../src/hooks/useFloatingPosition.svelte';

  let {
    enabled = $bindable(false),
    getStyle,
  }: {
    enabled?: boolean;
    getStyle: (metrics: {
      triggerRect: DOMRect;
      floatingRect: DOMRect;
      viewportWidth: number;
      viewportHeight: number;
    }) => FloatingPositionStyle;
  } = $props();

  let triggerEl = $state<HTMLButtonElement | null>(null);
  let floatingEl = $state<HTMLDivElement | null>(null);

  const api = useFloatingPosition(() => ({
    enabled,
    triggerRef: () => triggerEl,
    floatingRef: () => floatingEl,
    getStyle: (metrics) => getStyle(metrics),
    observeSize: true,
  }));

  export function setEnabled(next: boolean): void {
    enabled = next;
  }

  export function getElements() {
    return { triggerEl, floatingEl };
  }

  export { api };
</script>

<div>
  <button bind:this={triggerEl}>Trigger</button>
  <div bind:this={floatingEl}>Menu</div>
</div>

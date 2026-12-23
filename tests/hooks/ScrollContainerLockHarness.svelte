<script lang="ts">
  import { useScrollContainerLock } from '../../src/hooks/useScrollContainerLock.svelte';

  let triggerEl = $state<HTMLButtonElement | null>(null);
  const scrollLock = useScrollContainerLock(() => triggerEl, '.scroll-lane');

  export { scrollLock };
</script>

<div class="scroll-lane" style="overflow-y: auto; overscroll-behavior-y: auto;">
  <button bind:this={triggerEl} type="button">Open</button>
</div>

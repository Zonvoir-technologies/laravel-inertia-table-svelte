<script lang="ts">
  import type { Snippet } from 'svelte';
  import { portal } from '../../actions/portal.js';
  import { createId } from '../../helpers/createId.js';
  import {
    clamp,
    getTooltipCoordinates,
    tooltipArrowClasses,
    type TooltipCoordinates,
    type TooltipPlacement,
  } from '../../helpers/tooltipPlacements.js';

  export interface CommonTooltipProps {
    text?: string;
    content?: Snippet;
    placement?: TooltipPlacement;
    offset?: number;
    disabled?: boolean;
    children?: Snippet;
  }

  let {
    text = '',
    content,
    placement = 'top',
    offset = 8,
    disabled = false,
    children,
  }: CommonTooltipProps = $props();

  let visible = $state(false);
  let triggerRef = $state<HTMLSpanElement | null>(null);
  let tooltipRef = $state<HTMLDivElement | null>(null);
  let positionStyleText = $state('');
  let frameId: number | null = null;
  const tooltipId = createId('zt-tooltip');

  const updatePosition = (): void => {
    if (!triggerRef || !tooltipRef) {
      return;
    }

    if (frameId !== null) {
      cancelAnimationFrame(frameId);
    }

    frameId = requestAnimationFrame((): void => {
      frameId = null;

      if (!triggerRef || !tooltipRef) {
        return;
      }

      const trigger: DOMRect = triggerRef.getBoundingClientRect();
      const tooltip: DOMRect = tooltipRef.getBoundingClientRect();
      const padding = 8;
      const coordinates: TooltipCoordinates = getTooltipCoordinates(
        placement,
        trigger,
        tooltip,
        offset,
      );

      const top = clamp(coordinates.top, padding, window.innerHeight - tooltip.height - padding);
      const left = clamp(coordinates.left, padding, window.innerWidth - tooltip.width - padding);
      positionStyleText = `top: ${top}px; left: ${left}px`;
    });
  };

  const show = (): void => {
    if (disabled) {
      return;
    }
    visible = true;
  };

  const hide = (): void => {
    visible = false;
  };

  $effect(() => {
    if (!visible) return;
    updatePosition();

    const handleViewport = (): void => {
      updatePosition();
    };

    window.addEventListener('scroll', handleViewport, true);
    window.addEventListener('resize', handleViewport);

    return () => {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
        frameId = null;
      }
      window.removeEventListener('scroll', handleViewport, true);
      window.removeEventListener('resize', handleViewport);
    };
  });

  const arrowClass = $derived(tooltipArrowClasses[placement]);
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<span
  bind:this={triggerRef}
  class="inline-flex"
  onpointerenter={show}
  onpointerleave={hide}
  onfocusin={show}
  onfocusout={hide}
>
  {@render children?.()}
</span>

{#if visible}
  <div
    bind:this={tooltipRef}
    use:portal={'body'}
    id={tooltipId}
    role="tooltip"
    class="pointer-events-none fixed z-[9999] max-w-60 rounded-md bg-zinc-900 px-2.5 py-1.5 text-xs leading-snug text-zinc-50 shadow-lg"
    style={positionStyleText}
  >
    {#if content}
      {@render content()}
    {:else}
      {text}
    {/if}

    <div class={['absolute h-2 w-2 rotate-45 bg-zinc-900', arrowClass].join(' ')}></div>
  </div>
{/if}

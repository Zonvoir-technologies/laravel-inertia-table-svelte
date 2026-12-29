<script lang="ts">
  import type { Snippet } from 'svelte';
  import { portal } from '../../actions/portal.js';
  import {
    useFloatingPosition,
    type FloatingPositionContext,
    type FloatingPositionStyle,
  } from '../../hooks/useFloatingPosition.svelte.js';
  import { useScrollContainerLock } from '../../hooks/useScrollContainerLock.svelte.js';
  import { useTableConfiguration, useTableDarkMode } from '../../config/tableConfig.svelte.js';

  interface PopoverElement extends HTMLElement {
    __parentMenu?: HTMLElement;
    __triggerEl?: HTMLElement;
  }

  export interface CommonDropdownProps {
    align?: 'start' | 'end';
    width?: number;
    offset?: number;
    ariaLabel?: string;
    scrollLockSelector?: string;
    renderTrigger?: Snippet<[{ open: boolean; toggle: () => void; close: () => void }]>;
    children?: Snippet<[{ close: () => void }]>;
  }

  let {
    align = 'end',
    width = 192,
    offset = 8,
    ariaLabel = 'Open menu',
    scrollLockSelector,
    renderTrigger,
    children,
  }: CommonDropdownProps = $props();

  const tableConfig = $derived(useTableConfiguration());
  const darkState = useTableDarkMode();
  let triggerRef = $state<HTMLSpanElement | null>(null);
  let menuRef = $state<HTMLDivElement | null>(null);
  let open = $state(false);
  const viewportPadding = 8;

  const { lock: lockScrollContainer, unlock: unlockScrollContainer } = useScrollContainerLock(
    () => triggerRef,
    () => scrollLockSelector,
  );

  const getMenuStyle = ({
    triggerRect,
    floatingRect,
    viewportWidth,
    viewportHeight,
  }: FloatingPositionContext): FloatingPositionStyle => {
    const menuWidth: number = Math.min(width, viewportWidth - viewportPadding * 2);
    const menuHeight: number = floatingRect.height || 160;
    const spaceRight: number = viewportWidth - triggerRect.left;
    const spaceLeft: number = triggerRect.right;
    const spaceBottom: number = viewportHeight - triggerRect.bottom;
    const spaceTop: number = triggerRect.top;

    let left: number;

    if (align === 'end') {
      const preferredLeft: number = triggerRect.right - menuWidth;

      if (preferredLeft >= viewportPadding) {
        left = preferredLeft;
      } else if (spaceRight >= menuWidth) {
        left = triggerRect.left;
      } else if (spaceLeft >= menuWidth) {
        left = triggerRect.right - menuWidth;
      } else {
        left = triggerRect.left;
      }
    } else {
      const preferredLeft: number = triggerRect.left;

      if (preferredLeft + menuWidth <= viewportWidth - viewportPadding) {
        left = preferredLeft;
      } else if (spaceLeft >= menuWidth) {
        left = triggerRect.right - menuWidth;
      } else {
        left = triggerRect.left;
      }
    }

    left = Math.max(viewportPadding, Math.min(left, viewportWidth - menuWidth - viewportPadding));

    let top: number;

    if (spaceBottom >= menuHeight + offset) {
      top = triggerRect.bottom + offset;
    } else if (spaceTop >= menuHeight + offset) {
      top = triggerRect.top - menuHeight - offset;
    } else if (spaceBottom >= spaceTop) {
      top = triggerRect.bottom + offset;
    } else {
      top = triggerRect.top - menuHeight - offset;
    }

    return {
      position: 'fixed',
      top: `${Math.round(top)}px`,
      left: `${Math.round(left)}px`,
      width: `${menuWidth}px`,
    };
  };

  const floatingPos = useFloatingPosition(() => ({
    enabled: open,
    triggerRef: () => triggerRef,
    floatingRef: () => menuRef,
    getStyle: getMenuStyle,
    observeSize: true,
  }));

  const close = (): void => {
    open = false;
  };

  const toggle = (): void => {
    open = !open;
  };

  $effect(() => {
    if (!open) {
      unlockScrollContainer();
      return;
    }

    lockScrollContainer();

    const handlePointerDown = (event: PointerEvent): void => {
      const target: EventTarget | null = event.target;

      if (!(target instanceof Node)) {
        return;
      }

      if (triggerRef?.contains(target) || menuRef?.contains(target)) {
        return;
      }

      const element: Element | null = target instanceof Element ? target : target.parentElement;
      if (element) {
        const popover = element.closest<PopoverElement>(
          '.zonvoir-datepicker-popover, .zonvoir-daterangepicker-popover, [data-floating-popover], [data-zonvoir-popover]',
        );
        if (popover) {
          const parentMenu = popover.__parentMenu;
          if (parentMenu && (parentMenu === menuRef || menuRef?.contains(parentMenu))) {
            return;
          }
          const triggerEl = popover.__triggerEl;
          if (triggerEl && menuRef?.contains(triggerEl)) {
            return;
          }
          if (
            menuRef?.querySelector(
              '.zonvoir-filter-popover, .zonvoir-datepicker, .zonvoir-daterangepicker, [data-filter-key]',
            )
          ) {
            return;
          }
        }
      }

      close();
    };

    const handleKeydown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') {
        return;
      }

      close();
      triggerRef?.focus();
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeydown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeydown);
      unlockScrollContainer();
    };
  });
</script>

<span bind:this={triggerRef} class="inline-flex">
  {#if renderTrigger}
    {@render renderTrigger({ open, toggle, close })}
  {:else}
    <button
      type="button"
      aria-label={ariaLabel}
      aria-expanded={open}
      aria-haspopup="menu"
      onclick={(e) => {
        e.stopPropagation();
        toggle();
      }}
    >
      {ariaLabel}
    </button>
  {/if}
</span>

{#if open}
  <!-- svelte-ignore a11y_interactive_supports_focus -->
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <div
    bind:this={menuRef}
    use:portal={'body'}
    role="menu"
    class={[
      'zt-dropdown z-[9999] overflow-hidden rounded-lg border py-1 text-left shadow-lg',
      darkState.isDark
        ? ['dark border-slate-700 bg-slate-900 text-slate-100', tableConfig.darkMode.class]
            .filter(Boolean)
            .join(' ')
        : 'border-slate-200 bg-white text-slate-700',
    ].join(' ')}
    data-dark-mode={darkState.isDark ? 'enabled' : 'disabled'}
    data-dark-class={tableConfig.darkMode.class}
    data-dark-attribute={tableConfig.darkMode.attribute}
    style={floatingPos.positionStyleText}
    onclick={(e) => e.stopPropagation()}
  >
    {@render children?.({ close })}
  </div>
{/if}

import { SvelteMap } from 'svelte/reactivity';
import { styleObjectToString, type FloatingPositionStyle } from './useFloatingPosition.svelte';
import { useScrollContainerLock } from './useScrollContainerLock.svelte';

export interface UseFloatingPopoverOptions {
  triggerRef: () => HTMLElement | null | undefined;
  popoverRef: () => HTMLElement | null | undefined;
  containerRef?: () => HTMLElement | null | undefined;
  isOpen: () => boolean;
  defaultWidth?: number;
  defaultHeight?: number;
  scrollLockSelector?: () => string | undefined;
  onClose?: () => void;
}

interface ExtendedPopoverElement extends HTMLElement {
  __triggerEl?: HTMLElement;
  __parentMenu?: Element;
}

export function useFloatingPopover(options: UseFloatingPopoverOptions) {
  let windowWidth = $state(typeof window !== 'undefined' ? window.innerWidth : 1024);
  let isDark = $state(false);
  let floatingStyle = $state<FloatingPositionStyle>({
    position: 'fixed',
    top: '0px',
    left: '0px',
    zIndex: 99999,
  });

  const originalOverflowMap = new SvelteMap<HTMLElement, string>();
  let positionListenersAttached = false;
  const { lock: lockScrollContainer, unlock: unlockScrollContainer } = useScrollContainerLock(
    options.triggerRef,
    options.scrollLockSelector,
  );

  const computeIsDark = (): boolean => {
    if (typeof document === 'undefined') return false;
    const containerEl = options.containerRef?.();
    const triggerEl = options.triggerRef();
    return Boolean(
      containerEl?.closest('.dark') ||
      triggerEl?.closest('.dark') ||
      containerEl?.closest('[data-dark-mode="enabled"]') ||
      triggerEl?.closest('[data-dark-mode="enabled"]') ||
      document.documentElement.classList.contains('dark') ||
      document.body.classList.contains('dark') ||
      document.documentElement.getAttribute('data-theme') === 'dark' ||
      document.documentElement.getAttribute('data-mode') === 'dark' ||
      document.body.getAttribute('data-theme') === 'dark' ||
      document.body.getAttribute('data-mode') === 'dark',
    );
  };

  const ensureParentOverflow = (): void => {
    const startEl = options.containerRef?.() || options.triggerRef();
    if (!startEl) return;
    let el: HTMLElement | null = startEl.parentElement;
    while (el && el !== document.body) {
      if (el.classList.contains('zt-dropdown') || el.classList.contains('zonvoir-filter-popover')) {
        if (!originalOverflowMap.has(el)) {
          originalOverflowMap.set(el, el.style.overflow);
        }
        el.style.setProperty('overflow', 'visible');
      }
      el = el.parentElement;
    }
  };

  const restoreParentOverflow = (): void => {
    originalOverflowMap.forEach((originalOverflow, el) => {
      el.style.setProperty('overflow', originalOverflow);
    });
    originalOverflowMap.clear();
  };

  const updatePlacement = (): void => {
    const triggerEl = options.triggerRef();
    if (!triggerEl || typeof window === 'undefined') return;
    const triggerRect = triggerEl.getBoundingClientRect();
    const popoverEl = options.popoverRef();

    const width = popoverEl?.offsetWidth || (options.defaultWidth ?? 280);
    const height = popoverEl?.offsetHeight || (options.defaultHeight ?? 330);
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let left = triggerRect.left;

    if (left + width > viewportWidth - 16) {
      left = triggerRect.right - width;
    }

    if (left < 16) {
      left = Math.max(16, Math.min(triggerRect.left, viewportWidth - width - 16));
    }

    const spaceBelow = viewportHeight - triggerRect.bottom;
    const spaceAbove = triggerRect.top;
    let top = triggerRect.bottom + 6;

    if (spaceBelow < height && spaceAbove > spaceBelow) {
      top = Math.max(16, triggerRect.top - height - 6);
    }

    floatingStyle = {
      position: 'fixed',
      top: `${Math.round(top)}px`,
      left: `${Math.round(left)}px`,
      zIndex: 99999,
      maxWidth: 'calc(100vw - 32px)',
    };
  };

  const handlePositionUpdate = (): void => {
    if (typeof window !== 'undefined') {
      windowWidth = window.innerWidth;
    }
    if (options.isOpen()) {
      updatePlacement();
    }
  };

  const addPositionListeners = (): void => {
    if (positionListenersAttached || typeof window === 'undefined') return;
    positionListenersAttached = true;
    window.addEventListener('resize', handlePositionUpdate);
    window.addEventListener('scroll', handlePositionUpdate, true);
  };

  const removePositionListeners = (): void => {
    if (!positionListenersAttached || typeof window === 'undefined') return;
    positionListenersAttached = false;
    window.removeEventListener('resize', handlePositionUpdate);
    window.removeEventListener('scroll', handlePositionUpdate, true);
  };

  const updateParentLinks = (): void => {
    const popoverEl = options.popoverRef();
    const triggerEl = options.triggerRef();
    if (popoverEl && triggerEl) {
      const el = popoverEl as ExtendedPopoverElement;
      el.__triggerEl = triggerEl;
      const parentMenu = triggerEl.closest('.zt-dropdown');
      if (parentMenu) {
        el.__parentMenu = parentMenu;
      }
    }
  };

  const handleDocumentClick = (event: MouseEvent | PointerEvent): void => {
    if (!options.isOpen()) return;
    const target = event.target as Node | null;
    if (!target) return;
    if (
      options.containerRef?.()?.contains(target) ||
      options.triggerRef()?.contains(target) ||
      options.popoverRef()?.contains(target)
    ) {
      return;
    }
    options.onClose?.();
  };

  try {
    $effect(() => {
      if (typeof document === 'undefined') return;
      document.addEventListener('pointerdown', handleDocumentClick, true);
      return () => {
        document.removeEventListener('pointerdown', handleDocumentClick, true);
      };
    });

    $effect(() => {
      if (options.isOpen()) {
        lockScrollContainer();
        const initTimer = setTimeout(() => {
          if (typeof window !== 'undefined') {
            windowWidth = window.innerWidth;
          }
          isDark = computeIsDark();
          ensureParentOverflow();
          updatePlacement();
          updateParentLinks();
        }, 0);
        addPositionListeners();
        return () => {
          clearTimeout(initTimer);
        };
      } else {
        unlockScrollContainer();
        restoreParentOverflow();
        removePositionListeners();
      }
    });

    $effect(() => {
      return () => {
        restoreParentOverflow();
        unlockScrollContainer();
        removePositionListeners();
      };
    });
  } catch {
    // Allow calling outside component effect root in unit tests.
  }

  return {
    get windowWidth() {
      return windowWidth;
    },
    get floatingStyle() {
      return floatingStyle;
    },
    get floatingStyleText() {
      return styleObjectToString(floatingStyle);
    },
    get isDark() {
      return isDark;
    },
    updatePlacement,
    addPositionListeners,
    removePositionListeners,
    ensureParentOverflow,
    restoreParentOverflow,
  };
}

export function useScrollContainerLock(
  getTriggerEl: () => HTMLElement | null | undefined,
  getScrollLockSelector?: string | (() => string | undefined),
) {
  let lockedElement: HTMLElement | null = null;
  let originalStyles: {
    overflowY: string;
    overscrollBehaviorY: string;
    scrollbarGutter: string;
  } | null = null;

  const preventScroll = (event: WheelEvent | TouchEvent): void => {
    if (!lockedElement) return;
    const target = event.target as HTMLElement | null;
    if (!target || !lockedElement.contains(target)) {
      return;
    }

    const scrollableChild = target.closest('.overflow-y-auto, .overflow-auto, [data-floating-popover]');
    if (scrollableChild && scrollableChild !== lockedElement) {
      return;
    }

    event.preventDefault();
  };

  const unlock = (): void => {
    if (!lockedElement) return;

    lockedElement.removeEventListener('wheel', preventScroll);
    lockedElement.removeEventListener('touchmove', preventScroll);

    if (originalStyles) {
      lockedElement.style.overflowY = originalStyles.overflowY;
      lockedElement.style.overscrollBehaviorY = originalStyles.overscrollBehaviorY;
      lockedElement.style.scrollbarGutter = originalStyles.scrollbarGutter;
    }

    lockedElement = null;
    originalStyles = null;
  };

  const lock = (): void => {
    const triggerEl = getTriggerEl();
    if (!triggerEl) return;

    unlock();

    const targetSelector =
      typeof getScrollLockSelector === 'function' ? getScrollLockSelector() : getScrollLockSelector;
    const target = targetSelector ? triggerEl.closest<HTMLElement>(targetSelector) : null;
    if (!target) return;

    lockedElement = target;
    originalStyles = {
      overflowY: target.style.overflowY,
      overscrollBehaviorY: target.style.overscrollBehaviorY,
      scrollbarGutter: target.style.scrollbarGutter,
    };

    target.style.scrollbarGutter = 'stable';
    target.style.overscrollBehaviorY = 'contain';
    target.style.overflowY = 'hidden';
    target.addEventListener('wheel', preventScroll, { passive: false });
    target.addEventListener('touchmove', preventScroll, { passive: false });
  };

  try {
    $effect(() => unlock);
  } catch {
    // Allow calling outside component effect root in unit tests.
  }

  return { lock, unlock };
}

export type ScrollContainerLock = ReturnType<typeof useScrollContainerLock>;

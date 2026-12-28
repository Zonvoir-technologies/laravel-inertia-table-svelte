const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export type FocusTrapOptions = {
  enabled?: boolean;
  onEscape?: () => void;
};

export function focusTrap(node: HTMLElement, options: FocusTrapOptions = {}) {
  let activeOptions: FocusTrapOptions = { enabled: true, ...options };
  let previouslyFocused: HTMLElement | null = null;

  const getFocusable = (): HTMLElement[] =>
    Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));

  const focusInitial = (): void => {
    if (typeof document === 'undefined' || !activeOptions.enabled) return;
    if (node.contains(document.activeElement)) return;
    const focusables = getFocusable();
    if (focusables.length > 0) {
      focusables[0].focus();
    } else {
      node.focus();
    }
  };

  const handleKeydown = (event: KeyboardEvent): void => {
    if (!activeOptions.enabled) return;

    if (event.key === 'Escape') {
      activeOptions.onEscape?.();
      return;
    }

    if (event.key !== 'Tab') return;

    const focusables = getFocusable();
    if (focusables.length === 0) {
      event.preventDefault();
      node.focus();
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const current = document.activeElement;

    if (event.shiftKey && (current === first || current === node || !node.contains(current))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (current === last || !node.contains(current))) {
      event.preventDefault();
      first.focus();
    }
  };

  if (typeof document !== 'undefined' && activeOptions.enabled) {
    previouslyFocused = document.activeElement as HTMLElement | null;
    queueMicrotask(focusInitial);
    node.addEventListener('keydown', handleKeydown);
  }

  return {
    update(nextOptions: FocusTrapOptions = {}) {
      const wasEnabled = Boolean(activeOptions.enabled);
      activeOptions = { enabled: true, ...nextOptions };
      if (!wasEnabled && activeOptions.enabled && typeof document !== 'undefined') {
        previouslyFocused = document.activeElement as HTMLElement | null;
        node.addEventListener('keydown', handleKeydown);
        queueMicrotask(focusInitial);
      } else if (wasEnabled && !activeOptions.enabled) {
        node.removeEventListener('keydown', handleKeydown);
        previouslyFocused?.focus?.();
        previouslyFocused = null;
      }
    },
    destroy() {
      node.removeEventListener('keydown', handleKeydown);
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
      previouslyFocused = null;
    },
  };
}

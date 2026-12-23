export type FloatingPositionStyle = {
  position?: string;
  top?: string;
  left?: string;
  right?: string;
  bottom?: string;
  minWidth?: string;
  maxWidth?: string;
  width?: string;
  zIndex?: number | string;
  [key: string]: string | number | undefined;
};

export type FloatingPositionContext = {
  triggerRect: DOMRect;
  floatingRect: DOMRect;
  viewportWidth: number;
  viewportHeight: number;
};

export type UseFloatingPositionOptions = {
  enabled: boolean;
  triggerRef: () => HTMLElement | null | undefined;
  floatingRef: () => HTMLElement | null | undefined;
  getStyle: (context: FloatingPositionContext) => FloatingPositionStyle;
  observeSize?: boolean;
};

export type UseFloatingPositionReturn = {
  readonly positionStyle: FloatingPositionStyle;
  readonly positionStyleText: string;
  updatePosition: () => Promise<void>;
  addPositionListeners: () => void;
  removePositionListeners: () => void;
};

export function styleObjectToString(style: FloatingPositionStyle): string {
  return Object.entries(style)
    .filter(([, val]) => val !== undefined && val !== null && val !== '')
    .map(([key, val]) => {
      const kebab = key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
      return `${kebab}: ${val}`;
    })
    .join('; ');
}

export function useFloatingPosition(
  options: UseFloatingPositionOptions | (() => UseFloatingPositionOptions),
): UseFloatingPositionReturn {
  const getOptions = () => (typeof options === 'function' ? options() : options);

  let positionStyle = $state<FloatingPositionStyle>({});
  let frameId: number | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let listening = false;

  const cancelPendingFrame = (): void => {
    if (frameId === null) {
      return;
    }

    cancelAnimationFrame(frameId);
    frameId = null;
  };

  const updatePosition = async (): Promise<void> => {
    if (!getOptions().enabled) {
      return;
    }

    await Promise.resolve();
    cancelPendingFrame();

    frameId = requestAnimationFrame((): void => {
      frameId = null;

      const { enabled, triggerRef, floatingRef, getStyle } = getOptions();
      const trigger: HTMLElement | null = triggerRef() ?? null;
      const floating: HTMLElement | null = floatingRef() ?? null;

      if (!enabled || !trigger || !floating) {
        return;
      }

      positionStyle = getStyle({
        triggerRect: trigger.getBoundingClientRect(),
        floatingRect: floating.getBoundingClientRect(),
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      });
    });
  };

  const handleViewportChange = (): void => {
    void updatePosition();
  };

  const addPositionListeners = (): void => {
    if (listening || typeof window === 'undefined') {
      return;
    }

    listening = true;
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);

    const opts = getOptions();
    const floatingEl = opts.floatingRef();
    if (opts.observeSize && floatingEl && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleViewportChange);
      resizeObserver.observe(floatingEl);
    }
  };

  const removePositionListeners = (): void => {
    if (!listening || typeof window === 'undefined') {
      return;
    }

    listening = false;
    window.removeEventListener('resize', handleViewportChange);
    window.removeEventListener('scroll', handleViewportChange, true);
    resizeObserver?.disconnect();
    resizeObserver = null;
    cancelPendingFrame();
  };

  try {
    $effect(() => {
      const enabled = getOptions().enabled;
      if (enabled) {
        void updatePosition();
        addPositionListeners();
      } else {
        removePositionListeners();
      }

      return () => {
        removePositionListeners();
      };
    });
  } catch {
    // Allow calling outside component effect root in unit tests.
  }

  return {
    get positionStyle() {
      return positionStyle;
    },
    get positionStyleText() {
      return styleObjectToString(positionStyle);
    },
    updatePosition,
    addPositionListeners,
    removePositionListeners,
  };
}

export type ScreenBreakpoint = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

export const defaultBreakpoints: Record<ScreenBreakpoint, number> = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
};

export type UseScreenSizeOptions = {
  breakpoints?: Partial<Record<ScreenBreakpoint, number>> & Record<string, number>;
  largeScreenBreakpoint?:
    | ScreenBreakpoint
    | number
    | (() => ScreenBreakpoint | number);
  defaultWidth?: number;
  defaultHeight?: number;
};

export type UseScreenSizeReturn = {
  readonly width: number;
  readonly height: number;
  readonly isMobile: boolean;
  readonly isTablet: boolean;
  readonly isDesktop: boolean;
  readonly isLargeScreen: boolean;
  readonly isSmallScreen: boolean;
  readonly isSm: boolean;
  readonly isMd: boolean;
  readonly isLg: boolean;
  readonly isXl: boolean;
  readonly is2Xl: boolean;
  greaterOrEqual: (breakpoint: ScreenBreakpoint | number) => boolean;
  smaller: (breakpoint: ScreenBreakpoint | number) => boolean;
  between: (min: ScreenBreakpoint | number, max: ScreenBreakpoint | number) => boolean;
  cleanup: () => void;
};

let sharedDimensions = $state({
  width: typeof window !== 'undefined' ? window.innerWidth : 1024,
  height: typeof window !== 'undefined' ? window.innerHeight : 768,
});

let sharedListenerCount = 0;

const updateSharedDimensions = (): void => {
  if (typeof window !== 'undefined') {
    const nextWidth = window.innerWidth;
    const nextHeight = window.innerHeight;
    if (nextWidth !== sharedDimensions.width || nextHeight !== sharedDimensions.height) {
      sharedDimensions = { width: nextWidth, height: nextHeight };
    }
  }
};

const setupSharedListener = (): void => {
  if (typeof window === 'undefined') return;
  if (sharedListenerCount === 0) {
    updateSharedDimensions();
    window.addEventListener('resize', updateSharedDimensions, { passive: true });
    window.addEventListener('orientationchange', updateSharedDimensions, { passive: true });
  }
  sharedListenerCount++;
};

const removeSharedListener = (): void => {
  if (typeof window === 'undefined') return;
  sharedListenerCount = Math.max(0, sharedListenerCount - 1);
  if (sharedListenerCount === 0) {
    window.removeEventListener('resize', updateSharedDimensions);
    window.removeEventListener('orientationchange', updateSharedDimensions);
  }
};

export const setScreenSize = (width: number, height = 768): void => {
  sharedDimensions = { width, height };
  if (typeof window !== 'undefined') {
    try {
      Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: width });
      Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: height });
    } catch {
      // In some environments, innerWidth might not be re-definable
    }
  }
};

export const resetScreenSize = (): void => {
  if (typeof window !== 'undefined') {
    sharedDimensions = { width: window.innerWidth, height: window.innerHeight };
  } else {
    sharedDimensions = { width: 1024, height: 768 };
  }
};

export function useScreenSize(
  options: UseScreenSizeOptions | (() => UseScreenSizeOptions) = {},
): UseScreenSizeReturn {
  const getOptions = () => (typeof options === 'function' ? options() : options);

  setupSharedListener();

  try {
    $effect(() => {
      return () => {
        removeSharedListener();
      };
    });
  } catch {
    // Allow calling outside component effect root in unit tests.
  }

  const mergedBreakpoints = $derived<Record<string, number>>({
    ...defaultBreakpoints,
    ...(getOptions().breakpoints ?? {}),
  });

  const resolveBreakpointValue = (bp: ScreenBreakpoint | number): number => {
    if (typeof bp === 'number') {
      return bp;
    }
    return mergedBreakpoints[bp] ?? defaultBreakpoints[bp as ScreenBreakpoint] ?? 0;
  };

  const largeThreshold = $derived.by(() => {
    const lsb = getOptions().largeScreenBreakpoint;
    const raw = typeof lsb === 'function' ? lsb() : lsb;
    return raw !== undefined && raw !== null
      ? resolveBreakpointValue(raw)
      : (mergedBreakpoints.lg ?? 1024);
  });

  const greaterOrEqual = (bp: ScreenBreakpoint | number): boolean =>
    sharedDimensions.width >= resolveBreakpointValue(bp);

  const smaller = (bp: ScreenBreakpoint | number): boolean =>
    sharedDimensions.width < resolveBreakpointValue(bp);

  const between = (min: ScreenBreakpoint | number, max: ScreenBreakpoint | number): boolean =>
    sharedDimensions.width >= resolveBreakpointValue(min) && sharedDimensions.width < resolveBreakpointValue(max);

  return {
    get width() {
      return sharedDimensions.width;
    },
    get height() {
      return sharedDimensions.height;
    },
    get isMobile() {
      return sharedDimensions.width < (mergedBreakpoints.md ?? 768);
    },
    get isTablet() {
      return sharedDimensions.width >= (mergedBreakpoints.md ?? 768) && sharedDimensions.width < (mergedBreakpoints.lg ?? 1024);
    },
    get isDesktop() {
      return sharedDimensions.width >= (mergedBreakpoints.lg ?? 1024);
    },
    get isLargeScreen() {
      return sharedDimensions.width >= largeThreshold;
    },
    get isSmallScreen() {
      return sharedDimensions.width < largeThreshold;
    },
    get isSm() {
      return sharedDimensions.width >= (mergedBreakpoints.sm ?? 640);
    },
    get isMd() {
      return sharedDimensions.width >= (mergedBreakpoints.md ?? 768);
    },
    get isLg() {
      return sharedDimensions.width >= (mergedBreakpoints.lg ?? 1024);
    },
    get isXl() {
      return sharedDimensions.width >= (mergedBreakpoints.xl ?? 1280);
    },
    get is2Xl() {
      return sharedDimensions.width >= (mergedBreakpoints['2xl'] ?? 1536);
    },
    greaterOrEqual,
    smaller,
    between,
    cleanup: removeSharedListener,
  };
}

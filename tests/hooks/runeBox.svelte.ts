export function createRuneBox<T>(initial: T) {
  let value = $state<T>(initial);
  return {
    get value(): T {
      return value;
    },
    set value(next: T) {
      value = next;
    },
  };
}

export function mountHook<T>(fn: () => T): { result: T; unmount: () => void } {
  let result!: T;
  const unmount = $effect.root(() => {
    result = fn();
  });
  return { result, unmount };
}

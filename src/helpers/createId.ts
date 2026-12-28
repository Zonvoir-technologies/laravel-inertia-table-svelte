let nextId = 0;

/** Generate a unique element ID compatible with Svelte 5.0+ (where `$props.id()` is unavailable). */
export const createId = (prefix = 'zt'): string => `${prefix}-${++nextId}`;

import type { ActionReturn } from 'svelte/action';

export type PortalTarget = HTMLElement | string | false;

const resolveTarget = (target: PortalTarget): HTMLElement | null => {
  if (target === false || typeof document === 'undefined') {
    return null;
  }

  if (typeof target === 'string') {
    return document.querySelector<HTMLElement>(target);
  }

  return target;
};

export function portal(
  node: HTMLElement,
  target: PortalTarget = 'body',
): ActionReturn<PortalTarget> {
  let placeholder: Comment | null = null;

  const move = (nextTarget: PortalTarget): void => {
    const destination = resolveTarget(nextTarget);

    if (!destination) {
      if (placeholder && placeholder.parentNode) {
        placeholder.parentNode.insertBefore(node, placeholder);
        placeholder.parentNode.removeChild(placeholder);
        placeholder = null;
      }
      return;
    }

    if (!placeholder && node.parentNode) {
      placeholder = document.createComment('zt-portal');
      node.parentNode.insertBefore(placeholder, node);
    }

    if (node.parentNode !== destination) {
      destination.appendChild(node);
    }
  };

  move(target);

  return {
    update(nextTarget: PortalTarget = 'body') {
      move(nextTarget);
    },
    destroy() {
      if (node.parentNode) {
        node.parentNode.removeChild(node);
      }
      if (placeholder && placeholder.parentNode) {
        placeholder.parentNode.removeChild(placeholder);
      }
      placeholder = null;
    },
  };
}

<script module lang="ts">
  export interface KanbanViewSwitcherProps {
    activeView?: string;
    availableViews?: string[];
    onUpdateActiveView?: (view: string) => void;
    onChange?: (view: string) => void;
  }
</script>

<script lang="ts">
  import { useTableConfiguration, type TableIcon } from '../../config/tableConfig.svelte.js';
  import CommonIcon from '../Common/CommonIcon.svelte';

  let {
    activeView = $bindable('table'),
    availableViews = ['table', 'kanban'],
    onUpdateActiveView,
    onChange,
  }: KanbanViewSwitcherProps = $props();

  const tableConfig = $derived(useTableConfiguration());
  const isAvailable = $derived(Array.isArray(availableViews) && availableViews.length > 1);

  const selectView = (view: string): void => {
    if (view === activeView) {
      return;
    }
    activeView = view;
    onUpdateActiveView?.(view);
    onChange?.(view);
  };

  const handleKeyDown = (event: KeyboardEvent, currentIndex: number): void => {
    if (!availableViews || availableViews.length <= 1) {
      return;
    }

    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      nextIndex = (currentIndex + 1) % availableViews.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      nextIndex = (currentIndex - 1 + availableViews.length) % availableViews.length;
    } else if (event.key === 'Home') {
      event.preventDefault();
      nextIndex = 0;
    } else if (event.key === 'End') {
      event.preventDefault();
      nextIndex = availableViews.length - 1;
    } else {
      return;
    }

    const nextView = availableViews[nextIndex];
    if (nextView) {
      selectView(nextView);
    }
  };

  const viewLabel = (view: string): string => {
    if (view === 'table') {
      return tableConfig.labels.viewTable ?? 'Table';
    }
    if (view === 'kanban') {
      return tableConfig.labels.viewKanban ?? 'Kanban';
    }
    return view.charAt(0).toUpperCase() + view.slice(1);
  };

  const viewIcon = (view: string): TableIcon | null => {
    if (view === 'table') {
      return tableConfig.icons.viewTable ?? 'heroicons:table-cells';
    }
    if (view === 'kanban') {
      return tableConfig.icons.viewKanban ?? 'heroicons:view-columns';
    }
    return null;
  };
</script>

{#if isAvailable}
  <div
    class={tableConfig.classes.viewSwitcher}
    role="tablist"
    aria-label={tableConfig.labels.viewSwitcher ?? 'View switcher'}
    data-test="kanban-view-switcher"
  >
    {#each availableViews as view, index (view)}
      {@const icon = viewIcon(view)}
      {@const isActive = activeView === view}
      <button
        type="button"
        role="tab"
        aria-selected={isActive}
        tabindex={isActive ? 0 : -1}
        class={[
          tableConfig.classes.viewSwitcherButton,
          isActive
            ? tableConfig.classes.viewSwitcherButtonActive
            : tableConfig.classes.viewSwitcherButtonInactive,
        ].join(' ')}
        data-test={`view-switcher-${view}`}
        onclick={() => selectView(view)}
        onkeydown={(event) => handleKeyDown(event, index)}
      >
        {#if icon}
          <CommonIcon {icon} class="h-3.5 w-3.5" aria-hidden="true" />
        {/if}
        <span>{viewLabel(view)}</span>
      </button>
    {/each}
  </div>
{/if}

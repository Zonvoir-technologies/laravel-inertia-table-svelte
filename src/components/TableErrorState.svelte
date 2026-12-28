<script module lang="ts">
  import type { TableAction, TableErrorRetryAction } from '../types/table.js';

  export type TableErrorStateProps = {
    title?: string | null;
    message?: string | null;
    icon?: string | null;
    retry?: boolean | TableErrorRetryAction;
    action?: TableAction | null;
    colspan?: number;
    onRetry?: () => void;
  };
</script>

<script lang="ts">
  import CommonButton from './Common/CommonButton.svelte';
  import CommonIcon from './Common/CommonIcon.svelte';
  import TableActions from './TableActions.svelte';
  import { useTableConfiguration } from '../config/tableConfig.svelte.js';

  let {
    title = null,
    message = null,
    icon = null,
    retry = true,
    action = null,
    colspan = 1,
    onRetry,
  }: TableErrorStateProps = $props();

  const tableConfig = $derived(useTableConfiguration());

  const retryConfig = $derived<TableErrorRetryAction | null>(
    !retry ? null : typeof retry === 'object' ? retry : {},
  );

  const resolvedTitle = $derived(title ?? tableConfig.labels.errorTitle);
  const resolvedMessage = $derived(message ?? tableConfig.labels.errorMessage);
  const resolvedIcon = $derived(icon ?? 'error');
</script>

<tbody>
  <tr>
    <td {colspan} class={tableConfig.classes.errorCell}>
      <div class={tableConfig.classes.errorContent}>
        {#if resolvedIcon}
          <CommonIcon icon={resolvedIcon} class="h-8 w-8 text-red-500" />
        {/if}
        <div class="space-y-1">
          {#if resolvedTitle}
            <p class="text-sm font-medium text-slate-900">{resolvedTitle}</p>
          {/if}
          {#if resolvedMessage}
            <p class="text-sm text-slate-500">{resolvedMessage}</p>
          {/if}
        </div>
        {#if retryConfig || action}
          <div class="flex flex-wrap items-center justify-center gap-2">
            {#if retryConfig}
              <CommonButton
                type="button"
                variant="outline"
                color="neutral"
                size="sm"
                leadingIcon={retryConfig.icon ?? 'retry'}
                onclick={onRetry}
              >
                {retryConfig.label ?? tableConfig.labels.tryAgain}
              </CommonButton>
            {/if}
            {#if action}
              <TableActions actions={[action]} />
            {/if}
          </div>
        {/if}
      </div>
    </td>
  </tr>
</tbody>

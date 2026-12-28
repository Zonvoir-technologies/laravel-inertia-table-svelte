<script module lang="ts">
  export type LoadingStateProps = {
    colspan?: number;
    message?: string;
  };
</script>

<script lang="ts">
  import { useTableConfiguration } from '../config/tableConfig.svelte.js';

  let {
    colspan = 1,
    message,
  }: LoadingStateProps = $props();

  const tableConfig = $derived(useTableConfiguration());
  const resolvedMessage = $derived(message ?? tableConfig.labels.loading);
</script>

<tbody>
  <tr>
    <td {colspan} class={tableConfig.classes.loadingCell}>
      <div class={tableConfig.classes.loadingContent}>
        <span class="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700"></span>
        <span>{resolvedMessage}</span>
      </div>
    </td>
  </tr>
</tbody>

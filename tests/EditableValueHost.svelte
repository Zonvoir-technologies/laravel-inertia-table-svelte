<script lang="ts">
  import EditableValue, { type EditableValueProps } from '../src/components/EditableValue.svelte';

  let {
    label = '',
    ...props
  }: EditableValueProps & { label?: string } = $props();
</script>

<EditableValue {...props}>{label}</EditableValue>

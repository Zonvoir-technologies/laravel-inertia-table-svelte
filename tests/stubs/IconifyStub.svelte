<script lang="ts">
  let {
    icon = '',
    class: className = undefined,
    ssr: _ssr = undefined,
    ...rest
  }: {
    icon?: string;
    class?: string;
    ssr?: boolean;
    [key: string]: unknown;
  } = $props();
</script>

<svg data-icon={icon} class={className} {...rest}></svg>

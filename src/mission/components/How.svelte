<script lang="ts">
  /* A panel's long explanation, folded under "How it works" until the reader opens it: the panel opens with its one-sentence lead
     and its controls, and the rest is a press away. A native <details>, so the keyboard and a screen reader have it as they have
     any disclosure. */
  import type { Snippet } from 'svelte';
  import * as W from '../../lib/text/mission/words';

  let { children }: { children: Snippet } = $props();
</script>

<details class="how"><summary>{W.HOW}</summary><div class="body">{@render children()}</div></details>

<style>
  summary { width: max-content; min-height: 28px; display: flex; align-items: center; gap: 6px; font-size: var(--fs-1); color: var(--link); cursor: pointer; }
  summary:hover { text-decoration: underline; }
  .body { display: grid; gap: var(--space-2); padding-top: var(--space-1); }
  @media (pointer: coarse) { summary { min-height: var(--tap); } }
</style>

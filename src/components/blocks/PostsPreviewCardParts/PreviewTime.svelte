<script lang="ts">
  import { dateString } from '#/lib/helper';
  import type { PostPreview } from '#/types/collections';

  interface Props {
    post: PostPreview;
  }

  let { post }: Props = $props();
</script>

<div class="card-actions text-xs">
  <span class="mr-auto">{dateString(post.date)}</span>
  {#if post.readingTime !== undefined}
    <span>{post.readingTime}</span>
  {/if}
</div>

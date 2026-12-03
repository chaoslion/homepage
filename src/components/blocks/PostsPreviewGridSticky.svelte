<script lang="ts">
  import type { ClassValue } from 'svelte/elements';

  import { Grid } from '#/components/ui';
  import type { PostPreview } from '#/types/collections';

  import PostsPreviewCardSticky from './PostsPreviewCardSticky.svelte';

  interface Props {
    posts: PostPreview[];
    class?: ClassValue;
  }
  let { posts, class: className }: Props = $props();
</script>

<Grid class={className}>
  {#each posts as post (post.slug)}
    <PostsPreviewCardSticky {post} />
  {/each}
</Grid>

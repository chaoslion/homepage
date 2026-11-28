<script lang="ts">
  import { Grid } from '#/components/ui';
  import type { PostPreview } from '#/types/collections';

  import PostsPreviewCardSticky from './PostsPreviewCardSticky.svelte';

  interface Props {
    // already filtered and limited on the server
    posts: PostPreview[];
  }
  let { posts }: Props = $props();
</script>

<Grid>
  {#each posts as post (post.slug)}
    <PostsPreviewCardSticky {post} />
  {/each}
</Grid>

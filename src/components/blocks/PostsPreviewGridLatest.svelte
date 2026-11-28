<script lang="ts">
  import { Grid } from '#/components/ui';
  import type { PostPreview } from '#/types/collections';

  import PostsPreviewCardMulti from './PostsPreviewCardMulti.svelte';
  import PostsPreviewCardSingle from './PostsPreviewCardSingle.svelte';

  interface Props {
    // already grouped and limited on the server (groupPostsBySeriesBurst)
    groups: PostPreview[][];
  }
  let { groups }: Props = $props();
</script>

<Grid>
  {#each groups as group (group[0]!.slug)}
    {#if group.length === 1}
      <PostsPreviewCardSingle post={group[0]!} />
    {:else}
      <PostsPreviewCardMulti posts={group} />
    {/if}
  {/each}
</Grid>

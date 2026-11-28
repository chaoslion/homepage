<script lang="ts">
  import type { PostPreview } from '#/types/collections';

  import PostsPreviewCard from './PostsPreviewCard.svelte';
  import {
    PreviewMeta,
    PreviewSummary,
    PreviewTags,
    PreviewTime,
  } from './PostsPreviewCardParts';

  interface Props {
    post: PostPreview;
  }

  let { post }: Props = $props();
</script>

<PostsPreviewCard>
  <PreviewMeta {post} />
  <PreviewTime {post} />
  <PreviewSummary {post} />
  <PreviewTags {post} />
</PostsPreviewCard>

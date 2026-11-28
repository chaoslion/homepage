<script lang="ts">
  import { Anchor } from '#/components/ui';
  import type { PostPreview } from '#/types/collections';
  import { siteConfig } from '#content';

  import PostsPreviewCard from './PostsPreviewCard.svelte';
  import { PreviewCover, PreviewSummary } from './PostsPreviewCardParts';

  interface Props {
    post: PostPreview;
  }

  let { post }: Props = $props();
</script>

<Anchor
  href={post.href}
  class={['group mx-auto w-full', siteConfig.posts.previewCoverClass]}
>
  <PostsPreviewCard>
    {#snippet image()}
      <figure class="[overflow-anchor:none]">
        <PreviewCover {post} />
      </figure>
    {/snippet}

    <h2 class="card-title group-hover:text-primary transition-colors">
      {post.title}
    </h2>
    <PreviewSummary {post} />
  </PostsPreviewCard>
</Anchor>

<script lang="ts">
  import type { PostPreview } from '#/types/collections';

  interface Props {
    post: PostPreview;
  }

  let { post }: Props = $props();
</script>

<p class="text-base-content/75 mt-2 leading-relaxed">
  {post.summary}
</p>

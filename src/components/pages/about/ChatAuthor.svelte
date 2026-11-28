<script lang="ts">
  import type { Snippet } from 'svelte';

  import { Image } from '#/components/ui';
  import type { ImagePreview } from '#/types/collections';
  import { siteConfig } from '#content';

  import Chat from './Chat.svelte';

  interface Props {
    avatar: ImagePreview;
    context?: string;
    children: Snippet;
  }

  let { avatar: authorAvatar, context, children }: Props = $props();
</script>

<Chat
  class="chat-start"
  avatarClass="avatar-online"
  bubbleClass="chat-bubble-neutral"
  name={siteConfig.authorName}
  status={context}
>
  {#snippet avatar()}
    <div class="w-10 rounded-full">
      <Image src={authorAvatar} label="Author Avatar" />
    </div>
  {/snippet}
  <div
    class={[
      'text-neutral-content',
      'prose',
      'prose-p:text-neutral-content prose-p:leading-relaxed prose-p:my-0',
      'prose-strong:text-neutral-content',
      'prose-a:text-neutral-content',
    ]}
  >
    {@render children()}
  </div>
</Chat>

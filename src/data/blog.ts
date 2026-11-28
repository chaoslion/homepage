import path from 'node:path';
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import {
  getCollection,
  getEntries,
  getEntry,
  render,
  type CollectionEntry,
} from 'astro:content';
import string from '@poppinss/string';
import getReadingTime from 'reading-time';

import { isHrefFile, replaceHrefFile } from '#/lib/anchor';
import { toImagePreview } from '#/lib/helper';
import {
  type BlogPostContent,
  type CategoriesCollectionItem,
  type PostPreview,
  type PostsCollectionItem,
  type ResourceCollectionItem,
  type SeriesCollectionItem,
  type TagsCollectionItem,
} from '#/types/collections';
import { siteConfig } from '#content';
import { BlogPluginDataKey, type BlogPluginData } from '#plugins-satteri';

const postCoverImagesFallback = import.meta.glob<ImageMetadata>(
  '#/assets/unsplash/*.jpg',
  { import: 'default' },
);

function getResourceCollectionItem(
  i: CollectionEntry<'blog-resources'>,
): ResourceCollectionItem {
  const finalHref = isHrefFile(i.data.href)
    ? replaceHrefFile(i.data.href)
    : i.data.href;
  return {
    id: i.id,
    href: finalHref,
    label: i.data.label,
    forceListing: i.data.forceListing,
  };
}

function getSeriesCollectionItem(
  i: CollectionEntry<'blog-series'>,
): SeriesCollectionItem {
  return {
    id: i.id,
    title: i.data.title ?? string.titleCase(i.id),
    href: `/explore/series-${i.id}`,
    description: i.data.description,
  };
}

function getCategoriesCollectionItem(
  i: CollectionEntry<'blog-categories'>,
): CategoriesCollectionItem {
  return {
    id: i.id,
    description: i.data.description,
    icon: i.data.icon,
    title: i.data.title ?? string.titleCase(i.id),
    href: `/explore/category-${i.id}`,
  };
}

function getTagsCollectionItem(
  i: CollectionEntry<'blog-tags'>,
): TagsCollectionItem {
  return {
    id: i.id,
    title: i.data.title ?? string.titleCase(i.id),
    href: `/explore/tag-${i.id}`,
  };
}

export async function getResourcesCollection(): Promise<
  Map<string, ResourceCollectionItem>
> {
  const collection = await getCollection('blog-resources');
  const idByLabel = new Map<string, string>();
  return collection.reduce((map, item) => {
    const resource = getResourceCollectionItem(item);
    const duplicate = idByLabel.get(resource.label);
    if (duplicate) {
      throw new Error(
        `Resource label "${resource.label}" is used by both ${duplicate} and ${resource.id}`,
      );
    }
    idByLabel.set(resource.label, resource.id);
    map.set(item.id, resource);
    return map;
  }, new Map<string, ResourceCollectionItem>());
}

export async function getResourcesCollectionItem(
  id: string,
): Promise<ResourceCollectionItem> {
  const collection = await getResourcesCollection();
  if (!collection.has(id)) {
    throw new Error(`Resource Collection item not found: ${id}`);
  }
  return collection.get(id)!;
}

export async function getSeriesCollection(): Promise<SeriesCollectionItem[]> {
  const collection = await getCollection('blog-series');
  return collection
    .toSorted((l, r) => l.id.localeCompare(r.id))
    .map(getSeriesCollectionItem);
}

export async function getCategoriesCollection(): Promise<
  CategoriesCollectionItem[]
> {
  const collection = await getCollection('blog-categories');
  return collection
    .toSorted((l, r) => l.id.localeCompare(r.id))
    .map(getCategoriesCollectionItem);
}

export async function getTagsCollection(): Promise<TagsCollectionItem[]> {
  const collection = await getCollection('blog-tags');
  return collection
    .toSorted((l, r) => l.id.localeCompare(r.id))
    .map(getTagsCollectionItem);
}

class ResourcesUsageError extends Error {
  constructor(file: string, line: number, column: number, message: string) {
    super(`${file}:${line}:${column} ${message}`);
  }
}

async function renderBlogPostCollection(
  item: CollectionEntry<'blog-posts'>,
): Promise<BlogPostContent> {
  const postArtifact = await render(item);
  const blogPluginData: BlogPluginData = postArtifact.remarkPluginFrontmatter[
    BlogPluginDataKey
  ] as BlogPluginData;

  const postFile = item.filePath ? path.resolve(item.filePath) : item.id;
  // check: an inline URL that is also a resource must use res:// instead
  const normalizeHref = (href: string) => href.replace(/\/+$/, '');
  const resources = [...(await getResourcesCollection()).values()];
  const resourceIdByHref = new Map(
    resources.map((r) => [normalizeHref(r.href), r.id]),
  );
  for (const [href, location] of Object.entries(
    blogPluginData.externalLinksConsumedFirst,
  )) {
    const resourceId = resourceIdByHref.get(normalizeHref(href));
    if (resourceId) {
      throw new ResourcesUsageError(
        postFile,
        location.line,
        location.column,
        `${href} is in resources.yaml, use res://${resourceId}`,
      );
    }
  }

  // check: resources used before they are linked
  const labelMatchers = resources
    .filter((r) => r.label.trim().length > 0)
    .toSorted((l, r) => r.label.length - l.label.length)
    .map((r) => ({
      resource: r,
      re: new RegExp(
        `(?<![\\p{L}\\p{N}])${RegExp.escape(r.label)}(?![\\p{L}\\p{N}])`,
        'gu',
      ),
    }));
  for (const block of blogPluginData.rawParagraphBlocks) {
    let remaining = block.text;
    for (const { resource, re } of labelMatchers) {
      remaining = remaining.replace(re, (match) => {
        const link = blogPluginData.resourceConsumedFirst[resource.id];
        const linkedBefore =
          link &&
          (link.line < block.line ||
            (link.line === block.line && link.column < block.column));
        if (!linkedBefore) {
          const linkedLater = link
            ? ` ${postFile}:${link.line}:${link.column}`
            : '';
          throw new ResourcesUsageError(
            postFile,
            block.line,
            block.column,
            `"${match}" in prose before${link ? '' : ' any'} res:// link${linkedLater}`,
          );
        }
        return '\0'.repeat(match.length);
      });
    }
  }

  return {
    artifact: postArtifact,
    externalLinksConsumed: blogPluginData.externalLinksConsumed,
    resourcesConsumed: blogPluginData.resourcesConsumed,
  };
}

export function getBlogPostHref(id: string): string {
  return `/posts/${id}`;
}

export async function getBlogPostsCollection(): Promise<PostsCollectionItem[]> {
  const collection: PostsCollectionItem[] = [];
  const categoriesCollection = await getCategoriesCollection();
  const coversFallback = await Promise.all(
    Object.entries(postCoverImagesFallback).map(async ([p, loader]) => ({
      path: p,
      image: await loader(),
    })),
  );

  const coversFallbackByCategory: Record<
    string,
    { index: number; covers: ImageMetadata[] }
  > = Object.fromEntries(
    categoriesCollection.map((category) => [
      category.id,
      {
        index: 0,
        covers: coversFallback
          .filter(({ path: imagePath }) =>
            path.basename(imagePath).startsWith(category.id),
          )
          .map(({ image }) => image),
      },
    ]),
  );

  for (const item of await getCollection('blog-posts')) {
    const [postDateYear, postDateMonth, postDateDay] = item.id.split('-', 3);
    const postIdTimestampPrefix = `${postDateYear}-${postDateMonth}-${postDateDay}`;
    const postIdTimestampPrefixLength = `${postIdTimestampPrefix}-`.length;

    const postDate = new Date(`${postIdTimestampPrefix}T13:37:00`);

    const categoryCollectionItem = await getEntry(item.data.category);
    if (categoryCollectionItem === undefined) {
      throw new Error(`Category not found: ${item.data.category.id}`);
    }
    const taxCategory = getCategoriesCollectionItem(categoryCollectionItem);

    const tagsCollectinItem = await getEntries(item.data.tags);
    tagsCollectinItem.forEach((tag, index) => {
      if (tag === undefined) {
        throw new Error(`Tag not found: ${item.data.tags[index].id}`);
      }
    });
    const taxTags = tagsCollectinItem.map(getTagsCollectionItem);

    let taxSeries: SeriesCollectionItem | undefined;
    if (item.data.series) {
      const seriesCollectionItem = await getEntry(item.data.series);
      if (seriesCollectionItem === undefined) {
        throw new Error(`Series not found: ${item.data.series.id}`);
      }
      taxSeries = getSeriesCollectionItem(seriesCollectionItem);
    }

    // get next cover by category id, round robin
    const categoryCoversFallbackIndex =
      coversFallbackByCategory[taxCategory.id].index;
    const categoryCoversFallback =
      coversFallbackByCategory[taxCategory.id].covers[
        categoryCoversFallbackIndex
      ];
    coversFallbackByCategory[taxCategory.id].index =
      (categoryCoversFallbackIndex + 1) %
      coversFallbackByCategory[taxCategory.id].covers.length;
    // force 2/1 ratio
    const coverWidth = Math.ceil(siteConfig.posts.previewCoverWidth / 2) * 2;
    const coverImage = await getImage({
      src: item.data.cover ?? categoryCoversFallback,
      format: 'webp',
      width: coverWidth,
      height: coverWidth / 2,
      fit: 'cover',
    });

    collection.push({
      content: () => renderBlogPostCollection(item),
      category: taxCategory,
      cover: coverImage,
      date: postDate,
      dateFinal: item.data.date ?? postDate,
      href: getBlogPostHref(item.id),
      id: item.id,
      isLegacy: postDate < siteConfig.posts.legacyCutoff,
      isUpdated: item.data.date !== undefined,
      readingTime:
        item.body !== undefined
          ? getReadingTime(item.body, {
              wordsPerMinute: siteConfig.posts.readingSpeedAverage,
            })
          : undefined,
      series: taxSeries,
      slug: item.id,
      slugName: item.id.slice(postIdTimestampPrefixLength),
      sticky: item.data.sticky,
      summary: item.data.summary,
      summaryShort: string.excerpt(
        item.data.summary,
        siteConfig.posts.maxSummary,
        {
          completeWords: true,
        },
      ),
      tags: taxTags,
      title: item.data.title,
    });
  }
  return collection;
}

export async function getBlogPostsCollectionSorted(
  newestFirst?: boolean,
  limit?: number,
): Promise<PostsCollectionItem[]> {
  const collection = await getBlogPostsCollection();
  const collectionItems: PostsCollectionItem[] = collection.toSorted((l, r) => {
    // compare dates
    const dateDiff =
      (newestFirst ?? true)
        ? r.date.getTime() - l.date.getTime()
        : l.date.getTime() - r.date.getTime();
    if (dateDiff !== 0) {
      return dateDiff;
    }
    // compare titles
    return l.title.localeCompare(r.title);
  });
  if (limit !== undefined) {
    return collectionItems.slice(0, limit);
  }
  return collectionItems;
}

export function toPostPreview(post: PostsCollectionItem): PostPreview {
  return {
    category: {
      href: post.category.href,
      icon: post.category.icon,
      title: post.category.title,
    },
    cover: toImagePreview(post.cover),
    date: post.date,
    dateFinal: post.dateFinal,
    href: post.href,
    isLegacy: post.isLegacy,
    isUpdated: post.isUpdated,
    readingTime: post.readingTime?.text,
    series: post.series && {
      href: post.series.href,
      title: post.series.title,
    },
    slug: post.slug,
    summary: post.summary,
    tags: post.tags.map(({ href, title }) => ({ href, title })),
    title: post.title,
  };
}

// consecutive non-sticky posts of the same series form one group
export function groupPostsBySeriesBurst(
  posts: PostsCollectionItem[],
): PostsCollectionItem[][] {
  const result: PostsCollectionItem[][] = [];
  for (const post of posts.filter((post) => !post.sticky)) {
    const prev = result.at(-1);
    const sameSeries =
      !!post.series && prev?.[0]!.series?.id === post.series.id;
    if (sameSeries) prev!.push(post);
    else result.push([post]);
  }
  return result;
}

export function getPostsRelatedCollection(
  collection: PostsCollectionItem[],
  post: PostsCollectionItem,
  limit?: number,
): PostsCollectionItem[] {
  const postTags: string[] = post.tags.map((tag) => tag.id);
  const siblings = collection.filter((sibling) => sibling.id !== post.id);
  const isSameSeries = (sibling: PostsCollectionItem) =>
    post.series !== undefined &&
    sibling.series !== undefined &&
    sibling.series.id === post.series.id;

  const related = siblings
    .filter((sibling) => !isSameSeries(sibling))
    .map((sibling) => {
      const sameCategory = sibling.category.id === post.category.id;
      const siblingTags = sibling.tags.map((tag) => tag.id);
      const commonTags = postTags.filter((postTag) =>
        siblingTags.includes(postTag),
      ).length;
      return { sibling, sameCategory, commonTags };
    })
    .filter((item) => item.sameCategory || item.commonTags > 0)
    .sort((a, b) =>
      a.sameCategory !== b.sameCategory
        ? Number(b.sameCategory) - Number(a.sameCategory)
        : b.commonTags - a.commonTags,
    )
    .map((item) => item.sibling);
  return related.slice(0, limit);
}

export function filterPostsCollectionByCategory(
  collection: PostsCollectionItem[],
  category: CategoriesCollectionItem,
): PostsCollectionItem[] {
  return collection.filter(
    (post: PostsCollectionItem) => post.category.id === category.id,
  );
}

export function filterPostsCollectionByTag(
  collection: PostsCollectionItem[],
  tagItem: TagsCollectionItem,
): PostsCollectionItem[] {
  return collection.filter((post: PostsCollectionItem) =>
    post.tags.map((i) => i.id).includes(tagItem.id),
  );
}

export function filterPostsCollectionBySeries(
  collection: PostsCollectionItem[],
  seriesItem: SeriesCollectionItem,
): PostsCollectionItem[] {
  return collection.filter(
    (post: PostsCollectionItem) =>
      post.series !== undefined && post.series.id === seriesItem.id,
  );
}

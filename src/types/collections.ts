import type { GetImageResult } from 'astro';
import type { CollectionEntry, RenderResult } from 'astro:content';
import type { ReadTimeResults } from 'reading-time';

export interface ResourceCollectionItem {
  id: string;
  href: string;
  label: string;
  forceListing: boolean;
}

export interface SeriesCollectionItem {
  id: string;
  href: string;
  title: string;
  description: string;
}

export interface AboutCollectionItem {
  entry: CollectionEntry<'about'>;
  id: string;
  prompt: string;
  context: string;
  slug: string;
}

export interface TagsCollectionItem {
  id: string;
  href: string;
  title: string;
}

export interface CategoriesCollectionItem {
  description: string;
  href: string;
  icon: string;
  id: string;
  title: string;
}

export interface CategoriesCollectionPosts {
  category: CategoriesCollectionItem;
  posts: number;
  readingTimeSum: number;
}

export interface TagsCollectionPosts {
  posts: number;
  tag: TagsCollectionItem;
}

export interface SeriesCollectionPosts {
  posts: number;
  series: SeriesCollectionItem;
}

export interface BlogPostContent {
  artifact: RenderResult;
  externalLinksConsumed: Record<string, string>;
  resourcesConsumed: string[];
}

export interface PostsCollectionItem {
  category: CategoriesCollectionItem;
  content: () => Promise<BlogPostContent>;
  cover: GetImageResult;
  date: Date;
  dateFinal: Date;
  href: string;
  id: string;
  isLegacy: boolean;
  isUpdated: boolean;
  readingTime?: ReadTimeResults;
  series?: SeriesCollectionItem;
  slug: string;
  slugName: string;
  summary: string;
  summaryShort: string;
  tags: TagsCollectionItem[];
  title: string;
  sticky: boolean;
}

export type ImagePreview = {
  src: string;
  srcSet: { attribute: string };
  attributes: Record<string, any>;
};

export interface PostPreview {
  category: Pick<CategoriesCollectionItem, 'href' | 'icon' | 'title'>;
  cover: ImagePreview;
  date: Date;
  dateFinal: Date;
  href: string;
  isLegacy: boolean;
  isUpdated: boolean;
  readingTime?: string;
  series?: Pick<SeriesCollectionItem, 'href' | 'title'>;
  slug: string;
  summary: string;
  tags: Pick<TagsCollectionItem, 'href' | 'title'>[];
  title: string;
}

export type PostTeaser = Pick<PostPreview, 'cover' | 'href' | 'title'>;

import type { Point } from 'satteri';

import { BlogPluginDataKey } from './constants';
import { BlogLinkResourceWrappedRE } from './constants-link';
import type {
  BlogLinkResourceProps,
  BlogPluginData,
  BlogSourceLocation,
  RawParagraphBlock,
} from './types';

export function getFrontmatter(ctx: any): BlogPluginData {
  ctx.data.astro.frontmatter[BlogPluginDataKey] ??= {
    externalLinksConsumed: {} as Record<string, string>,
    externalLinksConsumedFirst: {} as Record<string, BlogSourceLocation>,
    rawParagraphBlocks: [] as RawParagraphBlock[],
    resourceConsumedFirst: {} as Record<string, BlogSourceLocation>,
    resourcesConsumed: [] as string[],
  } satisfies BlogPluginData;

  return ctx.data.astro.frontmatter[BlogPluginDataKey] as BlogPluginData;
}

export function trackExternalLinkConsumed(
  frontmatter: BlogPluginData,
  href: string,
  label: string,
  location: Point,
) {
  if (!frontmatter.externalLinksConsumed[href]) {
    frontmatter.externalLinksConsumed[href] = label;
  }
  keepEarliestLocation(frontmatter.externalLinksConsumedFirst, href, location);
}

export function trackResourceConsumed(
  frontmatter: BlogPluginData,
  resourceId: string,
) {
  if (
    !frontmatter.resourcesConsumed.find(
      (item) => item.localeCompare(resourceId) === 0,
    )
  ) {
    frontmatter.resourcesConsumed.push(resourceId);
  }
}

export function trackRawParagraphBlob(
  frontmatter: BlogPluginData,
  blob: string,
  location: Point,
) {
  frontmatter.rawParagraphBlocks.push({
    text: blob,
    line: location.line,
    column: location.column,
  });
}

export function compareSourcePoints(
  a: BlogSourceLocation,
  b: BlogSourceLocation,
): number {
  return a.line - b.line || a.column - b.column;
}

export function trackResourceLink(
  frontmatter: BlogPluginData,
  resourceId: string,
  location: Point,
) {
  keepEarliestLocation(frontmatter.resourceConsumedFirst, resourceId, location);
}

function keepEarliestLocation(
  map: Record<string, BlogSourceLocation>,
  key: string,
  location: Point,
) {
  const point = { line: location.line, column: location.column };
  const current = map[key];
  if (!current || compareSourcePoints(point, current) < 0) {
    map[key] = point;
  }
}

export function resolveResourceFromMatch(
  _node: any,
  _ctx: any,
  frontmatter: BlogPluginData,
  match: any,
  track: boolean,
): BlogLinkResourceProps {
  const [, resourceId] = match as [string, string];
  if (track) {
    trackResourceConsumed(frontmatter, resourceId);
  }
  return { resourceId };
}

export function trackResourceFromMatch(
  node: any,
  ctx: any,
  frontmatter: BlogPluginData,
  match: any,
): BlogLinkResourceProps {
  return resolveResourceFromMatch(node, ctx, frontmatter, match, true);
}

export function parseAndTrackResource(
  node: any,
  ctx: any,
  frontmatter: BlogPluginData,
  resourceHref: string,
): BlogLinkResourceProps | undefined {
  const resourceHrefMatch = resourceHref.match(BlogLinkResourceWrappedRE);
  if (!resourceHrefMatch) {
    return undefined;
  }
  return trackResourceFromMatch(node, ctx, frontmatter, resourceHrefMatch);
}

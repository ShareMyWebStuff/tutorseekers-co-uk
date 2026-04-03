import type { JSONContent } from "@tiptap/core";

import type { KnowledgeCentreRichContent } from "@/lib/knowledge-centre/types";

type LegacyHeadingBlock = {
  id: string;
  type: "heading";
  text: string;
  level: 2 | 3 | 4;
};

type LegacyParagraphBlock = {
  id: string;
  type: "paragraph";
  text: string;
};

type LegacyImageBlock = {
  id: string;
  type: "image";
  mediaId: number;
  caption?: string;
  altText?: string;
};

type LegacyContentBlock = LegacyHeadingBlock | LegacyParagraphBlock | LegacyImageBlock;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toPositiveInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  return null;
}

function cloneJsonValue(value: unknown): unknown {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (Array.isArray(value)) {
    const items = value
      .map((item) => cloneJsonValue(item))
      .filter((item) => item !== undefined);
    return items;
  }

  if (!isRecord(value)) {
    return undefined;
  }

  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    const next = cloneJsonValue(item);
    if (next !== undefined) {
      result[key] = next;
    }
  }

  return result;
}

function sanitizeMark(value: unknown): NonNullable<JSONContent["marks"]>[number] | null {
  if (!isRecord(value) || typeof value.type !== "string") {
    return null;
  }

  const mark: NonNullable<JSONContent["marks"]>[number] = {
    type: value.type
  };

  if (isRecord(value.attrs)) {
    const attrs = cloneJsonValue(value.attrs);
    if (isRecord(attrs) && Object.keys(attrs).length > 0) {
      mark.attrs = attrs;
    }
  }

  return mark;
}

function sanitizeNode(value: unknown, stripImageSrc: boolean): JSONContent | null {
  if (!isRecord(value)) {
    return null;
  }

  const text = typeof value.text === "string" ? value.text : undefined;
  const type = typeof value.type === "string" ? value.type : text !== undefined ? "text" : undefined;
  if (!type) {
    return null;
  }

  const node: JSONContent = { type };

  if (text !== undefined) {
    node.text = text;
  }

  if (isRecord(value.attrs)) {
    const attrs = cloneJsonValue(value.attrs);
    if (isRecord(attrs)) {
      if (type === "image" && stripImageSrc && "mediaId" in attrs) {
        delete attrs.src;
      }

      if (Object.keys(attrs).length > 0) {
        node.attrs = attrs;
      }
    }
  }

  if (Array.isArray(value.marks)) {
    const marks = value.marks
      .map((mark) => sanitizeMark(mark))
      .filter((mark): mark is NonNullable<JSONContent["marks"]>[number] => mark !== null);
    if (marks.length > 0) {
      node.marks = marks;
    }
  }

  if (Array.isArray(value.content)) {
    const content = value.content
      .map((child) => sanitizeNode(child, stripImageSrc))
      .filter((child): child is JSONContent => child !== null);
    if (content.length > 0) {
      node.content = content;
    }
  }

  return node;
}

function isLegacyContentBlock(value: unknown): value is LegacyContentBlock {
  if (!isRecord(value) || typeof value.type !== "string") {
    return false;
  }

  if (value.type === "heading") {
    return typeof value.text === "string" && typeof value.level === "number";
  }

  if (value.type === "paragraph") {
    return typeof value.text === "string";
  }

  if (value.type === "image") {
    return toPositiveInteger(value.mediaId) !== null;
  }

  return false;
}

function convertLegacyBlockToNode(block: LegacyContentBlock): JSONContent {
  if (block.type === "heading") {
    return {
      type: "heading",
      attrs: { level: block.level },
      content: block.text.trim().length > 0 ? [{ type: "text", text: block.text }] : []
    };
  }

  if (block.type === "image") {
    return {
      type: "image",
      attrs: {
        mediaId: block.mediaId,
        alt: block.altText ?? "",
        title: block.caption ?? ""
      }
    };
  }

  return {
    type: "paragraph",
    content: block.text.trim().length > 0 ? [{ type: "text", text: block.text }] : []
  };
}

function convertLegacyBlocksToDocument(blocks: LegacyContentBlock[]): KnowledgeCentreRichContent {
  const content = blocks.map((block) => convertLegacyBlockToNode(block));
  return {
    type: "doc",
    content: content.length > 0 ? content : [{ type: "paragraph" }]
  };
}

function normalizeDocument(
  value: unknown,
  options?: {
    stripImageSrc?: boolean;
  }
): KnowledgeCentreRichContent {
  const stripImageSrc = options?.stripImageSrc ?? false;

  if (Array.isArray(value) && value.every((item) => isLegacyContentBlock(item))) {
    return convertLegacyBlocksToDocument(value);
  }

  if (Array.isArray(value)) {
    const content = value
      .map((item) => sanitizeNode(item, stripImageSrc))
      .filter((item): item is JSONContent => item !== null);
    return {
      type: "doc",
      content: content.length > 0 ? content : [{ type: "paragraph" }]
    };
  }

  const node = sanitizeNode(value, stripImageSrc);
  if (!node) {
    return createEmptyKnowledgeContent();
  }

  if (node.type === "doc") {
    return {
      ...node,
      content: node.content && node.content.length > 0 ? node.content : [{ type: "paragraph" }]
    };
  }

  return {
    type: "doc",
    content: [node]
  };
}

function walkContent(node: JSONContent | null | undefined, visitor: (node: JSONContent) => void): void {
  if (!node) {
    return;
  }

  visitor(node);

  for (const child of node.content ?? []) {
    walkContent(child, visitor);
  }
}

function cloneNodeWithImageSource(
  node: JSONContent,
  previewUrlByMediaId: Map<number, string | null>
): JSONContent {
  const next: JSONContent = {
    ...node
  };

  if (node.attrs) {
    next.attrs = { ...node.attrs };

    if (node.type === "image") {
      const mediaId = toPositiveInteger(node.attrs.mediaId);
      if (mediaId) {
        const src = previewUrlByMediaId.get(mediaId) ?? null;
        if (src) {
          next.attrs.src = src;
        } else {
          delete next.attrs.src;
        }
      }
    }
  }

  if (node.content) {
    next.content = node.content.map((child) => cloneNodeWithImageSource(child, previewUrlByMediaId));
  }

  if (node.marks) {
    next.marks = node.marks.map((mark) => ({
      ...mark,
      attrs: mark.attrs ? { ...mark.attrs } : undefined
    }));
  }

  return next;
}

export function createEmptyKnowledgeContent(): KnowledgeCentreRichContent {
  return {
    type: "doc",
    content: [{ type: "paragraph" }]
  };
}

export function normalizeKnowledgeContent(
  value: unknown,
  options?: {
    stripImageSrc?: boolean;
  }
): KnowledgeCentreRichContent {
  return normalizeDocument(value, options);
}

export function parseKnowledgeContentJson(value: string | null | undefined): KnowledgeCentreRichContent {
  if (!value) {
    return createEmptyKnowledgeContent();
  }

  try {
    return normalizeDocument(JSON.parse(value));
  } catch {
    return createEmptyKnowledgeContent();
  }
}

export function sanitizeKnowledgeContentForStorage(
  value: KnowledgeCentreRichContent
): KnowledgeCentreRichContent {
  return normalizeDocument(value, { stripImageSrc: true });
}

export function stringifyKnowledgeContent(value: KnowledgeCentreRichContent): string {
  return JSON.stringify(sanitizeKnowledgeContentForStorage(value));
}

export function collectKnowledgeContentImageIds(value: KnowledgeCentreRichContent): number[] {
  const mediaIds = new Set<number>();

  walkContent(value, (node) => {
    if (node.type !== "image") {
      return;
    }

    const mediaId = toPositiveInteger(node.attrs?.mediaId);
    if (mediaId) {
      mediaIds.add(mediaId);
    }
  });

  return [...mediaIds];
}

export function extractKnowledgeContentText(value: KnowledgeCentreRichContent): string {
  const parts: string[] = [];

  walkContent(value, (node) => {
    if (node.type === "text" && typeof node.text === "string") {
      parts.push(node.text);
      return;
    }

    if (
      node.type === "paragraph" ||
      node.type === "heading" ||
      node.type === "bulletList" ||
      node.type === "orderedList" ||
      node.type === "listItem" ||
      node.type === "blockquote" ||
      node.type === "codeBlock"
    ) {
      parts.push("\n");
      return;
    }

    if (node.type === "hardBreak" || node.type === "horizontalRule") {
      parts.push("\n");
    }
  });

  return parts.join("").replace(/\n{3,}/g, "\n\n").trim();
}

export function countKnowledgeContentText(value: KnowledgeCentreRichContent): number {
  return extractKnowledgeContentText(value).length;
}

export function removeInvalidKnowledgeContentImages(value: KnowledgeCentreRichContent): {
  content: KnowledgeCentreRichContent;
  removedCount: number;
} {
  let removedCount = 0;

  function visit(node: JSONContent): JSONContent | null {
    if (node.type === "image" && !toPositiveInteger(node.attrs?.mediaId)) {
      removedCount += 1;
      return null;
    }

    const next: JSONContent = {
      ...node
    };

    if (node.attrs) {
      next.attrs = { ...node.attrs };
    }

    if (node.marks) {
      next.marks = node.marks.map((mark) => ({
        ...mark,
        attrs: mark.attrs ? { ...mark.attrs } : undefined
      }));
    }

    if (node.content) {
      next.content = node.content
        .map((child) => visit(child))
        .filter((child): child is JSONContent => child !== null);
    }

    return next;
  }

  const normalized = normalizeKnowledgeContent(value);
  const root = visit(normalized) ?? createEmptyKnowledgeContent();

  if (root.type !== "doc") {
    return {
      content: {
        type: "doc",
        content: [root]
      },
      removedCount
    };
  }

  return {
    content: {
      ...root,
      content: root.content && root.content.length > 0 ? root.content : [{ type: "paragraph" }]
    },
    removedCount
  };
}

export function hydrateKnowledgeContentImageSources(
  value: KnowledgeCentreRichContent,
  previewUrlByMediaId: Map<number, string | null>
): KnowledgeCentreRichContent {
  return cloneNodeWithImageSource(normalizeKnowledgeContent(value), previewUrlByMediaId);
}

export function appendKnowledgeContentImage(
  value: KnowledgeCentreRichContent,
  params: {
    mediaId: number;
    src: string;
    alt?: string;
    title?: string;
  }
): KnowledgeCentreRichContent {
  const normalized = normalizeKnowledgeContent(value);
  const nextContent = [...(normalized.content ?? [])];

  nextContent.push({
    type: "image",
    attrs: {
      mediaId: params.mediaId,
      src: params.src,
      alt: params.alt ?? "",
      title: params.title ?? ""
    }
  });

  return {
    ...normalized,
    type: "doc",
    content: nextContent
  };
}

export function hasMeaningfulKnowledgeContent(value: KnowledgeCentreRichContent): boolean {
  let hasMeaningfulContent = false;

  walkContent(value, (node) => {
    if (hasMeaningfulContent) {
      return;
    }

    if (node.type === "image" && toPositiveInteger(node.attrs?.mediaId)) {
      hasMeaningfulContent = true;
      return;
    }

    if (typeof node.text === "string" && node.text.trim().length > 0) {
      hasMeaningfulContent = true;
    }
  });

  return hasMeaningfulContent;
}

export function contentHasInvalidImageNodes(value: KnowledgeCentreRichContent): boolean {
  let hasInvalidImageNode = false;

  walkContent(value, (node) => {
    if (hasInvalidImageNode || node.type !== "image") {
      return;
    }

    if (!toPositiveInteger(node.attrs?.mediaId)) {
      hasInvalidImageNode = true;
    }
  });

  return hasInvalidImageNode;
}

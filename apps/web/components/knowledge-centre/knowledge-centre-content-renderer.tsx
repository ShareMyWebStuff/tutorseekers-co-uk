import type { CSSProperties, ReactNode } from "react";
import type { KnowledgeCentreRichContent } from "@/lib/knowledge-centre/types";

type KnowledgeCentreContentRendererProps = {
  content: KnowledgeCentreRichContent;
};

function getAlignmentClass(value: unknown): string {
  if (value === "center") {
    return "text-center";
  }

  if (value === "right") {
    return "text-right";
  }

  if (value === "justify") {
    return "text-justify";
  }

  return "text-left";
}

function parseImageDimension(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.round(value);
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }

  return null;
}

function parseImageAlign(value: unknown): "left" | "center" | "right" {
  if (value === "left" || value === "right") {
    return value;
  }

  return "center";
}

function renderTextMarks(
  text: string,
  marks: KnowledgeCentreRichContent["marks"] | undefined,
  key: string
): ReactNode {
  let output: ReactNode = text;

  for (const mark of marks ?? []) {
    if (mark.type === "bold") {
      output = <strong key={`${key}-bold`}>{output}</strong>;
      continue;
    }

    if (mark.type === "italic") {
      output = <em key={`${key}-italic`}>{output}</em>;
      continue;
    }

    if (mark.type === "underline") {
      output = <u key={`${key}-underline`}>{output}</u>;
      continue;
    }

    if (mark.type === "strike") {
      output = <s key={`${key}-strike`}>{output}</s>;
      continue;
    }

    if (mark.type === "code") {
      output = (
        <code
          key={`${key}-code`}
          className="rounded bg-[#eef4fa] px-1.5 py-0.5 text-[0.95em] text-[#1c4966]"
        >
          {output}
        </code>
      );
      continue;
    }

    if (mark.type === "link") {
      const href = typeof mark.attrs?.href === "string" ? mark.attrs.href : "#";
      output = (
        <a
          key={`${key}-link`}
          href={href}
          className="text-[#1c4966] underline underline-offset-4"
          target="_blank"
          rel="noreferrer"
        >
          {output}
        </a>
      );
    }
  }

  return output;
}

function renderInlineContent(content: KnowledgeCentreRichContent["content"], keyPrefix: string): ReactNode {
  return (content ?? []).map((node, index) => renderNode(node, `${keyPrefix}-${index}`));
}

function renderNode(node: KnowledgeCentreRichContent, key: string): ReactNode {
  if (node.type === "text") {
    return renderTextMarks(node.text ?? "", node.marks, key);
  }

  if (node.type === "paragraph") {
    return (
      <p
        key={key}
        className={`whitespace-pre-wrap text-base leading-8 text-[#1c4966] ${getAlignmentClass(
          node.attrs?.textAlign
        )}`}
      >
        {renderInlineContent(node.content, key)}
      </p>
    );
  }

  if (node.type === "heading") {
    const level = typeof node.attrs?.level === "number" ? node.attrs.level : 2;
    const className = `${getAlignmentClass(node.attrs?.textAlign)} font-semibold text-[#1c4966]`;

    if (level === 3) {
      return (
        <h3 key={key} className={`${className} text-2xl`}>
          {renderInlineContent(node.content, key)}
        </h3>
      );
    }

    if (level === 4) {
      return (
        <h4 key={key} className={`${className} text-xl`}>
          {renderInlineContent(node.content, key)}
        </h4>
      );
    }

    return (
      <h2 key={key} className={`${className} text-3xl`}>
        {renderInlineContent(node.content, key)}
      </h2>
    );
  }

  if (node.type === "bulletList") {
    return (
      <ul key={key} className="list-disc space-y-2 pl-6 text-base leading-8 text-[#1c4966]">
        {renderInlineContent(node.content, key)}
      </ul>
    );
  }

  if (node.type === "orderedList") {
    return (
      <ol key={key} className="list-decimal space-y-2 pl-6 text-base leading-8 text-[#1c4966]">
        {renderInlineContent(node.content, key)}
      </ol>
    );
  }

  if (node.type === "listItem") {
    return <li key={key}>{renderInlineContent(node.content, key)}</li>;
  }

  if (node.type === "blockquote") {
    return (
      <blockquote
        key={key}
        className="border-l-4 border-[#c8d6e2] pl-4 text-base leading-8 text-muted-foreground"
      >
        {renderInlineContent(node.content, key)}
      </blockquote>
    );
  }

  if (node.type === "codeBlock") {
    return (
      <pre
        key={key}
        className="overflow-x-auto rounded-2xl bg-[#153d59] p-4 text-sm leading-7 text-white"
      >
        <code>{renderInlineContent(node.content, key)}</code>
      </pre>
    );
  }

  if (node.type === "horizontalRule") {
    return <hr key={key} className="border-[#d4dce4]" />;
  }

  if (node.type === "hardBreak") {
    return <br key={key} />;
  }

  if (node.type === "image") {
    const src = typeof node.attrs?.src === "string" ? node.attrs.src : null;
    const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "";
    const caption = typeof node.attrs?.title === "string" ? node.attrs.title : "";
    const width = parseImageDimension(node.attrs?.width);
    const height = parseImageDimension(node.attrs?.height);
    const align = parseImageAlign(node.attrs?.align);
    const imageStyle: CSSProperties =
      width || height
        ? {
            width: width ? `${width}px` : undefined,
            height: height ? `${height}px` : undefined,
            maxWidth: "100%"
          }
        : {
            width: "100%"
          };

    return (
      <figure
        key={key}
        className="overflow-hidden rounded-3xl border border-[#d4dce4] bg-[#f8fafc]"
      >
        {src ? (
          <img
            src={src}
            alt={alt || caption || "Knowledge Centre image"}
            width={width ?? undefined}
            height={height ?? undefined}
            style={imageStyle}
            className={`block max-h-[50vh] max-w-full object-contain ${
              align === "left" ? "mr-auto" : align === "right" ? "ml-auto" : "mx-auto"
            }`}
          />
        ) : (
          <div className="flex min-h-[240px] items-center justify-center p-6 text-sm text-muted-foreground">
            This image is not publicly available yet.
          </div>
        )}

        {caption ? (
          <figcaption className="px-4 py-3 text-sm text-muted-foreground">{caption}</figcaption>
        ) : null}
      </figure>
    );
  }

  if (node.content && node.content.length > 0) {
    return <div key={key}>{renderInlineContent(node.content, key)}</div>;
  }

  return null;
}

export function KnowledgeCentreContentRenderer({
  content
}: KnowledgeCentreContentRendererProps) {
  return (
    <div className="space-y-5">
      {(content.content ?? []).map((node, index) => renderNode(node, `knowledge-content-${index}`))}
    </div>
  );
}

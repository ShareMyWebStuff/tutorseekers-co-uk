"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo
} from "react";
import type { JSONContent } from "@tiptap/core";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import Underline from "@tiptap/extension-underline";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Heading2,
  Heading3,
  Heading4,
  ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pilcrow,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline as UnderlineIcon,
  Undo2
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { KnowledgeCentreRichContent } from "@/lib/knowledge-centre/types";

type InsertImageParams = {
  mediaId: number;
  src: string | null;
  alt?: string;
  title?: string;
};

const imageWidthPresets = [
  { label: "Small", width: 320 },
  { label: "Medium", width: 480 },
  { label: "Large", width: 720 }
] as const;

const imageAlignments = [
  { label: "Left", value: "left", icon: AlignLeft },
  { label: "Center", value: "center", icon: AlignCenter },
  { label: "Right", value: "right", icon: AlignRight }
] as const;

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

export type KnowledgeCentreRichTextEditorHandle = {
  insertImage: (params: InsertImageParams) => void;
  getContent: () => KnowledgeCentreRichContent;
  focus: () => void;
};

type KnowledgeCentreRichTextEditorProps = {
  value: KnowledgeCentreRichContent;
  disabled?: boolean;
  onChange: (value: KnowledgeCentreRichContent) => void;
  onImageInsertError?: (message: string) => void;
};

const KnowledgeCentreImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      mediaId: {
        default: null,
        parseHTML: (element) => {
          const rawValue = element.getAttribute("data-media-id");
          if (!rawValue || !/^\d+$/.test(rawValue)) {
            return null;
          }

          return Number.parseInt(rawValue, 10);
        },
        renderHTML: (attributes) => {
          if (!attributes.mediaId) {
            return {};
          }

          return {
            "data-media-id": String(attributes.mediaId)
          };
        }
      },
      align: {
        default: "center",
        parseHTML: (element) => {
          const value = element.getAttribute("data-align");
          return value === "left" || value === "right" || value === "center" ? value : "center";
        },
        renderHTML: (attributes) => {
          const value =
            attributes.align === "left" || attributes.align === "right" ? attributes.align : "center";

          if (value === "left") {
            return {
              "data-align": "left",
              style: "display:block;margin-right:auto;"
            };
          }

          if (value === "right") {
            return {
              "data-align": "right",
              style: "display:block;margin-left:auto;"
            };
          }

          return {
            "data-align": "center",
            style: "display:block;margin-left:auto;margin-right:auto;"
          };
        }
      }
    };
  }
});

type ToolbarButtonProps = {
  active?: boolean;
  disabled?: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
};

function ToolbarGroup({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#d4dce4] bg-white p-1 shadow-sm">
      {children}
    </div>
  );
}

function ToolbarButton({
  active = false,
  disabled = false,
  label,
  onClick,
  children
}: ToolbarButtonProps) {
  return (
    <Button
      type="button"
      size="sm"
      variant={active ? "secondary" : "ghost"}
      className="h-9 min-w-9 rounded-lg px-2 shadow-none"
      disabled={disabled}
      onClick={onClick}
      title={label}
      aria-label={label}
    >
      {children}
    </Button>
  );
}

export const KnowledgeCentreRichTextEditor = forwardRef<
  KnowledgeCentreRichTextEditorHandle,
  KnowledgeCentreRichTextEditorProps
>(function KnowledgeCentreRichTextEditor(
  { value, disabled = false, onChange, onImageInsertError },
  ref
) {
  const editor = useEditor(
    {
      immediatelyRender: false,
      shouldRerenderOnTransaction: true,
      editable: !disabled,
      extensions: [
        StarterKit.configure({
          heading: {
            levels: [2, 3, 4]
          }
        }),
        Underline,
        Link.configure({
          autolink: true,
          linkOnPaste: true,
          openOnClick: false,
          defaultProtocol: "https"
        }),
        TextAlign.configure({
          types: ["heading", "paragraph"]
        }),
        KnowledgeCentreImage
      ],
      editorProps: {
        handlePaste: (_view, event) => {
          const items = Array.from(event.clipboardData?.items ?? []);
          const hasImageFile = items.some((item) => item.type.startsWith("image/"));
          const html = event.clipboardData?.getData("text/html") ?? "";
          const hasExternalImageHtml =
            html.includes("<img") && !html.includes("data-media-id=");

          if (hasImageFile || hasExternalImageHtml) {
            onImageInsertError?.(
              "Use the Knowledge Centre image library to upload to S3 or insert an existing image."
            );
            return true;
          }

          return false;
        },
        handleDrop: (_view, event, _slice, moved) => {
          if (moved) {
            return false;
          }

          const files = Array.from(event.dataTransfer?.files ?? []);
          const hasImageFile = files.some((file) => file.type.startsWith("image/"));
          const html = event.dataTransfer?.getData("text/html") ?? "";
          const hasExternalImageHtml =
            html.includes("<img") && !html.includes("data-media-id=");

          if (hasImageFile || hasExternalImageHtml) {
            onImageInsertError?.(
              "Use the Knowledge Centre image library to upload to S3 or insert an existing image."
            );
            return true;
          }

          return false;
        }
      },
      content: value,
      onUpdate: ({ editor: currentEditor }) => {
        onChange(currentEditor.getJSON());
      }
    },
    []
  );

  const serializedValue = useMemo(() => JSON.stringify(value), [value]);

  useEffect(() => {
    if (!editor) {
      return;
    }

    editor.setEditable(!disabled);
  }, [disabled, editor]);

  useEffect(() => {
    if (!editor) {
      return;
    }

    const currentValue = JSON.stringify(editor.getJSON());
    if (currentValue === serializedValue) {
      return;
    }

    editor.commands.setContent(value, {
      emitUpdate: false
    });
  }, [editor, serializedValue, value]);

  useImperativeHandle(
    ref,
    () => ({
      insertImage: (params) => {
        if (!editor) {
          return;
        }

        if (!params.src) {
          onImageInsertError?.("This image preview is not available yet.");
          return;
        }

        editor
          .chain()
          .focus()
          .insertContent({
            type: "image",
            attrs: {
              src: params.src,
              mediaId: params.mediaId,
              alt: params.alt ?? "",
              title: params.title ?? ""
            }
          } satisfies JSONContent)
          .run();
      },
      getContent: () => editor?.getJSON() ?? value,
      focus: () => {
        editor?.chain().focus().run();
      }
    }),
    [editor, onImageInsertError, value]
  );

  if (!editor) {
    return (
      <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-6 text-sm text-muted-foreground">
        Loading editor...
      </div>
    );
  }

  const imageAttrs = editor.getAttributes("image") as Record<string, unknown>;
  const imageAltText = typeof imageAttrs.alt === "string" ? imageAttrs.alt : "";
  const imageCaption = typeof imageAttrs.title === "string" ? imageAttrs.title : "";
  const imageWidth = parseImageDimension(imageAttrs.width);
  const imageHeight = parseImageDimension(imageAttrs.height);
  const imageAlign =
    imageAttrs.align === "left" || imageAttrs.align === "right" ? imageAttrs.align : "center";
  const isImageSelected = editor.isActive("image");

  function handleSetLink() {
    const currentEditor = editor;
    if (!currentEditor) {
      return;
    }

    const currentHref =
      typeof currentEditor.getAttributes("link").href === "string"
        ? String(currentEditor.getAttributes("link").href)
        : "https://";
    const nextHref = window.prompt("Enter a URL", currentHref);
    if (nextHref === null) {
      return;
    }

    const trimmedHref = nextHref.trim();
    if (trimmedHref.length === 0) {
      currentEditor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    currentEditor.chain().focus().extendMarkRange("link").setLink({ href: trimmedHref }).run();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-3">
        <ToolbarGroup>
          <ToolbarButton
            label="Undo"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().chain().focus().undo().run()}
          >
            <Undo2 className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Redo"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().chain().focus().redo().run()}
          >
            <Redo2 className="h-4 w-4" />
          </ToolbarButton>
        </ToolbarGroup>

        <ToolbarGroup>
          <ToolbarButton
            active={editor.isActive("bold")}
            label="Bold"
            onClick={() => editor.chain().focus().toggleBold().run()}
            disabled={!editor.can().chain().focus().toggleBold().run()}
          >
            <Bold className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            active={editor.isActive("italic")}
            label="Italic"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            disabled={!editor.can().chain().focus().toggleItalic().run()}
          >
            <Italic className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            active={editor.isActive("underline")}
            label="Underline"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            disabled={!editor.can().chain().focus().toggleUnderline().run()}
          >
            <UnderlineIcon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            active={editor.isActive("strike")}
            label="Strikethrough"
            onClick={() => editor.chain().focus().toggleStrike().run()}
            disabled={!editor.can().chain().focus().toggleStrike().run()}
          >
            <Strikethrough className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Clear formatting"
            onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
            disabled={!editor.can().chain().focus().unsetAllMarks().run()}
          >
            <RemoveFormatting className="h-4 w-4" />
          </ToolbarButton>
        </ToolbarGroup>

        <ToolbarGroup>
          <ToolbarButton
            active={editor.isActive("paragraph")}
            label="Paragraph"
            onClick={() => editor.chain().focus().setParagraph().run()}
          >
            <Pilcrow className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            active={editor.isActive("heading", { level: 2 })}
            label="Heading 2"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            <Heading2 className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            active={editor.isActive("heading", { level: 3 })}
            label="Heading 3"
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          >
            <Heading3 className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            active={editor.isActive("heading", { level: 4 })}
            label="Heading 4"
            onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}
          >
            <Heading4 className="h-4 w-4" />
          </ToolbarButton>
        </ToolbarGroup>

        <ToolbarGroup>
          <ToolbarButton
            active={editor.isActive({ textAlign: "left" })}
            label="Align left"
            onClick={() => editor.chain().focus().setTextAlign("left").run()}
          >
            <AlignLeft className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            active={editor.isActive({ textAlign: "center" })}
            label="Align center"
            onClick={() => editor.chain().focus().setTextAlign("center").run()}
          >
            <AlignCenter className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            active={editor.isActive({ textAlign: "right" })}
            label="Align right"
            onClick={() => editor.chain().focus().setTextAlign("right").run()}
          >
            <AlignRight className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            active={editor.isActive({ textAlign: "justify" })}
            label="Justify"
            onClick={() => editor.chain().focus().setTextAlign("justify").run()}
          >
            <AlignJustify className="h-4 w-4" />
          </ToolbarButton>
        </ToolbarGroup>

        <ToolbarGroup>
          <ToolbarButton
            active={editor.isActive("bulletList")}
            label="Bullet list"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            <List className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            active={editor.isActive("orderedList")}
            label="Numbered list"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            active={editor.isActive("blockquote")}
            label="Quote"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          >
            <Quote className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton active={editor.isActive("link")} label="Link" onClick={handleSetLink}>
            <Link2 className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            active={editor.isActive("image")}
            label="Select an inserted image to edit its settings"
            onClick={() => editor.chain().focus().run()}
          >
            <ImageIcon className="h-4 w-4" />
          </ToolbarButton>
        </ToolbarGroup>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#d4dce4] bg-white shadow-sm">
        <EditorContent
          editor={editor}
          className="min-h-[420px] max-h-[70vh] overflow-y-auto overscroll-contain [&_.tiptap]:min-h-[420px] [&_.tiptap]:p-5 [&_.tiptap]:outline-none [&_.tiptap_p]:my-4 [&_.tiptap_p]:whitespace-pre-wrap [&_.tiptap_h2]:my-5 [&_.tiptap_h2]:text-3xl [&_.tiptap_h2]:font-semibold [&_.tiptap_h2]:text-[#1c4966] [&_.tiptap_h3]:my-4 [&_.tiptap_h3]:text-2xl [&_.tiptap_h3]:font-semibold [&_.tiptap_h3]:text-[#1c4966] [&_.tiptap_h4]:my-4 [&_.tiptap_h4]:text-xl [&_.tiptap_h4]:font-semibold [&_.tiptap_h4]:text-[#1c4966] [&_.tiptap_ul]:my-4 [&_.tiptap_ul]:list-disc [&_.tiptap_ul]:pl-6 [&_.tiptap_ol]:my-4 [&_.tiptap_ol]:list-decimal [&_.tiptap_ol]:pl-6 [&_.tiptap_li]:my-1 [&_.tiptap_blockquote]:my-4 [&_.tiptap_blockquote]:border-l-4 [&_.tiptap_blockquote]:border-[#c8d6e2] [&_.tiptap_blockquote]:pl-4 [&_.tiptap_blockquote]:text-muted-foreground [&_.tiptap_hr]:my-6 [&_.tiptap_hr]:border-[#d4dce4] [&_.tiptap_img]:my-4 [&_.tiptap_img]:max-h-[50vh] [&_.tiptap_img]:max-w-full [&_.tiptap_img]:rounded-2xl [&_.tiptap_img]:border [&_.tiptap_img]:border-[#d4dce4] [&_.tiptap_img]:object-contain [&_.tiptap_a]:text-[#1c4966] [&_.tiptap_a]:underline [&_.tiptap_a]:underline-offset-4"
        />
      </div>

      {isImageSelected ? (
        <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
          <div className="mb-4 flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-[#1c4966]" />
            <h4 className="text-sm font-semibold text-[#1c4966]">Selected image settings</h4>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="knowledge-editor-image-alt">Alt text</Label>
              <Input
                id="knowledge-editor-image-alt"
                value={imageAltText}
                onChange={(event) =>
                  editor.chain().focus().updateAttributes("image", { alt: event.target.value }).run()
                }
                placeholder="Describe the image for accessibility"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="knowledge-editor-image-caption">Caption</Label>
              <Input
                id="knowledge-editor-image-caption"
                value={imageCaption}
                onChange={(event) =>
                  editor.chain().focus().updateAttributes("image", { title: event.target.value }).run()
                }
                placeholder="Optional image caption"
              />
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <Label>Alignment</Label>
            <div className="flex flex-wrap gap-2">
              {imageAlignments.map((option) => {
                const Icon = option.icon;

                return (
                  <Button
                    key={option.value}
                    type="button"
                    size="sm"
                    variant={imageAlign === option.value ? "secondary" : "outline"}
                    onClick={() =>
                      editor.chain().focus().updateAttributes("image", { align: option.value }).run()
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {option.label}
                  </Button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {imageWidthPresets.map((preset) => (
              <Button
                key={preset.label}
                type="button"
                size="sm"
                variant={imageWidth === preset.width && imageHeight === null ? "secondary" : "outline"}
                onClick={() =>
                  editor
                    .chain()
                    .focus()
                    .updateAttributes("image", { width: preset.width, height: null })
                    .run()
                }
              >
                {preset.label}
              </Button>
            ))}

            <Button
              type="button"
              size="sm"
              variant={imageWidth === null && imageHeight === null ? "secondary" : "outline"}
              onClick={() =>
                editor.chain().focus().updateAttributes("image", { width: null, height: null }).run()
              }
            >
              Full width
            </Button>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="knowledge-editor-image-width">Width (px)</Label>
              <Input
                id="knowledge-editor-image-width"
                inputMode="numeric"
                value={imageWidth ?? ""}
                onChange={(event) => {
                  const nextValue = parseImageDimension(event.target.value);
                  editor
                    .chain()
                    .focus()
                    .updateAttributes("image", {
                      width: nextValue,
                      height: nextValue === null ? imageHeight : null
                    })
                    .run();
                }}
                placeholder="Leave blank for full width"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="knowledge-editor-image-height">Height (px)</Label>
              <Input
                id="knowledge-editor-image-height"
                inputMode="numeric"
                value={imageHeight ?? ""}
                onChange={(event) => {
                  const nextValue = parseImageDimension(event.target.value);
                  editor
                    .chain()
                    .focus()
                    .updateAttributes("image", { height: nextValue })
                    .run();
                }}
                placeholder="Leave blank to keep aspect ratio"
              />
            </div>
          </div>

          <p className="mt-3 text-xs text-muted-foreground">
            Set a width only to keep the image’s aspect ratio. Leave both blank for full-width display.
          </p>
        </div>
      ) : null}
    </div>
  );
});

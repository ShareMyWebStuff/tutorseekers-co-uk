"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type ChangeEvent, type RefObject } from "react";
import { useRouter } from "next/navigation";
import ReactCrop, {
  centerCrop,
  makeAspectCrop,
  type Crop,
  type PixelCrop
} from "react-image-crop";
import { ImagePlus } from "lucide-react";

import { requestKnowledgeCentreImageUploadForSession, saveKnowledgeCentreImageTagsForSession } from "@/lib/knowledge-centre/actions";
import {
  knowledgeCentreImagePickerTarget,
  type KnowledgeCentreImagePickerTarget
} from "@/lib/knowledge-centre/constants";
import {
  knowledgeCentreImageUploadGuidance,
  knowledgeCentreImageVariantDefinitions,
  knowledgeCentreImageVariantType
} from "@/lib/knowledge-centre/image-variants";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import "react-image-crop/dist/ReactCrop.css";

type KnowledgeCentreImageAddClientProps = {
  postUploadHref?: string | null;
  initialPickerTarget?: KnowledgeCentreImagePickerTarget | null;
  onUploadComplete?: (mediaId: number) => void | Promise<void>;
};

type PreparedImageAsset = {
  blob: Blob;
  contentType: string;
  fileSuffix: string;
  width: number;
  height: number;
};

type DraftImageState = {
  fileName: string;
  objectUrl: string;
  width: number;
  height: number;
};

type VariantEditorState = {
  crop: Crop | undefined;
  completedCrop: PixelCrop | undefined;
};

const HEADER_VARIANT = knowledgeCentreImageVariantDefinitions[knowledgeCentreImageVariantType.HEADER];
const CARD_VARIANT = knowledgeCentreImageVariantDefinitions[knowledgeCentreImageVariantType.CARD];
const CONTENT_MIN_WIDTH = 600;
const CONTENT_MIN_HEIGHT = 400;
const CONTENT_TARGET_WIDTH = 1400;
const CONTENT_TARGET_HEIGHT = 900;
const MASTER_TARGET_WIDTH = 1600;
const MASTER_TARGET_HEIGHT = 1200;

function hasCompletedCrop(crop: PixelCrop | undefined): crop is PixelCrop {
  return Boolean(crop && crop.width > 0 && crop.height > 0);
}

function splitTags(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function createCenteredAspectCrop(width: number, height: number, aspectRatio: number): Crop {
  return centerCrop(
    makeAspectCrop(
      {
        unit: "%",
        width: 92
      },
      aspectRatio,
      width,
      height
    ),
    width,
    height
  );
}

function readImageDimensions(file: File): Promise<{ width: number; height: number; objectUrl: string }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      resolve({
        objectUrl,
        width: image.naturalWidth,
        height: image.naturalHeight
      });
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Unable to read image dimensions."));
    };
    image.src = objectUrl;
  });
}

function loadImageElement(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Image preview is still loading. Try again in a moment."));
    image.src = objectUrl;
  });
}

function renderSelectionToCanvas(
  image: HTMLImageElement,
  canvas: HTMLCanvasElement,
  options: {
    crop?: PixelCrop;
    targetWidth: number;
    targetHeight: number;
  }
): { width: number; height: number } {
  const context = canvas.getContext("2d");
  if (!context) {
    return { width: 0, height: 0 };
  }

  const scaleX = image.naturalWidth / image.width;
  const scaleY = image.naturalHeight / image.height;
  const pixelRatio = window.devicePixelRatio || 1;

  const sourceX = options.crop ? options.crop.x * scaleX : 0;
  const sourceY = options.crop ? options.crop.y * scaleY : 0;
  const sourceWidth = options.crop ? options.crop.width * scaleX : image.naturalWidth;
  const sourceHeight = options.crop ? options.crop.height * scaleY : image.naturalHeight;

  const shrinkRatio = Math.min(
    1,
    options.targetWidth / Math.max(1, sourceWidth),
    options.targetHeight / Math.max(1, sourceHeight)
  );

  const outputWidth = Math.max(1, Math.round(sourceWidth * shrinkRatio));
  const outputHeight = Math.max(1, Math.round(sourceHeight * shrinkRatio));

  canvas.width = Math.max(1, Math.round(outputWidth * pixelRatio));
  canvas.height = Math.max(1, Math.round(outputHeight * pixelRatio));

  context.save();
  context.scale(pixelRatio, pixelRatio);
  context.clearRect(0, 0, outputWidth, outputHeight);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    outputWidth,
    outputHeight
  );
  context.restore();

  return { width: outputWidth, height: outputHeight };
}

async function canvasToBlob(canvas: HTMLCanvasElement, contentType: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Unable to prepare the image."));
          return;
        }

        resolve(blob);
      },
      contentType,
      0.86
    );
  });
}

async function buildPreparedImageAsset(
  image: HTMLImageElement,
  options: {
    crop?: PixelCrop;
    targetWidth: number;
    targetHeight: number;
  }
): Promise<PreparedImageAsset> {
  const canvas = document.createElement("canvas");
  const { width, height } = renderSelectionToCanvas(image, canvas, options);
  const blob = await canvasToBlob(canvas, knowledgeCentreImageUploadGuidance.outputContentType);

  return {
    blob,
    contentType: knowledgeCentreImageUploadGuidance.outputContentType,
    fileSuffix: knowledgeCentreImageUploadGuidance.outputFileSuffix,
    width,
    height
  };
}

function VariantCropPanel(props: {
  title: string;
  description: string;
  aspectRatio: number;
  objectUrl: string;
  crop: Crop | undefined;
  onCropChange: (crop: Crop) => void;
  onCropComplete: (crop: PixelCrop) => void;
  imageRef: RefObject<HTMLImageElement | null>;
  previewCanvasRef: RefObject<HTMLCanvasElement | null>;
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-[#d4dce4] bg-white p-4">
      <div className="space-y-1">
        <h4 className="text-base font-semibold text-[#1c4966]">{props.title}</h4>
        <p className="text-sm text-muted-foreground">{props.description}</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-3">
        <ReactCrop
          crop={props.crop}
          onChange={(_, percentCrop) => props.onCropChange(percentCrop)}
          onComplete={(nextCrop) => props.onCropComplete(nextCrop)}
          aspect={props.aspectRatio}
          minWidth={120}
          keepSelection
        >
          <img
            ref={props.imageRef}
            src={props.objectUrl}
            alt={props.title}
            className="max-h-[360px] w-full object-contain"
          />
        </ReactCrop>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Output preview
        </p>
        <div className="overflow-hidden rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-3">
          <canvas
            ref={props.previewCanvasRef}
            className="h-auto max-h-[220px] w-full rounded-xl object-contain"
          />
        </div>
      </div>
    </div>
  );
}

export function KnowledgeCentreImageAddClient({
  postUploadHref = null,
  initialPickerTarget = null,
  onUploadComplete
}: KnowledgeCentreImageAddClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const headerImageRef = useRef<HTMLImageElement | null>(null);
  const cardImageRef = useRef<HTMLImageElement | null>(null);
  const headerPreviewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cardPreviewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [allowHeader, setAllowHeader] = useState(
    initialPickerTarget === knowledgeCentreImagePickerTarget.COURSE_HEADER ||
      initialPickerTarget === knowledgeCentreImagePickerTarget.BLOG_HEADER ||
      initialPickerTarget === null
  );
  const [allowContent, setAllowContent] = useState(
    initialPickerTarget === knowledgeCentreImagePickerTarget.BLOG_CONTENT || initialPickerTarget === null
  );
  const [uploadTagsInput, setUploadTagsInput] = useState("");
  const [draftImage, setDraftImage] = useState<DraftImageState | null>(null);
  const [headerEditor, setHeaderEditor] = useState<VariantEditorState>({
    crop: undefined,
    completedCrop: undefined
  });
  const [cardEditor, setCardEditor] = useState<VariantEditorState>({
    crop: undefined,
    completedCrop: undefined
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    return () => {
      if (draftImage?.objectUrl) {
        URL.revokeObjectURL(draftImage.objectUrl);
      }
    };
  }, [draftImage]);

  useEffect(() => {
    if (
      !draftImage ||
      !headerEditor.completedCrop ||
      !headerImageRef.current ||
      !headerPreviewCanvasRef.current
    ) {
      return;
    }

    renderSelectionToCanvas(headerImageRef.current, headerPreviewCanvasRef.current, {
      crop: headerEditor.completedCrop,
      targetWidth: HEADER_VARIANT.targetWidth,
      targetHeight: HEADER_VARIANT.targetHeight
    });
  }, [draftImage, headerEditor.completedCrop]);

  useEffect(() => {
    if (!draftImage || !cardEditor.completedCrop || !cardImageRef.current || !cardPreviewCanvasRef.current) {
      return;
    }

    renderSelectionToCanvas(cardImageRef.current, cardPreviewCanvasRef.current, {
      crop: cardEditor.completedCrop,
      targetWidth: CARD_VARIANT.targetWidth,
      targetHeight: CARD_VARIANT.targetHeight
    });
  }, [cardEditor.completedCrop, draftImage]);

  useEffect(() => {
    if (!allowHeader || !draftImage) {
      return;
    }

    if (!headerEditor.crop) {
      setHeaderEditor({
        crop: createCenteredAspectCrop(draftImage.width, draftImage.height, HEADER_VARIANT.aspectRatio),
        completedCrop: undefined
      });
    }

    if (!cardEditor.crop) {
      setCardEditor({
        crop: createCenteredAspectCrop(draftImage.width, draftImage.height, CARD_VARIANT.aspectRatio),
        completedCrop: undefined
      });
    }
  }, [allowHeader, cardEditor.crop, draftImage, headerEditor.crop]);

  const canUpload = useMemo(
    () =>
      Boolean(
        draftImage &&
          (!allowHeader ||
            (hasCompletedCrop(headerEditor.completedCrop) &&
              hasCompletedCrop(cardEditor.completedCrop) &&
              headerImageRef.current &&
              cardImageRef.current))
      ) && !isPending,
    [allowHeader, cardEditor.completedCrop, draftImage, headerEditor.completedCrop, isPending]
  );

  function setMessage(error: string | null) {
    setErrorMessage(error);
  }

  function clearDraftImage() {
    if (draftImage?.objectUrl) {
      URL.revokeObjectURL(draftImage.objectUrl);
    }

    setDraftImage(null);
    setHeaderEditor({ crop: undefined, completedCrop: undefined });
    setCardEditor({ crop: undefined, completedCrop: undefined });
  }

  function onUploadClick() {
    fileInputRef.current?.click();
  }

  async function onUploadFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setMessage(null);

    if (!file.type.startsWith("image/")) {
      setMessage("Please choose an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > knowledgeCentreImageUploadGuidance.maxUploadBytes) {
      setMessage("Image is too large. Maximum size is 20MB.");
      event.target.value = "";
      return;
    }

    try {
      const nextDraftImage = await readImageDimensions(file);
      const minWidth = allowHeader ? knowledgeCentreImageUploadGuidance.minWidth : CONTENT_MIN_WIDTH;
      const minHeight = allowHeader ? knowledgeCentreImageUploadGuidance.minHeight : CONTENT_MIN_HEIGHT;

      if (nextDraftImage.width < minWidth || nextDraftImage.height < minHeight) {
        URL.revokeObjectURL(nextDraftImage.objectUrl);
        setMessage(`Image is too small. Minimum size is ${minWidth}x${minHeight}.`);
        event.target.value = "";
        return;
      }

      clearDraftImage();
      setDraftImage({
        fileName: file.name,
        objectUrl: nextDraftImage.objectUrl,
        width: nextDraftImage.width,
        height: nextDraftImage.height
      });
      setHeaderEditor({
        crop: createCenteredAspectCrop(
          nextDraftImage.width,
          nextDraftImage.height,
          HEADER_VARIANT.aspectRatio
        ),
        completedCrop: undefined
      });
      setCardEditor({
        crop: createCenteredAspectCrop(
          nextDraftImage.width,
          nextDraftImage.height,
          CARD_VARIANT.aspectRatio
        ),
        completedCrop: undefined
      });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to prepare image upload.");
    } finally {
      event.target.value = "";
    }
  }

  function onUploadPreparedImage() {
    if (!allowHeader && !allowContent) {
      setMessage("Select at least one image use before uploading.");
      return;
    }

    if (!draftImage) {
      setMessage("Choose an image first.");
      return;
    }

    if (
      allowHeader &&
      (draftImage.width < knowledgeCentreImageUploadGuidance.minWidth ||
        draftImage.height < knowledgeCentreImageUploadGuidance.minHeight)
    ) {
      setMessage(
        `This image is too small for header use. Minimum size is ${knowledgeCentreImageUploadGuidance.minWidth}x${knowledgeCentreImageUploadGuidance.minHeight}.`
      );
      return;
    }

    if (
      allowHeader &&
      (!hasCompletedCrop(headerEditor.completedCrop) || !hasCompletedCrop(cardEditor.completedCrop))
    ) {
      setMessage("Set both the header crop and the card crop before uploading.");
      return;
    }

    startTransition(() => {
      void (async () => {
        try {
          const sourceImage =
            headerImageRef.current ??
            cardImageRef.current ??
            (draftImage ? await loadImageElement(draftImage.objectUrl) : null);

          if (!sourceImage) {
            setMessage("Image preview is still loading. Try again in a moment.");
            return;
          }

          const originalAsset = await buildPreparedImageAsset(sourceImage, {
            targetWidth: allowContent ? CONTENT_TARGET_WIDTH : MASTER_TARGET_WIDTH,
            targetHeight: allowContent ? CONTENT_TARGET_HEIGHT : MASTER_TARGET_HEIGHT
          });

          const variants = allowHeader
            ? await Promise.all([
                buildPreparedImageAsset(sourceImage, {
                  crop: headerEditor.completedCrop,
                  targetWidth: HEADER_VARIANT.targetWidth,
                  targetHeight: HEADER_VARIANT.targetHeight
                }),
                buildPreparedImageAsset(sourceImage, {
                  crop: cardEditor.completedCrop,
                  targetWidth: CARD_VARIANT.targetWidth,
                  targetHeight: CARD_VARIANT.targetHeight
                })
              ])
            : [];

          const upload = await requestKnowledgeCentreImageUploadForSession({
            allowHeader,
            allowContent,
            original: {
              fileSuffix: originalAsset.fileSuffix,
              contentType: originalAsset.contentType
            },
            variants: allowHeader
              ? [
                  {
                    variantType: knowledgeCentreImageVariantType.HEADER,
                    fileSuffix: variants[0]!.fileSuffix,
                    contentType: variants[0]!.contentType,
                    width: variants[0]!.width,
                    height: variants[0]!.height
                  },
                  {
                    variantType: knowledgeCentreImageVariantType.CARD,
                    fileSuffix: variants[1]!.fileSuffix,
                    contentType: variants[1]!.contentType,
                    width: variants[1]!.width,
                    height: variants[1]!.height
                  }
                ]
              : []
          });

          if (!upload.ok) {
            setMessage(upload.message);
            return;
          }

          const uploads = [
            fetch(upload.original.uploadUrl, {
              method: "PUT",
              headers: {
                "Content-Type": originalAsset.contentType
              },
              body: originalAsset.blob
            })
          ];

          if (allowHeader) {
            const headerUpload = upload.variants.header;
            const cardUpload = upload.variants.card;
            if (!headerUpload || !cardUpload) {
              setMessage("Image upload could not be prepared.");
              return;
            }

            uploads.push(
              fetch(headerUpload.uploadUrl, {
                method: "PUT",
                headers: {
                  "Content-Type": variants[0]!.contentType
                },
                body: variants[0]!.blob
              }),
              fetch(cardUpload.uploadUrl, {
                method: "PUT",
                headers: {
                  "Content-Type": variants[1]!.contentType
                },
                body: variants[1]!.blob
              })
            );
          }

          const responses = await Promise.all(uploads);
          if (responses.some((response) => !response.ok)) {
            setMessage("Upload failed. Please try again.");
            return;
          }

          const tagResult = await saveKnowledgeCentreImageTagsForSession({
            mediaId: upload.mediaId,
            tags: splitTags(uploadTagsInput)
          });

          if (!tagResult.ok) {
            setMessage(tagResult.message);
            return;
          }

          if (onUploadComplete) {
            await onUploadComplete(upload.mediaId);
            return;
          }

          if (postUploadHref) {
            router.push(postUploadHref);
          }
        } catch (error) {
          setMessage(error instanceof Error ? error.message : "Upload failed. Please try again.");
        }
      })();
    });
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
        <div className="space-y-1">
          <h3 className="text-lg font-semibold text-[#1c4966]">Add Knowledge Centre image</h3>
          <p className="text-sm text-muted-foreground">
            Upload one image and choose whether it can be used for course or blog headers, blog
            content, or both. All uploads are optimized before they are saved.
          </p>
        </div>

        <div className="mt-4 grid gap-3 rounded-2xl border border-[#d4dce4] bg-white p-4 md:grid-cols-2">
          <label className="flex items-start gap-3">
            <Checkbox
              checked={allowHeader}
              onCheckedChange={(checked) => setAllowHeader(Boolean(checked))}
              disabled={isPending}
            />
            <div className="space-y-1 text-sm">
              <span className="font-medium text-[#1c4966]">Course / blog header</span>
              <p className="text-muted-foreground">
                Used on blog and course header areas, plus the Knowledge Centre search cards. If you
                choose this, you will set both the wide header crop and the card crop.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3">
            <Checkbox
              checked={allowContent}
              onCheckedChange={(checked) => setAllowContent(Boolean(checked))}
              disabled={isPending}
            />
            <div className="space-y-1 text-sm">
              <span className="font-medium text-[#1c4966]">Blog content</span>
              <p className="text-muted-foreground">
                Used inside the blog body. These images are optimized and displayed at no more than
                half the page height when students read the blog.
              </p>
            </div>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button type="button" onClick={onUploadClick} disabled={isPending}>
            <ImagePlus className="h-4 w-4" />
            {draftImage ? "Choose different image" : "Choose image"}
          </Button>
          {draftImage ? (
            <p className="text-sm text-muted-foreground">
              {draftImage.fileName} ({draftImage.width} x {draftImage.height})
            </p>
          ) : null}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onUploadFileChange}
        />

        <div className="mt-4 space-y-2">
          <Label htmlFor="knowledge-image-upload-tags">Tags</Label>
          <Input
            id="knowledge-image-upload-tags"
            value={uploadTagsInput}
            onChange={(event) => setUploadTagsInput(event.target.value)}
            placeholder="For example maths, gcse, algebra"
            disabled={isPending}
          />
          <p className="text-xs text-muted-foreground">
            Separate tags with commas so the image can be found later in your image library.
          </p>
        </div>
      </div>

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {draftImage ? (
        <div className="space-y-4 rounded-2xl border border-[#d4dce4] bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h4 className="text-base font-semibold text-[#1c4966]">Prepare upload</h4>
              <p className="text-sm text-muted-foreground">
                For best header results, use around {knowledgeCentreImageUploadGuidance.recommendedWidth} x{" "}
                {knowledgeCentreImageUploadGuidance.recommendedHeight}. Content images are optimized for
                fast loading and constrained in the blog layout.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={clearDraftImage} disabled={isPending}>
                Cancel
              </Button>
              <Button type="button" onClick={onUploadPreparedImage} disabled={!canUpload}>
                Upload image
              </Button>
            </div>
          </div>

          {allowHeader ? (
            <div className="grid gap-4 xl:grid-cols-2">
              <VariantCropPanel
                title={HEADER_VARIANT.label}
                description="Used on the blog and course detail headers."
                aspectRatio={HEADER_VARIANT.aspectRatio}
                objectUrl={draftImage.objectUrl}
                crop={headerEditor.crop}
                onCropChange={(crop) =>
                  setHeaderEditor((current) => ({
                    ...current,
                    crop
                  }))
                }
                onCropComplete={(crop) =>
                  setHeaderEditor((current) => ({
                    ...current,
                    completedCrop: crop
                  }))
                }
                imageRef={headerImageRef}
                previewCanvasRef={headerPreviewCanvasRef}
              />

              <VariantCropPanel
                title={CARD_VARIANT.label}
                description="Used on the Knowledge Centre search cards."
                aspectRatio={CARD_VARIANT.aspectRatio}
                objectUrl={draftImage.objectUrl}
                crop={cardEditor.crop}
                onCropChange={(crop) =>
                  setCardEditor((current) => ({
                    ...current,
                    crop
                  }))
                }
                onCropComplete={(crop) =>
                  setCardEditor((current) => ({
                    ...current,
                    completedCrop: crop
                  }))
                }
                imageRef={cardImageRef}
                previewCanvasRef={cardPreviewCanvasRef}
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4 text-sm text-muted-foreground">
              This upload will be saved for blog content only. It will be optimized for fast loading and
              displayed at no more than half the page height inside the blog.
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

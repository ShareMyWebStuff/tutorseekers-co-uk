/* eslint-disable @next/next/no-img-element -- uses object URLs for local previews before upload */
"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type DragEvent,
  type SyntheticEvent
} from "react";
import Link from "next/link";
import ReactCrop, {
  centerCrop,
  makeAspectCrop,
  type Crop,
  type PixelCrop
} from "react-image-crop";
import { FaSearchMinus, FaSearchPlus, FaUndo, FaRedo } from "react-icons/fa";

import {
  mediaType,
  type MediaCategoryId,
  type MediaTypeId
} from "@/lib/member/media-constants";
import {
  membersProfileMediaProfileViewRoute,
  type MemberProfileMediaProfileSegment
} from "@/lib/member/profile-routes";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { uploadMediaFile } from "@/components/member/profile/media-upload-client-utils";

import "react-image-crop/dist/ReactCrop.css";

const PROFILE_PHOTO_MAX_BYTES = 8 * 1024 * 1024;
const PROFILE_VIDEO_MAX_BYTES = 100 * 1024 * 1024;
const MIN_PROFILE_PHOTO_DIMENSION = 256;

type MediaProfileAddClientProps = {
  memberId: number;
  mediaCatSegment: MemberProfileMediaProfileSegment;
  mediaCatId: MediaCategoryId;
  mediaTypeId: MediaTypeId;
  slotLimit: number | null;
  title: string;
  description: string;
  dragDropText: string;
};

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function ensureSquareCrop(mediaWidth: number, mediaHeight: number): Crop {
  return centerCrop(
    makeAspectCrop(
      {
        unit: "%",
        width: 90
      },
      1,
      mediaWidth,
      mediaHeight
    ),
    mediaWidth,
    mediaHeight
  );
}

function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const width = image.naturalWidth;
      const height = image.naturalHeight;
      URL.revokeObjectURL(objectUrl);
      resolve({ width, height });
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Unable to read image dimensions."));
    };
    image.src = objectUrl;
  });
}

function drawCropPreview(
  image: HTMLImageElement,
  canvas: HTMLCanvasElement,
  crop: PixelCrop,
  scale = 1,
  rotate = 0
): void {
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  const scaleX = image.naturalWidth / image.width;
  const scaleY = image.naturalHeight / image.height;
  const pixelRatio = window.devicePixelRatio || 1;

  const outputWidth = Math.max(1, Math.floor(crop.width * scaleX));
  const outputHeight = Math.max(1, Math.floor(crop.height * scaleY));

  canvas.width = Math.floor(outputWidth * pixelRatio);
  canvas.height = Math.floor(outputHeight * pixelRatio);

  context.save();
  context.scale(pixelRatio, pixelRatio);
  context.clearRect(0, 0, outputWidth, outputHeight);
  context.imageSmoothingQuality = "high";

  const cropX = crop.x * scaleX;
  const cropY = crop.y * scaleY;
  const centerX = image.naturalWidth / 2;
  const centerY = image.naturalHeight / 2;

  context.translate(-cropX, -cropY);
  context.translate(centerX, centerY);
  context.rotate(toRadians(rotate));
  context.scale(scale, scale);
  context.translate(-centerX, -centerY);

  context.drawImage(
    image,
    0,
    0,
    image.naturalWidth,
    image.naturalHeight,
    0,
    0,
    image.naturalWidth,
    image.naturalHeight
  );

  context.restore();
}

async function canvasToBlob(canvas: HTMLCanvasElement, fileType: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Unable to create cropped image."));
          return;
        }
        resolve(blob);
      },
      fileType,
      0.92
    );
  });
}

function contentTypeToExtension(contentType: string): string {
  if (contentType === "image/png") {
    return "png";
  }
  if (contentType === "image/webp") {
    return "webp";
  }
  return "jpg";
}

export function MediaProfileAddClient({
  memberId,
  mediaCatSegment,
  mediaCatId,
  mediaTypeId,
  slotLimit,
  title,
  description,
  dragDropText
}: MediaProfileAddClientProps) {
  const isProfilePhoto = mediaTypeId === mediaType.PROFILE_PHOTO;
  const inputId = `media-upload-file-${mediaCatSegment}`;

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dropActive, setDropActive] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [isPending, startTransition] = useTransition();

  const imageRef = useRef<HTMLImageElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const viewRoute = membersProfileMediaProfileViewRoute(memberId, mediaCatSegment);
  const maxBytes = isProfilePhoto ? PROFILE_PHOTO_MAX_BYTES : PROFILE_VIDEO_MAX_BYTES;
  const maxSizeInMb = Math.round(maxBytes / (1024 * 1024));

  useEffect(() => {
    if (!objectUrl) {
      return;
    }

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  useEffect(() => {
    if (!isProfilePhoto || !completedCrop || !imageRef.current || !previewCanvasRef.current) {
      return;
    }

    drawCropPreview(imageRef.current, previewCanvasRef.current, completedCrop, zoom, rotation);
  }, [isProfilePhoto, completedCrop, zoom, rotation]);

  const canUpload = useMemo(() => {
    if (!selectedFile) {
      return false;
    }

    if (!isProfilePhoto) {
      return true;
    }

    return Boolean(completedCrop);
  }, [completedCrop, isProfilePhoto, selectedFile]);

  async function onFilePicked(file: File | null): Promise<void> {
    setErrorMessage(null);

    if (!file) {
      setSelectedFile(null);
      setObjectUrl(null);
      setCrop(undefined);
      setCompletedCrop(undefined);
      return;
    }

    if (file.size > maxBytes) {
      setErrorMessage(
        `File is too large. Maximum size is ${Math.round(maxBytes / (1024 * 1024))}MB.`
      );
      return;
    }

    if (isProfilePhoto && !file.type.startsWith("image/")) {
      setErrorMessage("Please choose an image file.");
      return;
    }

    if (!isProfilePhoto && !file.type.startsWith("video/")) {
      setErrorMessage("Please choose a video file.");
      return;
    }

    if (isProfilePhoto) {
      try {
        const dimensions = await getImageDimensions(file);
        if (
          dimensions.width < MIN_PROFILE_PHOTO_DIMENSION ||
          dimensions.height < MIN_PROFILE_PHOTO_DIMENSION
        ) {
          setErrorMessage(
            `Image is too small. Minimum size is ${MIN_PROFILE_PHOTO_DIMENSION}x${MIN_PROFILE_PHOTO_DIMENSION}.`
          );
          return;
        }
      } catch {
        setErrorMessage("Unable to read image dimensions.");
        return;
      }
    }

    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }

    setSelectedFile(file);
    setObjectUrl(URL.createObjectURL(file));
    setZoom(1);
    setRotation(0);
    setCrop(undefined);
    setCompletedCrop(undefined);
  }

  function onDrop(event: DragEvent<HTMLLabelElement>): void {
    event.preventDefault();
    setDropActive(false);
    const file = event.dataTransfer.files?.[0] ?? null;
    void onFilePicked(file);
  }

  function onDragOver(event: DragEvent<HTMLLabelElement>): void {
    event.preventDefault();
    setDropActive(true);
  }

  function onDragLeave(event: DragEvent<HTMLLabelElement>): void {
    event.preventDefault();
    setDropActive(false);
  }

  function onImageLoad(event: SyntheticEvent<HTMLImageElement>): void {
    const image = event.currentTarget;
    const nextCrop = ensureSquareCrop(image.width, image.height);
    setCrop(nextCrop);
  }

  function onUploadClick(): void {
    if (!selectedFile) {
      setErrorMessage("Select a file first.");
      return;
    }

    startTransition(() => {
      void (async () => {
        try {
          let uploadBlob: Blob = selectedFile;
          let uploadName = selectedFile.name;
          let uploadContentType = selectedFile.type || "application/octet-stream";

          if (isProfilePhoto) {
            if (!previewCanvasRef.current || !completedCrop) {
              setErrorMessage("Select and crop your photo before upload.");
              return;
            }

            const preferredType =
              selectedFile.type && selectedFile.type.startsWith("image/")
                ? selectedFile.type
                : "image/jpeg";
            const blob = await canvasToBlob(previewCanvasRef.current, preferredType);
            uploadBlob = blob;
            uploadContentType = blob.type || preferredType;
            uploadName = `profile-photo.${contentTypeToExtension(uploadContentType)}`;
          }

          const result = await uploadMediaFile({
            file: uploadBlob,
            fileName: uploadName,
            contentType: uploadContentType,
            mediaCatId,
            mediaTypeId
          });

          if (!result.ok) {
            setErrorMessage(result.message);
            return;
          }

          window.location.assign(`${viewRoute}?uploaded=1`);
        } catch (error) {
          setErrorMessage(error instanceof Error ? error.message : "Unable to upload file.");
        }
      })();
    });
  }

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Card className="border-[#d4dce4] bg-card shadow-sm">
          <CardHeader className="space-y-4">
            <CardTitle className="text-2xl text-[#1c4966]">{title}</CardTitle>
            {isProfilePhoto ? (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">{description}</p>
                <div className="space-y-2 rounded-xl border border-[#d4dce4] bg-[#f8fafc] p-4">
                  <p className="text-sm text-[#1c4966]">1. Upload a photo of yourself.</p>
                  <p className="text-sm text-[#1c4966]">
                    2. Adjust the crop, zoom, or rotation so your face is easy to see.
                  </p>
                  <p className="text-sm text-[#1c4966]">
                    3. When you are happy with the preview, click Upload.
                  </p>
                </div>
              </div>
            ) : (
              <p className="whitespace-pre-line text-sm text-muted-foreground">{description}</p>
            )}
          </CardHeader>

          <CardContent className="space-y-5">
            {objectUrl ? (
              <div className="space-y-4 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
                <h2 className="text-lg font-semibold text-[#1c4966]">
                  {isProfilePhoto ? "Adjust your photo" : "Video Preview"}
                </h2>

                {isProfilePhoto ? (
                  <>
                    <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                      <div className="space-y-3">
                        <div className="overflow-hidden rounded-md border border-[#d4dce4] bg-white p-2">
                          <ReactCrop
                            crop={crop}
                            onChange={(_, percentCrop) => setCrop(percentCrop)}
                            onComplete={(nextCrop) => setCompletedCrop(nextCrop)}
                            aspect={1}
                            minWidth={64}
                            minHeight={64}
                          >
                            <img
                              ref={imageRef}
                              src={objectUrl}
                              alt="Selected profile photo"
                              onLoad={onImageLoad}
                              style={{
                                transform: `scale(${zoom}) rotate(${rotation}deg)`,
                                transformOrigin: "center"
                              }}
                              className="max-h-[420px] w-full object-contain"
                            />
                          </ReactCrop>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setRotation((value) => value - 5)}
                          >
                            <FaUndo className="mr-2 h-3 w-3" />
                            Rotate Left
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setRotation((value) => value + 5)}
                          >
                            <FaRedo className="mr-2 h-3 w-3" />
                            Rotate Right
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setZoom((value) => clamp(value - 0.1, 0.5, 4))}
                          >
                            <FaSearchMinus className="mr-2 h-3 w-3" />
                            Zoom Out
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setZoom((value) => clamp(value + 0.1, 0.5, 4))}
                          >
                            <FaSearchPlus className="mr-2 h-3 w-3" />
                            Zoom In
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="text-sm font-medium text-[#1c4966]">Photo preview</p>
                        <div className="overflow-hidden rounded-md border border-[#d4dce4] bg-white p-2">
                          <canvas
                            ref={previewCanvasRef}
                            className="h-auto w-full rounded-md object-contain"
                          />
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <video
                    src={objectUrl}
                    controls
                    className="max-h-[460px] w-full rounded-md border border-[#d4dce4] bg-black object-contain"
                  />
                )}
              </div>
            ) : null}

            <div className="space-y-3 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
              {isProfilePhoto ? (
                <div className="space-y-1">
                  {slotLimit !== null ? (
                    <p className="text-sm font-medium text-[#1c4966]">
                      You can upload up to {slotLimit} photos in total.
                    </p>
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    Supported photo file types only. Maximum file size: {maxSizeInMb}MB.
                  </p>
                </div>
              ) : null}
              <label
                htmlFor={inputId}
                onDrop={onDrop}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                className={`flex min-h-36 cursor-pointer items-center justify-center rounded-md border border-dashed px-4 py-5 text-center text-sm transition-colors ${
                  dropActive
                    ? "border-[#1c4966] bg-[#e7f0f8] text-[#1c4966]"
                    : "border-[#c8d6e2] bg-white text-muted-foreground"
                }`}
              >
                {isProfilePhoto ? (
                  <span className="space-y-1">
                    <span className="block text-sm font-medium text-[#1c4966]">
                      {dragDropText}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      Maximum file size: {maxSizeInMb}MB.
                    </span>
                  </span>
                ) : (
                  dragDropText
                )}
              </label>
              <input
                ref={fileInputRef}
                id={inputId}
                type="file"
                accept={isProfilePhoto ? "image/*" : "video/*"}
                className="hidden"
                onChange={(event) => {
                  void onFilePicked(event.target.files?.[0] ?? null);
                }}
              />
            </div>

            {errorMessage ? (
              <Alert variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}

            {isProfilePhoto ? (
              <p className="text-xs text-muted-foreground">
                Tip: Choose a bright, clear photo where your face is easy to recognise.
              </p>
            ) : null}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button asChild variant="outline" className="w-full sm:w-auto">
                <Link href={viewRoute}>Back</Link>
              </Button>
              <Button
                type="button"
                className="w-full sm:ml-auto sm:w-auto"
                onClick={onUploadClick}
                disabled={!canUpload || isPending}
              >
                Upload
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}

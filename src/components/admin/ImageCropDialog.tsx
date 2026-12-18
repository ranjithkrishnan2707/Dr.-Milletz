"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

interface ImageCropDialogProps {
  file: File;
  aspectRatio: number;
  onCancel: () => void;
  onCrop: (file: File) => Promise<void>;
}

interface PanOffset {
  x: number;
  y: number;
}

interface DragPosition {
  x: number;
  y: number;
}

type CropRatioPreset =
  | "recommended"
  | "original"
  | "square"
  | "portrait"
  | "landscape"
  | "banner";

const CANVAS_SIZE = 1600;

export function ImageCropDialog({
  file,
  aspectRatio,
  onCancel,
  onCrop,
}: ImageCropDialogProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragPositionRef = useRef<DragPosition | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [pan, setPan] = useState<PanOffset>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [ratioPreset, setRatioPreset] =
    useState<CropRatioPreset>("recommended");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeAspectRatio =
    ratioPreset === "original" && image
      ? image.naturalWidth / image.naturalHeight
      : ratioPreset === "square"
        ? 1
        : ratioPreset === "portrait"
          ? 4 / 5
          : ratioPreset === "landscape"
            ? 16 / 9
            : ratioPreset === "banner"
              ? 16 / 7
              : aspectRatio;
  const canvasWidth = Math.max(
    1,
    Math.round(CANVAS_SIZE * Math.min(activeAspectRatio, 1))
  );
  const canvasHeight = Math.max(
    1,
    Math.round(CANVAS_SIZE / Math.max(activeAspectRatio, 1))
  );

  useEffect(() => {
    let active = true;
    const objectUrl = URL.createObjectURL(file);
    const loadedImage = new window.Image();
    loadedImage.onload = () => {
      if (!active) return;
      setImage(loadedImage);
      setError(null);
    };
    loadedImage.onerror = () => {
      if (active) setError("Could not read this image.");
    };
    loadedImage.src = objectUrl;

    return () => {
      active = false;
      loadedImage.onload = null;
      loadedImage.onerror = null;
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || !image) return;

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const scale =
      Math.max(
        canvasWidth / image.naturalWidth,
        canvasHeight / image.naturalHeight
      ) * zoom;
    const imageWidth = image.naturalWidth * scale;
    const imageHeight = image.naturalHeight * scale;
    const left = Math.max(
      canvasWidth - imageWidth,
      Math.min(0, (canvasWidth - imageWidth) / 2 + pan.x)
    );
    const top = Math.max(
      canvasHeight - imageHeight,
      Math.min(0, (canvasHeight - imageHeight) / 2 + pan.y)
    );

    context.clearRect(0, 0, canvasWidth, canvasHeight);
    context.drawImage(image, left, top, imageWidth, imageHeight);
  }, [canvasHeight, canvasWidth, image, pan, zoom]);

  function handlePointerDown(event: PointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragPositionRef.current = { x: event.clientX, y: event.clientY };
  }

  function handlePointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const previousPosition = dragPositionRef.current;
    if (!previousPosition) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const deltaX = ((event.clientX - previousPosition.x) * canvasWidth) /
      bounds.width;
    const deltaY = ((event.clientY - previousPosition.y) * canvasHeight) /
      bounds.height;

    setPan((current) => ({
      x: current.x + deltaX,
      y: current.y + deltaY,
    }));
    dragPositionRef.current = { x: event.clientX, y: event.clientY };
  }

  function handlePointerUp() {
    dragPositionRef.current = null;
  }

  function handleRatioChange(value: CropRatioPreset) {
    setRatioPreset(value);
    setPan({ x: 0, y: 0 });
    setZoom(1);
  }

  async function handleCrop() {
    const canvas = canvasRef.current;
    if (!canvas || !image || processing) return;

    setProcessing(true);
    setError(null);
    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) =>
            result
              ? resolve(result)
              : reject(new Error("Could not create the cropped image.")),
          "image/webp",
          0.9
        );
      });
      const outputType = blob.type === "image/webp" ? "image/webp" : "image/png";
      const extension = outputType === "image/webp" ? "webp" : "png";
      const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
      await onCrop(
        new File([blob], `${baseName}-cropped.${extension}`, {
          type: outputType,
          lastModified: Date.now(),
        })
      );
      onCancel();
    } catch (cropError) {
      setError(
        cropError instanceof Error
          ? cropError.message
          : "Could not crop this image."
      );
    } finally {
      if (canvasRef.current) setProcessing(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 sm:p-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="image-crop-title"
        className="max-h-[95vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-card-white p-4 shadow-2xl sm:p-6"
      >
        <h2
          id="image-crop-title"
          className="font-serif text-xl font-bold text-dark-green"
        >
          Crop Image
        </h2>
        <p className="mt-1 text-sm text-dark-green/70">
          Choose a crop shape, drag to position the image, and adjust the zoom.
          Select Original image to preserve its full aspect ratio.
        </p>

        <label className="mt-4 flex flex-wrap items-center gap-3 text-sm font-medium text-dark-green">
          Crop shape
          <select
            value={ratioPreset}
            onChange={(event) =>
              handleRatioChange(event.target.value as CropRatioPreset)
            }
            className="min-w-48 rounded-lg border border-beige-border bg-white px-3 py-2"
          >
            <option value="recommended">Recommended for this upload</option>
            <option value="original">
              {image
                ? `Original image (${image.naturalWidth} × ${image.naturalHeight})`
                : "Original image"}
            </option>
            <option value="square">Square (1:1)</option>
            <option value="portrait">Portrait (4:5)</option>
            <option value="landscape">Landscape (16:9)</option>
            <option value="banner">Wide banner (16:7)</option>
          </select>
        </label>

        <div className="mt-4 overflow-hidden rounded-xl border border-beige-border bg-natural-beige">
          <canvas
            ref={canvasRef}
            aria-label="Image cropping preview"
            className="mx-auto block h-auto max-h-[58vh] w-full touch-none cursor-grab active:cursor-grabbing"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />
        </div>

        <label className="mt-4 flex items-center gap-4 text-sm font-medium text-dark-green">
          Zoom
          <input
            type="range"
            min="1"
            max="3"
            step="0.01"
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
            className="min-w-0 flex-1 accent-deep-green"
          />
        </label>

        {error && (
          <p role="alert" className="mt-3 text-sm font-medium text-red-700">
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            disabled={processing}
            onClick={onCancel}
            className="rounded-full border border-beige-border px-5 py-2.5 text-sm font-semibold text-dark-green hover:bg-natural-beige disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!image || processing}
            onClick={() => void handleCrop()}
            className="rounded-full bg-deep-green px-5 py-2.5 text-sm font-semibold text-warm-ivory hover:bg-deep-green-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {processing ? "Cropping and uploading..." : "Crop and Upload"}
          </button>
        </div>
      </section>
    </div>
  );
}

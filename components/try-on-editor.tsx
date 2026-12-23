"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { TrackedLink } from "@/components/tracked-link";
import { bookingUrl } from "@/data/site-content";
import { cylindricalSourceX, desaturateInk, knockOutLightBackground } from "@/lib/try-on-ink";

const MAX_EDGE = 1600;

type Transform = {
  x: number;
  y: number;
  scale: number;
  rotation: number;
};

type PointerPoint = { x: number; y: number };

const fieldClass =
  "mt-2 block w-full accent-[#bc8f4d]";

function isHeic(file: File) {
  return /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
}

async function decodeFile(file: File) {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file);
    } catch {
      // Fall through to an HTML image element.
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function sourceSize(source: CanvasImageSource & { width?: number; height?: number; naturalWidth?: number; naturalHeight?: number }) {
  const width = source.naturalWidth || source.width || 0;
  const height = source.naturalHeight || source.height || 0;
  return { width, height };
}

async function fileToCanvas(file: File) {
  const source = await decodeFile(file);
  const { width, height } = sourceSize(source);
  if (!width || !height) throw new Error("That photo could not be read.");
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot draw photos.");
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  if ("close" in source) source.close();
  return canvas;
}

function processDesign(source: HTMLCanvasElement, blackAndGrey: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const context = canvas.getContext("2d");
  if (!context) return source;
  context.drawImage(source, 0, 0);
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  knockOutLightBackground(image);
  if (blackAndGrey) desaturateInk(image);
  context.putImageData(image, 0, 0);
  return canvas;
}

function warpDesign(source: HTMLCanvasElement, wrap: number) {
  if (wrap <= 0.01) return source;
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const context = canvas.getContext("2d");
  const sourceContext = source.getContext("2d");
  if (!context || !sourceContext) return source;

  const src = sourceContext.getImageData(0, 0, source.width, source.height);
  const dest = context.createImageData(source.width, source.height);

  for (let x = 0; x < source.width; x += 1) {
    const sampleX = cylindricalSourceX(x, source.width, wrap);
    const x0 = Math.floor(sampleX);
    const x1 = Math.min(source.width - 1, x0 + 1);
    const mix = sampleX - x0;
    for (let y = 0; y < source.height; y += 1) {
      const i0 = (y * source.width + x0) * 4;
      const i1 = (y * source.width + x1) * 4;
      const di = (y * source.width + x) * 4;
      dest.data[di] = src.data[i0] * (1 - mix) + src.data[i1] * mix;
      dest.data[di + 1] = src.data[i0 + 1] * (1 - mix) + src.data[i1 + 1] * mix;
      dest.data[di + 2] = src.data[i0 + 2] * (1 - mix) + src.data[i1 + 2] * mix;
      dest.data[di + 3] = src.data[i0 + 3] * (1 - mix) + src.data[i1 + 3] * mix;
    }
  }

  context.putImageData(dest, 0, 0);
  return canvas;
}

function distance(a: PointerPoint, b: PointerPoint) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function angle(a: PointerPoint, b: PointerPoint) {
  return Math.atan2(b.y - a.y, b.x - a.x);
}

export function TryOnEditor() {
  const bodyInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const designInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bodyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const designCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const inkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointersRef = useRef(new Map<number, PointerPoint>());
  const gestureRef = useRef<{
    mode: "drag" | "pinch";
    start: Transform;
    origin: PointerPoint;
    startDistance: number;
    startAngle: number;
  } | null>(null);

  const [hasBody, setHasBody] = useState(false);
  const [hasDesign, setHasDesign] = useState(false);
  const [transform, setTransform] = useState<Transform>({ x: 0, y: 0, scale: 0.42, rotation: 0 });
  const [ink, setInk] = useState(0.7);
  const [soften, setSoften] = useState(0.8);
  const [wrap, setWrap] = useState(0.28);
  const [blackAndGrey, setBlackAndGrey] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [readyToBook, setReadyToBook] = useState(false);

  useEffect(() => {
    const design = designCanvasRef.current;
    inkCanvasRef.current = design ? warpDesign(processDesign(design, blackAndGrey), wrap) : null;
  }, [blackAndGrey, hasDesign, wrap]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const body = bodyCanvasRef.current;
    if (!canvas || !body) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    canvas.width = body.width;
    canvas.height = body.height;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(body, 0, 0);

    const prepared = inkCanvasRef.current;
    if (!prepared) return;

    context.save();
    context.translate(transform.x, transform.y);
    context.rotate(transform.rotation);
    context.scale(transform.scale, transform.scale);
    context.globalAlpha = ink;
    context.globalCompositeOperation = "multiply";
    if (soften > 0) context.filter = `blur(${soften}px)`;
    context.drawImage(prepared, -prepared.width / 2, -prepared.height / 2);
    context.restore();
  }, [ink, soften, transform]);

  useEffect(() => {
    const design = designCanvasRef.current;
    inkCanvasRef.current = design ? warpDesign(processDesign(design, blackAndGrey), wrap) : null;
    draw();
  }, [blackAndGrey, draw, hasBody, hasDesign, wrap]);

  async function onPick(file: File | undefined, kind: "body" | "design") {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/") && !isHeic(file)) {
      setError("Use a photo from your camera or a JPG, PNG, or HEIC file.");
      return;
    }
    try {
      const canvas = await fileToCanvas(file);
      if (kind === "body") {
        bodyCanvasRef.current = canvas;
        setHasBody(true);
        setTransform({
          x: canvas.width / 2,
          y: canvas.height / 2,
          scale: Math.min(0.55, (canvas.width * 0.55) / Math.max(canvas.width, 1)),
          rotation: 0,
        });
      } else {
        designCanvasRef.current = canvas;
        setHasDesign(true);
        const body = bodyCanvasRef.current;
        if (body) {
          const fit = Math.min(body.width, body.height) * 0.55;
          setTransform((current) => ({
            ...current,
            x: body.width / 2,
            y: body.height / 2,
            scale: fit / Math.max(canvas.width, canvas.height),
          }));
        }
      }
      setReadyToBook(true);
    } catch {
      setError(
        isHeic(file)
          ? "This browser could not open that HEIC photo. Save it as JPG and try again."
          : "That photo could not be opened. Try a JPG or PNG.",
      );
    }
  }

  function canvasPoint(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onPointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (!hasDesign) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, canvasPoint(event));
    const points = [...pointersRef.current.values()];
    if (points.length === 1) {
      gestureRef.current = {
        mode: "drag",
        start: transform,
        origin: points[0],
        startDistance: 0,
        startAngle: 0,
      };
    } else if (points.length >= 2) {
      gestureRef.current = {
        mode: "pinch",
        start: transform,
        origin: points[0],
        startDistance: distance(points[0], points[1]),
        startAngle: angle(points[0], points[1]),
      };
    }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (!pointersRef.current.has(event.pointerId) || !gestureRef.current) return;
    pointersRef.current.set(event.pointerId, canvasPoint(event));
    const points = [...pointersRef.current.values()];
    const gesture = gestureRef.current;

    if (gesture.mode === "drag" && points[0]) {
      setTransform({
        ...gesture.start,
        x: gesture.start.x + (points[0].x - gesture.origin.x),
        y: gesture.start.y + (points[0].y - gesture.origin.y),
      });
      return;
    }

    if (points.length >= 2 && gesture.startDistance > 0) {
      const nextDistance = distance(points[0], points[1]);
      const nextAngle = angle(points[0], points[1]);
      setTransform({
        ...gesture.start,
        scale: Math.min(2.4, Math.max(0.08, gesture.start.scale * (nextDistance / gesture.startDistance))),
        rotation: gesture.start.rotation + (nextAngle - gesture.startAngle),
      });
    }
  }

  function onPointerUp(event: ReactPointerEvent<HTMLCanvasElement>) {
    pointersRef.current.delete(event.pointerId);
    const points = [...pointersRef.current.values()];
    if (points.length === 1) {
      gestureRef.current = {
        mode: "drag",
        start: transform,
        origin: points[0],
        startDistance: 0,
        startAngle: 0,
      };
    } else {
      gestureRef.current = null;
    }
  }

  function downloadResult() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "illustrated-alex-tattoo-try-on.jpg";
      link.click();
      URL.revokeObjectURL(url);
    }, "image/jpeg", 0.92);
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[#7d5b2e]/40 bg-[#0f0f0f] p-5 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#be9a62]">1. Your photo</p>
        <h2 className="font-display mt-2 text-2xl font-semibold text-[#f0dfbf]">Photograph the body area</h2>
        <p className="mt-2 text-sm leading-6 text-[#dbc8a7]">
          Use a clear, well-lit photo of the skin. The picture stays on your phone or computer.
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="min-h-11 rounded-full border border-[#bc8f4d] bg-[#bc8f4d] px-5 py-2.5 text-xs font-semibold tracking-[0.1em] text-[#1e1408]"
          >
            TAKE PHOTO
          </button>
          <button
            type="button"
            onClick={() => bodyInputRef.current?.click()}
            className="min-h-11 rounded-full border border-[#bc8f4d] bg-transparent px-5 py-2.5 text-xs font-semibold tracking-[0.1em] text-[#e7d4b4]"
          >
            CHOOSE FILE
          </button>
        </div>
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*,.heic,.heif"
          capture="environment"
          className="sr-only"
          onChange={(event) => onPick(event.target.files?.[0], "body")}
        />
        <input
          ref={bodyInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
          className="sr-only"
          onChange={(event) => onPick(event.target.files?.[0], "body")}
        />
      </section>

      <section className="rounded-xl border border-[#7d5b2e]/40 bg-[#0f0f0f] p-5 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#be9a62]">2. The design</p>
        <h2 className="font-display mt-2 text-2xl font-semibold text-[#f0dfbf]">Upload your tattoo art</h2>
        <p className="mt-2 text-sm leading-6 text-[#dbc8a7]">
          A design on white or light paper works best. The light background is lifted off so the ink can sit in the skin.
        </p>
        <button
          type="button"
          onClick={() => designInputRef.current?.click()}
          className="mt-4 min-h-11 rounded-full border border-[#bc8f4d] bg-transparent px-5 py-2.5 text-xs font-semibold tracking-[0.1em] text-[#e7d4b4]"
        >
          UPLOAD DESIGN
        </button>
        <input
          ref={designInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
          className="sr-only"
          onChange={(event) => onPick(event.target.files?.[0], "design")}
        />
      </section>

      {error ? <p className="text-sm leading-6 text-[#f0b4a0]">{error}</p> : null}

      {hasBody ? (
        <section className="rounded-xl border border-[#7d5b2e]/40 bg-[#0f0f0f] p-5 sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#be9a62]">3. Place it</p>
          <h2 className="font-display mt-2 text-2xl font-semibold text-[#f0dfbf]">Drag, pinch, and rotate</h2>
          <p className="mt-2 text-sm leading-6 text-[#dbc8a7]">
            Drag to move. On a phone, pinch to resize and twist to rotate. The sliders do the same on a computer.
          </p>
          <canvas
            ref={canvasRef}
            className="mt-4 w-full touch-none rounded-xl bg-black"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          />

          {hasDesign ? (
            <div className="mt-5 space-y-4">
              <label className="block text-sm text-[#f0dfbf]">
                Size
                <input
                  className={fieldClass}
                  type="range"
                  min={0.08}
                  max={2.2}
                  step={0.01}
                  value={transform.scale}
                  onChange={(event) => setTransform((current) => ({ ...current, scale: Number(event.target.value) }))}
                />
              </label>
              <label className="block text-sm text-[#f0dfbf]">
                Rotate
                <input
                  className={fieldClass}
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={Math.round((transform.rotation * 180) / Math.PI)}
                  onChange={(event) =>
                    setTransform((current) => ({
                      ...current,
                      rotation: (Number(event.target.value) * Math.PI) / 180,
                    }))
                  }
                />
              </label>
              <label className="block text-sm text-[#f0dfbf]">
                Ink strength
                <input
                  className={fieldClass}
                  type="range"
                  min={0.25}
                  max={1}
                  step={0.01}
                  value={ink}
                  onChange={(event) => setInk(Number(event.target.value))}
                />
              </label>
              <label className="block text-sm text-[#f0dfbf]">
                Soften
                <input
                  className={fieldClass}
                  type="range"
                  min={0}
                  max={2.4}
                  step={0.1}
                  value={soften}
                  onChange={(event) => setSoften(Number(event.target.value))}
                />
              </label>
              <label className="block text-sm text-[#f0dfbf]">
                Wrap around the arm
                <input
                  className={fieldClass}
                  type="range"
                  min={0}
                  max={0.85}
                  step={0.01}
                  value={wrap}
                  onChange={(event) => setWrap(Number(event.target.value))}
                />
              </label>
              <label className="flex items-center gap-3 text-sm text-[#dbc8a7]">
                <input
                  type="checkbox"
                  checked={blackAndGrey}
                  onChange={(event) => setBlackAndGrey(event.target.checked)}
                  className="h-5 w-5 accent-[#bc8f4d]"
                />
                Black and grey
              </label>
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#dbc8a7]">Upload a design to place it on this photo.</p>
          )}

          {hasDesign ? (
            <button
              type="button"
              onClick={downloadResult}
              className="mt-5 min-h-11 rounded-full border border-[#bc8f4d] bg-transparent px-5 py-2.5 text-xs font-semibold tracking-[0.1em] text-[#e7d4b4]"
            >
              DOWNLOAD PREVIEW
            </button>
          ) : null}
        </section>
      ) : null}

      {readyToBook && hasBody && hasDesign ? (
        <section className="rounded-xl border border-[#7d5b2e]/40 bg-[#0f0f0f] p-5 sm:p-6">
          <TrackedLink
            href={bookingUrl}
            eventName="book_now_click"
            eventParams={{ source: "try_on_result" }}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center rounded-full border border-[#bc8f4d] bg-[#bc8f4d] px-6 py-3 text-xs font-semibold tracking-[0.12em] text-[#1e1408]"
          >
            BOOK THIS TATTOO
          </TrackedLink>
          <p className="mt-3 text-sm leading-6 text-[#dbc8a7]">
            This is a placement preview. The real piece is custom-drawn by the artist for your body, not copied from this
            mockup.
          </p>
        </section>
      ) : null}
    </div>
  );
}

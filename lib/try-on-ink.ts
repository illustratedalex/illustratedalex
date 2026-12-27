export type InkPixelBuffer = {
  data: Uint8ClampedArray;
  width: number;
  height: number;
};

export function luminance(r: number, g: number, b: number) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function knockOutLightBackground(buffer: InkPixelBuffer, threshold = 232) {
  const { data } = buffer;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a === 0) continue;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const lum = luminance(r, g, b);
    const chroma = max - min;

    if (lum >= threshold && chroma < 30) {
      data[i + 3] = 0;
      continue;
    }

    const fadeStart = threshold - 26;
    if (lum >= fadeStart && chroma < 38) {
      const fade = (lum - fadeStart) / (threshold - fadeStart);
      data[i + 3] = Math.round(a * (1 - Math.min(1, Math.max(0, fade))));
    }
  }
  return buffer;
}

export function desaturateInk(buffer: InkPixelBuffer) {
  const { data } = buffer;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const grey = Math.round(luminance(data[i], data[i + 1], data[i + 2]));
    data[i] = grey;
    data[i + 1] = grey;
    data[i + 2] = grey;
  }
  return buffer;
}

export function cylindricalSourceX(destX: number, width: number, wrap: number) {
  if (wrap <= 0 || width <= 1) return destX;
  const nx = (destX / (width - 1)) * 2 - 1;
  const max = Math.min(0.92, Math.max(0, wrap)) * (Math.PI / 2);
  const mapped = Math.asin(Math.max(-1, Math.min(1, nx * Math.sin(max)))) / max;
  return ((mapped + 1) / 2) * (width - 1);
}

// Relative sizing keeps the initial fit and range consistent regardless of upload order or image dimensions.
export function fitScale(bodyWidth: number, bodyHeight: number, designWidth: number, designHeight: number) {
  return Math.min(bodyWidth, bodyHeight) * 0.55 / Math.max(designWidth, designHeight, 1);
}

export function clampScale(value: number) {
  return Math.min(5, Math.max(0.05, value));
}

export function normalizeRotation(radians: number) {
  const turn = Math.PI * 2;
  return ((radians + Math.PI) % turn + turn) % turn - Math.PI;
}

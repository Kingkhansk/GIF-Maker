import { GIFEncoder, applyPalette, quantize, RGBColor } from 'gifenc';
import { AnimationLayer, CanvasConfig, ExportConfig } from '../types/animation';
import { getCycleDurationMs, renderFrame } from './renderer';

export interface ExportProgress {
  phase: 'rendering' | 'encoding' | 'done';
  current: number;
  total: number;
  message: string;
}

export interface ExportResult {
  blob: Blob;
  url: string;
  sizeBytes: number;
  frameCount: number;
  width: number;
  height: number;
  durationMs: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load layer image'));
    img.src = src;
  });
}

async function ensureImages(layers: AnimationLayer[]): Promise<Map<string, HTMLImageElement>> {
  const map = new Map<string, HTMLImageElement>();
  const uniqueSrcs = Array.from(new Set(layers.map((l) => l.imageSrc)));
  await Promise.all(
    uniqueSrcs.map(async (src) => {
      const img = await loadImage(src);
      map.set(src, img);
    })
  );
  return map;
}

function buildTimestamps(durationMs: number, fps: number, pingPong: boolean): { times: number[]; delays: number[] } {
  const rawCount = Math.max(2, Math.round((durationMs / 1000) * fps));
  const forwardTimes: number[] = [];
  for (let i = 0; i < rawCount; i++) {
    forwardTimes.push((i / rawCount) * durationMs);
  }

  let times = forwardTimes;
  if (pingPong && rawCount > 2) {
    const reverseTimes = forwardTimes.slice(1, rawCount - 1).reverse();
    times = [...forwardTimes, ...reverseTimes];
  }

  const totalFrames = times.length;
  const totalDuration = pingPong && rawCount > 2 ? durationMs * 2 : durationMs;
  // Distribute delays accurately in 10ms centisecond increments so GIF playback matches duration
  const totalCs = Math.max(totalFrames * 2, Math.round(totalDuration / 10));
  const delays: number[] = [];
  let prevCs = 0;
  for (let i = 0; i < totalFrames; i++) {
    const targetCs = Math.round(((i + 1) / totalFrames) * totalCs);
    const frameCs = Math.max(2, targetCs - prevCs); // min 20ms per GIF spec
    delays.push(frameCs * 10);
    prevCs += frameCs;
  }

  return { times, delays };
}

/**
 * Quantizes an RGBA image using high-quality rgb565 for opaque pixels
 * and reserves palette index 0 for crisp 1-bit transparency when enabled.
 */
function encodeTransparentFrame(
  data: Uint8ClampedArray,
  maxColors: number,
  alphaThreshold: number
): { index: Uint8Array; palette: RGBColor[] } {
  const pixelCount = data.length / 4;
  // Extract only opaque pixels for cleaner palette allocation
  let opaqueCount = 0;
  for (let i = 0; i < pixelCount; i++) {
    if (data[i * 4 + 3] >= alphaThreshold) opaqueCount++;
  }

  if (opaqueCount === 0) {
    return {
      index: new Uint8Array(pixelCount), // all 0 = transparent
      palette: [[0, 0, 0]],
    };
  }

  const opaqueBytes = new Uint8Array(opaqueCount * 4);
  let ptr = 0;
  for (let i = 0; i < pixelCount; i++) {
    const off = i * 4;
    if (data[off + 3] >= alphaThreshold) {
      opaqueBytes[ptr++] = data[off];
      opaqueBytes[ptr++] = data[off + 1];
      opaqueBytes[ptr++] = data[off + 2];
      opaqueBytes[ptr++] = 255;
    }
  }

  const paletteBudget = Math.max(2, Math.min(255, maxColors - 1));
  const opaquePalette = quantize(opaqueBytes, paletteBudget, { format: 'rgb565' });
  const mappedOpaque = applyPalette(data, opaquePalette, 'rgb565');

  const finalPalette: RGBColor[] = [[0, 0, 0], ...opaquePalette];
  const index = new Uint8Array(pixelCount);
  for (let i = 0; i < pixelCount; i++) {
    if (data[i * 4 + 3] < alphaThreshold) {
      index[i] = 0;
    } else {
      index[i] = mappedOpaque[i] + 1;
    }
  }
  return { index, palette: finalPalette };
}

export async function exportAnimationToGIF(
  layers: AnimationLayer[],
  canvasConfig: CanvasConfig,
  exportConfig: ExportConfig,
  onProgress?: (p: ExportProgress) => void
): Promise<ExportResult> {
  const width = Math.max(32, Math.round(canvasConfig.width * exportConfig.scale));
  const height = Math.max(32, Math.round(canvasConfig.height * exportConfig.scale));

  const images = await ensureImages(layers);
  const cycleDuration = getCycleDurationMs(layers);
  const { times, delays } = buildTimestamps(cycleDuration, exportConfig.fps, exportConfig.pingPong);

  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext('2d', { willReadFrequently: true })!;

  const useTransparency = exportConfig.transparent && canvasConfig.background.mode === 'transparent';
  const scaledCanvasConfig: CanvasConfig = {
    ...canvasConfig,
    width,
    height,
    showGuide: false,
  };

  // Render all RGBA frames first so global palette sampling can see every frame if selected
  const framesRGBA: Uint8ClampedArray[] = [];
  for (let i = 0; i < times.length; i++) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.scale(exportConfig.scale, exportConfig.scale);
    renderFrame(ctx, canvasConfig.width, canvasConfig.height, layers, images, canvasConfig, times[i], {
      onionSkin: false,
      showGuide: false,
      forceMatteColor: !useTransparency && canvasConfig.background.mode === 'transparent'
        ? exportConfig.matteColor
        : undefined,
    });
    ctx.restore();

    const imgData = ctx.getImageData(0, 0, width, height);
    framesRGBA.push(imgData.data);

    onProgress?.({
      phase: 'rendering',
      current: i + 1,
      total: times.length,
      message: `Rendering frame ${i + 1} of ${times.length}`,
    });

    // Yield to browser so UI progress updates smoothly
    await new Promise((r) => setTimeout(r, 0));
  }

  // Silence unused variable note
  void scaledCanvasConfig;

  const gif = GIFEncoder();

  // Optional shared global palette (sampled across frames) for smaller files
  let globalPalette: RGBColor[] | null = null;
  if (!useTransparency && exportConfig.qualityMode === 'global') {
    const sampleStep = Math.max(1, Math.floor(framesRGBA.length / 8));
    const sampled: Uint8ClampedArray[] = [];
    for (let i = 0; i < framesRGBA.length; i += sampleStep) {
      sampled.push(framesRGBA[i]);
    }
    const perFrameBytes = Math.min(sampled[0].length, 16000 * 4);
    const totalLen = sampled.length * perFrameBytes;
    const pool = new Uint8Array(totalLen);
    let offset = 0;
    for (const f of sampled) {
      const stride = Math.max(1, Math.floor(f.length / perFrameBytes));
      let p = 0;
      for (let i = 0; i + 3 < f.length && p < perFrameBytes; i += stride * 4) {
        pool[offset + p] = f[i];
        pool[offset + p + 1] = f[i + 1];
        pool[offset + p + 2] = f[i + 2];
        pool[offset + p + 3] = 255;
        p += 4;
      }
      offset += perFrameBytes;
    }
    globalPalette = quantize(pool, exportConfig.maxColors, { format: 'rgb565' });
  }

  for (let i = 0; i < framesRGBA.length; i++) {
    const rgba = framesRGBA[i];
    const delay = delays[i];
    const isFirst = i === 0;

    if (useTransparency) {
      const { index, palette } = encodeTransparentFrame(
        rgba,
        exportConfig.maxColors,
        exportConfig.alphaThreshold
      );
      gif.writeFrame(index, width, height, {
        palette,
        delay,
        transparent: true,
        transparentIndex: 0,
        dispose: 2, // clear previous frame to transparent background before next frame
        repeat: isFirst ? exportConfig.repeat : undefined,
      });
    } else if (globalPalette) {
      const index = applyPalette(rgba, globalPalette, 'rgb565');
      gif.writeFrame(index, width, height, {
        palette: isFirst ? globalPalette : undefined,
        delay,
        dispose: -1,
        repeat: isFirst ? exportConfig.repeat : undefined,
      });
    } else {
      const palette = quantize(rgba, exportConfig.maxColors, { format: 'rgb565' });
      const index = applyPalette(rgba, palette, 'rgb565');
      gif.writeFrame(index, width, height, {
        palette,
        delay,
        dispose: -1,
        repeat: isFirst ? exportConfig.repeat : undefined,
      });
    }

    onProgress?.({
      phase: 'encoding',
      current: i + 1,
      total: framesRGBA.length,
      message: `Encoding GIF frame ${i + 1} of ${framesRGBA.length}`,
    });

    await new Promise((r) => setTimeout(r, 0));
  }

  gif.finish();
  const bytes = gif.bytes();
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: 'image/gif' });
  const url = URL.createObjectURL(blob);

  const totalDelay = delays.reduce((sum, d) => sum + d, 0);

  onProgress?.({
    phase: 'done',
    current: framesRGBA.length,
    total: framesRGBA.length,
    message: 'GIF ready',
  });

  return {
    blob,
    url,
    sizeBytes: blob.size,
    frameCount: framesRGBA.length,
    width,
    height,
    durationMs: totalDelay,
  };
}

export async function exportSpriteSheetPNG(
  layers: AnimationLayer[],
  canvasConfig: CanvasConfig,
  fps: number,
  scale = 1
): Promise<{ url: string; blob: Blob; frameCount: number; width: number; height: number }> {
  const images = await ensureImages(layers);
  const cycleDuration = getCycleDurationMs(layers);
  const { times } = buildTimestamps(cycleDuration, fps, false);

  const cellW = Math.max(32, Math.round(canvasConfig.width * scale));
  const cellH = Math.max(32, Math.round(canvasConfig.height * scale));
  const sheet = document.createElement('canvas');
  sheet.width = cellW * times.length;
  sheet.height = cellH;
  const ctx = sheet.getContext('2d')!;

  times.forEach((t, idx) => {
    ctx.save();
    ctx.translate(idx * cellW, 0);
    ctx.scale(scale, scale);
    renderFrame(ctx, canvasConfig.width, canvasConfig.height, layers, images, canvasConfig, t, {
      onionSkin: false,
      showGuide: false,
    });
    ctx.restore();
  });

  const blob = await new Promise<Blob>((resolve, reject) => {
    sheet.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to build sprite sheet'))), 'image/png');
  });

  return {
    blob,
    url: URL.createObjectURL(blob),
    frameCount: times.length,
    width: sheet.width,
    height: sheet.height,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

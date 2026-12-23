import {
  AnimationLayer,
  CanvasConfig,
  DEFAULT_KEYFRAME_PROPS,
  KeyframeProps,
  KeyframeStop,
} from '../types/animation';
import { buildFilterString } from './cssKeyframes';
import { parseEasing } from './easing';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function interpolateProps(a: KeyframeProps, b: KeyframeProps, t: number): KeyframeProps {
  return {
    translateX: lerp(a.translateX, b.translateX, t),
    translateY: lerp(a.translateY, b.translateY, t),
    rotate: lerp(a.rotate, b.rotate, t),
    scaleX: lerp(a.scaleX, b.scaleX, t),
    scaleY: lerp(a.scaleY, b.scaleY, t),
    skewX: lerp(a.skewX, b.skewX, t),
    skewY: lerp(a.skewY, b.skewY, t),
    opacity: Math.max(0, Math.min(1, lerp(a.opacity, b.opacity, t))),
    blur: Math.max(0, lerp(a.blur, b.blur, t)),
    brightness: Math.max(0, lerp(a.brightness, b.brightness, t)),
    contrast: Math.max(0, lerp(a.contrast, b.contrast, t)),
    saturate: Math.max(0, lerp(a.saturate, b.saturate, t)),
    hueRotate: lerp(a.hueRotate, b.hueRotate, t),
    grayscale: Math.max(0, Math.min(100, lerp(a.grayscale, b.grayscale, t))),
  };
}

/**
 * Given a normalized global timeline progress (0..1) and iteration index,
 * compute the layer's effective progress (0..100%) applying delay & direction.
 */
export function resolveLayerPercent(layer: AnimationLayer, elapsedMs: number): number {
  const duration = Math.max(50, layer.durationMs);
  const delayed = elapsedMs - Math.max(0, layer.delayMs);
  if (delayed < 0) return layer.direction === 'reverse' || layer.direction === 'alternate-reverse' ? 100 : 0;

  const iteration = Math.floor(delayed / duration);
  let u = (delayed % duration) / duration;

  if (layer.direction === 'reverse') {
    u = 1 - u;
  } else if (layer.direction === 'alternate') {
    if (iteration % 2 === 1) u = 1 - u;
  } else if (layer.direction === 'alternate-reverse') {
    if (iteration % 2 === 0) u = 1 - u;
  }

  return Math.max(0, Math.min(100, u * 100));
}

export function evaluateLayerProps(
  stops: KeyframeStop[],
  percent: number,
  defaultTimingFunction: string
): KeyframeProps {
  if (stops.length === 0) return { ...DEFAULT_KEYFRAME_PROPS };
  const sorted = [...stops].sort((a, b) => a.offset - b.offset);

  if (sorted.length === 1 || percent <= sorted[0].offset) {
    return { ...sorted[0].props };
  }
  const last = sorted[sorted.length - 1];
  if (percent >= last.offset) {
    return { ...last.props };
  }

  let from = sorted[0];
  let to = sorted[1];
  for (let i = 0; i < sorted.length - 1; i++) {
    if (percent >= sorted[i].offset && percent <= sorted[i + 1].offset) {
      from = sorted[i];
      to = sorted[i + 1];
      break;
    }
  }

  const span = to.offset - from.offset;
  if (span <= 0.0001) return { ...to.props };

  const localT = (percent - from.offset) / span;
  const easingFn = parseEasing(from.easing || defaultTimingFunction);
  const easedT = easingFn(localT);
  return interpolateProps(from.props, to.props, easedT);
}

export function getCycleDurationMs(layers: AnimationLayer[]): number {
  const visible = layers.filter((l) => l.visible);
  const target = visible.length > 0 ? visible : layers;
  if (target.length === 0) return 1000;
  let maxMs = 500;
  for (const l of target) {
    const mult = l.direction === 'alternate' || l.direction === 'alternate-reverse' ? 2 : 1;
    const total = Math.max(100, l.durationMs) * mult + Math.max(0, l.delayMs);
    if (total > maxMs) maxMs = total;
  }
  return maxMs;
}

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: CanvasConfig['background'],
  forceMatteColor?: string
): void {
  if (forceMatteColor) {
    ctx.fillStyle = forceMatteColor;
    ctx.fillRect(0, 0, width, height);
    return;
  }
  if (config.mode === 'transparent') {
    ctx.clearRect(0, 0, width, height);
    return;
  }
  if (config.mode === 'solid') {
    ctx.fillStyle = config.solidColor;
    ctx.fillRect(0, 0, width, height);
    return;
  }
  // Gradient
  const angleRad = ((config.gradientAngle - 90) * Math.PI) / 180;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const halfLen = Math.hypot(width, height) * 0.5;
  const x0 = cx - Math.cos(angleRad) * halfLen;
  const y0 = cy - Math.sin(angleRad) * halfLen;
  const x1 = cx + Math.cos(angleRad) * halfLen;
  const y1 = cy + Math.sin(angleRad) * halfLen;
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, config.gradientFrom);
  grad.addColorStop(1, config.gradientTo);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

export function drawLayerOnCanvas(
  ctx: CanvasRenderingContext2D,
  layer: AnimationLayer,
  image: HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number,
  elapsedMs: number,
  extraAlpha = 1
): void {
  const percent = resolveLayerPercent(layer, elapsedMs);
  const props = evaluateLayerProps(layer.stops, percent, layer.timingFunction);

  // Base fit dimensions preserving PNG aspect ratio
  const fitRatio = Math.min(canvasWidth / layer.naturalWidth, canvasHeight / layer.naturalHeight);
  const drawW = layer.naturalWidth * fitRatio * layer.baseScale;
  const drawH = layer.naturalHeight * fitRatio * layer.baseScale;

  // Center position + static layer offset
  const baseLeft = (canvasWidth - drawW) * 0.5 + layer.offsetX;
  const baseTop = (canvasHeight - drawH) * 0.5 + layer.offsetY;

  // Transform origin in canvas pixels
  const originPxX = (layer.transformOrigin.x / 100) * drawW;
  const originPxY = (layer.transformOrigin.y / 100) * drawH;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, props.opacity * extraAlpha));

  const filterStr = buildFilterString(props);
  if (filterStr !== 'none' && 'filter' in ctx) {
    ctx.filter = filterStr;
  }

  // Apply CSS-order transforms around transform-origin:
  // move to origin -> translate -> rotate -> skew -> scale -> move back
  ctx.translate(baseLeft + originPxX + props.translateX, baseTop + originPxY + props.translateY);
  if (props.rotate !== 0) {
    ctx.rotate((props.rotate * Math.PI) / 180);
  }
  if (props.skewX !== 0 || props.skewY !== 0) {
    ctx.transform(
      1,
      Math.tan((props.skewY * Math.PI) / 180),
      Math.tan((props.skewX * Math.PI) / 180),
      1,
      0,
      0
    );
  }
  ctx.scale(props.scaleX, props.scaleY);
  ctx.drawImage(image, -originPxX, -originPxY, drawW, drawH);

  ctx.restore();
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  layers: AnimationLayer[],
  imageCache: Map<string, HTMLImageElement>,
  canvasConfig: CanvasConfig,
  elapsedMs: number,
  options?: {
    onionSkin?: boolean;
    showGuide?: boolean;
    forceMatteColor?: string;
    cycleDurationMs?: number;
  }
): void {
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  drawBackground(ctx, width, height, canvasConfig.background, options?.forceMatteColor);

  // Onion skin ghosts (previous and next moments)
  if (options?.onionSkin) {
    const cycle = options.cycleDurationMs || getCycleDurationMs(layers);
    const step = cycle / 12;
    const ghosts: [number, number][] = [
      [-step * 2, 0.12],
      [-step, 0.22],
      [step, 0.16],
    ];
    for (const [dt, alpha] of ghosts) {
      const t = (elapsedMs + dt + cycle * 4) % cycle;
      for (const layer of layers) {
        if (!layer.visible) continue;
        const img = imageCache.get(layer.imageSrc);
        if (!img || !img.complete) continue;
        drawLayerOnCanvas(ctx, layer, img, width, height, t, alpha);
      }
    }
  }

  for (const layer of layers) {
    if (!layer.visible) continue;
    const img = imageCache.get(layer.imageSrc);
    if (!img || !img.complete) continue;
    drawLayerOnCanvas(ctx, layer, img, width, height, elapsedMs, 1);
  }

  if (options?.showGuide) {
    ctx.save();
    ctx.strokeStyle = 'rgba(242, 92, 59, 0.38)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();

    // Subtle safe-area inset rectangle (10%)
    const padX = width * 0.1;
    const padY = height * 0.1;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.strokeRect(padX, padY, width - padX * 2, height - padY * 2);
    ctx.restore();
  }

  ctx.restore();
}

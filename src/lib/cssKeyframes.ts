import {
  AnimationLayer,
  DEFAULT_KEYFRAME_PROPS,
  KeyframeProps,
  KeyframeStop,
  createId,
} from '../types/animation';

export interface ParseResult {
  ok: boolean;
  animationName?: string;
  stops?: KeyframeStop[];
  error?: string;
  warnings: string[];
}

function round(n: number, digits = 2): number {
  const factor = Math.pow(10, digits);
  return Math.round(n * factor) / factor;
}

function parseLength(value: string, unitFallback = 'px'): number {
  const v = value.trim().toLowerCase();
  const num = parseFloat(v);
  if (!Number.isFinite(num)) return 0;
  if (v.endsWith('rem') || v.endsWith('em')) return num * 16;
  if (v.endsWith('%')) return num;
  if (unitFallback === 'px' && v.endsWith('px')) return num;
  return num;
}

function parseAngle(value: string): number {
  const v = value.trim().toLowerCase();
  const num = parseFloat(v);
  if (!Number.isFinite(num)) return 0;
  if (v.endsWith('turn')) return num * 360;
  if (v.endsWith('rad')) return (num * 180) / Math.PI;
  if (v.endsWith('grad')) return num * 0.9;
  return num;
}

function parsePercentOrNumber(value: string, asPercent = false): number {
  const v = value.trim().toLowerCase();
  const num = parseFloat(v);
  if (!Number.isFinite(num)) return asPercent ? 100 : 1;
  if (v.endsWith('%')) return asPercent ? num : num / 100;
  return asPercent ? num * 100 : num;
}

function splitTopLevelArgs(input: string): string[] {
  const args: string[] = [];
  let depth = 0;
  let current = '';
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      args.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) args.push(current.trim());
  return args;
}

function applyTransformValue(value: string, props: KeyframeProps, warnings: string[]): void {
  const regex = /([a-zA-Z0-9-]+)\(([^)]*)\)/g;
  let match: RegExpExecArray | null;
  let foundAny = false;
  while ((match = regex.exec(value)) !== null) {
    foundAny = true;
    const fn = match[1].toLowerCase();
    const args = splitTopLevelArgs(match[2]);
    switch (fn) {
      case 'translate':
      case 'translate3d':
        props.translateX = parseLength(args[0] || '0');
        props.translateY = parseLength(args[1] || '0');
        break;
      case 'translatex':
        props.translateX = parseLength(args[0] || '0');
        break;
      case 'translatey':
        props.translateY = parseLength(args[0] || '0');
        break;
      case 'rotate':
      case 'rotatez':
        props.rotate = parseAngle(args[0] || '0');
        break;
      case 'scale':
        props.scaleX = parseFloat(args[0] || '1') || 1;
        props.scaleY = args[1] !== undefined ? parseFloat(args[1]) || 1 : props.scaleX;
        break;
      case 'scalex':
        props.scaleX = parseFloat(args[0] || '1') || 1;
        break;
      case 'scaley':
        props.scaleY = parseFloat(args[0] || '1') || 1;
        break;
      case 'scale3d':
        props.scaleX = parseFloat(args[0] || '1') || 1;
        props.scaleY = parseFloat(args[1] || '1') || 1;
        break;
      case 'skew':
        props.skewX = parseAngle(args[0] || '0');
        props.skewY = parseAngle(args[1] || '0');
        break;
      case 'skewx':
        props.skewX = parseAngle(args[0] || '0');
        break;
      case 'skewy':
        props.skewY = parseAngle(args[0] || '0');
        break;
      default:
        warnings.push(`Ignored unsupported transform function "${fn}()"`);
        break;
    }
  }
  if (!foundAny && value.trim() !== 'none') {
    warnings.push(`Could not parse transform value "${value}"`);
  }
}

function applyFilterValue(value: string, props: KeyframeProps, warnings: string[]): void {
  if (value.trim().toLowerCase() === 'none') {
    props.blur = 0;
    props.brightness = 100;
    props.contrast = 100;
    props.saturate = 100;
    props.hueRotate = 0;
    props.grayscale = 0;
    return;
  }
  const regex = /([a-zA-Z0-9-]+)\(([^)]*)\)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(value)) !== null) {
    const fn = match[1].toLowerCase();
    const rawArg = match[2].trim();
    switch (fn) {
      case 'blur':
        props.blur = Math.max(0, parseLength(rawArg));
        break;
      case 'brightness':
        props.brightness = Math.max(0, parsePercentOrNumber(rawArg, true));
        break;
      case 'contrast':
        props.contrast = Math.max(0, parsePercentOrNumber(rawArg, true));
        break;
      case 'saturate':
        props.saturate = Math.max(0, parsePercentOrNumber(rawArg, true));
        break;
      case 'hue-rotate':
        props.hueRotate = parseAngle(rawArg);
        break;
      case 'grayscale':
        props.grayscale = Math.max(0, Math.min(100, parsePercentOrNumber(rawArg, true)));
        break;
      default:
        warnings.push(`Ignored unsupported filter "${fn}()"`);
        break;
    }
  }
}

function parseSelectors(selectorText: string): number[] {
  const offsets: number[] = [];
  const parts = selectorText.split(',');
  for (const part of parts) {
    const token = part.trim().toLowerCase();
    if (token === 'from') offsets.push(0);
    else if (token === 'to') offsets.push(100);
    else if (token.endsWith('%')) {
      const n = parseFloat(token);
      if (Number.isFinite(n) && n >= 0 && n <= 100) offsets.push(round(n, 2));
    }
  }
  return offsets;
}

export function parseKeyframesCSS(cssText: string): ParseResult {
  const warnings: string[] = [];
  // Strip CSS comments
  const cleaned = cssText.replace(/\/\*[\s\S]*?\*\//g, '').trim();
  if (!cleaned) {
    return { ok: false, error: 'Editor is empty. Add a @keyframes rule.', warnings };
  }

  const headerMatch = cleaned.match(/@keyframes\s+([a-zA-Z0-9_-]+)\s*\{/);
  if (!headerMatch || headerMatch.index === undefined) {
    return {
      ok: false,
      error: 'Missing valid header. Expected format: @keyframes name { ... }',
      warnings,
    };
  }

  const animationName = headerMatch[1];
  const openBraceIndex = headerMatch.index + headerMatch[0].length - 1;

  // Match closing brace for @keyframes block
  let depth = 0;
  let closeBraceIndex = -1;
  for (let i = openBraceIndex; i < cleaned.length; i++) {
    if (cleaned[i] === '{') depth++;
    else if (cleaned[i] === '}') {
      depth--;
      if (depth === 0) {
        closeBraceIndex = i;
        break;
      }
    }
  }

  if (closeBraceIndex === -1) {
    return { ok: false, error: 'Unclosed "{" brace in @keyframes block.', warnings };
  }

  const innerBody = cleaned.slice(openBraceIndex + 1, closeBraceIndex);
  const blockRegex = /([^{}]+)\{([^{}]*)\}/g;
  let match: RegExpExecArray | null;
  const stopMap = new Map<number, KeyframeStop>();

  while ((match = blockRegex.exec(innerBody)) !== null) {
    const selectorRaw = match[1].trim();
    const declarationsRaw = match[2].trim();
    const offsets = parseSelectors(selectorRaw);
    if (offsets.length === 0) {
      warnings.push(`Ignored invalid selector "${selectorRaw}"`);
      continue;
    }

    const baseProps: KeyframeProps = { ...DEFAULT_KEYFRAME_PROPS };
    let stopEasing: string | undefined;

    const declarations = declarationsRaw.split(';');
    for (const decl of declarations) {
      const colonIdx = decl.indexOf(':');
      if (colonIdx === -1) continue;
      const prop = decl.slice(0, colonIdx).trim().toLowerCase();
      const val = decl.slice(colonIdx + 1).trim();
      if (!val) continue;

      switch (prop) {
        case 'transform':
          applyTransformValue(val, baseProps, warnings);
          break;
        case 'opacity': {
          const op = parseFloat(val);
          if (Number.isFinite(op)) baseProps.opacity = Math.max(0, Math.min(1, op));
          break;
        }
        case 'filter':
          applyFilterValue(val, baseProps, warnings);
          break;
        case 'animation-timing-function':
          stopEasing = val;
          break;
        case 'translate': {
          const parts = val.split(/\s+/);
          baseProps.translateX = parseLength(parts[0] || '0');
          baseProps.translateY = parseLength(parts[1] || '0');
          break;
        }
        case 'rotate':
          baseProps.rotate = parseAngle(val);
          break;
        case 'scale': {
          const parts = val.split(/\s+/);
          baseProps.scaleX = parseFloat(parts[0] || '1') || 1;
          baseProps.scaleY = parts[1] !== undefined ? parseFloat(parts[1]) || 1 : baseProps.scaleX;
          break;
        }
        default:
          warnings.push(`Ignored unsupported property "${prop}"`);
          break;
      }
    }

    for (const offset of offsets) {
      const existing = stopMap.get(offset);
      if (existing) {
        stopMap.set(offset, {
          ...existing,
          props: { ...baseProps },
          easing: stopEasing ?? existing.easing,
        });
      } else {
        stopMap.set(offset, {
          id: createId('stop'),
          offset,
          props: { ...baseProps },
          easing: stopEasing,
        });
      }
    }
  }

  const stops = Array.from(stopMap.values()).sort((a, b) => a.offset - b.offset);
  if (stops.length === 0) {
    return {
      ok: false,
      error: 'No valid keyframe stops found (use 0%, 50%, 100%, from, or to).',
      warnings,
    };
  }

  return { ok: true, animationName, stops, warnings };
}

export function buildTransformString(props: KeyframeProps): string {
  const parts: string[] = [];
  if (props.translateX !== 0 || props.translateY !== 0) {
    if (props.translateX !== 0 && props.translateY !== 0) {
      parts.push(`translate(${round(props.translateX, 1)}px, ${round(props.translateY, 1)}px)`);
    } else if (props.translateX !== 0) {
      parts.push(`translateX(${round(props.translateX, 1)}px)`);
    } else {
      parts.push(`translateY(${round(props.translateY, 1)}px)`);
    }
  }
  if (props.rotate !== 0) {
    parts.push(`rotate(${round(props.rotate, 1)}deg)`);
  }
  if (props.scaleX !== 1 || props.scaleY !== 1) {
    if (Math.abs(props.scaleX - props.scaleY) < 0.001) {
      parts.push(`scale(${round(props.scaleX, 2)})`);
    } else {
      parts.push(`scale(${round(props.scaleX, 2)}, ${round(props.scaleY, 2)})`);
    }
  }
  if (props.skewX !== 0 || props.skewY !== 0) {
    if (props.skewX !== 0 && props.skewY !== 0) {
      parts.push(`skew(${round(props.skewX, 1)}deg, ${round(props.skewY, 1)}deg)`);
    } else if (props.skewX !== 0) {
      parts.push(`skewX(${round(props.skewX, 1)}deg)`);
    } else {
      parts.push(`skewY(${round(props.skewY, 1)}deg)`);
    }
  }
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function buildFilterString(props: KeyframeProps): string {
  const parts: string[] = [];
  if (props.blur > 0.01) parts.push(`blur(${round(props.blur, 1)}px)`);
  if (Math.abs(props.brightness - 100) > 0.5) parts.push(`brightness(${round(props.brightness, 0)}%)`);
  if (Math.abs(props.contrast - 100) > 0.5) parts.push(`contrast(${round(props.contrast, 0)}%)`);
  if (Math.abs(props.saturate - 100) > 0.5) parts.push(`saturate(${round(props.saturate, 0)}%)`);
  if (Math.abs(props.hueRotate) > 0.5) parts.push(`hue-rotate(${round(props.hueRotate, 0)}deg)`);
  if (props.grayscale > 0.5) parts.push(`grayscale(${round(props.grayscale, 0)}%)`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function serializeKeyframesCSS(
  animationName: string,
  stops: KeyframeStop[],
  options?: { includeUsageClass?: boolean; layer?: AnimationLayer }
): string {
  const sorted = [...stops].sort((a, b) => a.offset - b.offset);
  const lines: string[] = [`@keyframes ${animationName || 'animate-png'} {`];

  for (const stop of sorted) {
    const decls: string[] = [];
    const transform = buildTransformString(stop.props);
    decls.push(`    transform: ${transform};`);

    if (stop.props.opacity < 0.999) {
      decls.push(`    opacity: ${round(stop.props.opacity, 2)};`);
    } else {
      // keep explicit opacity when any other stop alters it
      const anyOpacityChange = sorted.some((s) => s.props.opacity < 0.999);
      if (anyOpacityChange) decls.push(`    opacity: 1;`);
    }

    const filter = buildFilterString(stop.props);
    if (filter !== 'none') {
      decls.push(`    filter: ${filter};`);
    } else if (sorted.some((s) => buildFilterString(s.props) !== 'none')) {
      decls.push(`    filter: none;`);
    }

    if (stop.easing) {
      decls.push(`    animation-timing-function: ${stop.easing};`);
    }

    lines.push(`  ${round(stop.offset, 1)}% {`);
    lines.push(...decls);
    lines.push(`  }`);
  }

  lines.push(`}`);

  if (options?.includeUsageClass && options.layer) {
    const l = options.layer;
    const duration = l.durationMs >= 1000 ? `${round(l.durationMs / 1000, 2)}s` : `${Math.round(l.durationMs)}ms`;
    const delay = l.delayMs > 0 ? ` ${Math.round(l.delayMs)}ms` : '';
    const originX = `${round(l.transformOrigin.x, 0)}%`;
    const originY = `${round(l.transformOrigin.y, 0)}%`;
    lines.push('');
    lines.push(`.animated-png {`);
    lines.push(`  transform-origin: ${originX} ${originY};`);
    lines.push(
      `  animation: ${animationName} ${duration} ${l.timingFunction}${delay} infinite ${l.direction};`
    );
    lines.push(`}`);
  }

  return lines.join('\n');
}

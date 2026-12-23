import {
  AnimationPreset,
  DEFAULT_KEYFRAME_PROPS,
  KeyframeProps,
  KeyframeStop,
  createId,
} from '../types/animation';

function p(partial: Partial<KeyframeProps>): KeyframeProps {
  return { ...DEFAULT_KEYFRAME_PROPS, ...partial };
}

export const BUILTIN_PRESETS: AnimationPreset[] = [
  {
    id: 'float',
    name: 'Float',
    category: 'Motion',
    animationName: 'float-bob',
    durationMs: 2200,
    timingFunction: 'ease-in-out',
    direction: 'normal',
    transformOrigin: { x: 50, y: 50 },
    stops: [
      { offset: 0, props: p({ translateY: 0, rotate: 0 }) },
      { offset: 25, props: p({ translateY: -18, rotate: -2.5 }) },
      { offset: 50, props: p({ translateY: -28, rotate: 0 }) },
      { offset: 75, props: p({ translateY: -14, rotate: 2.5 }) },
      { offset: 100, props: p({ translateY: 0, rotate: 0 }) },
    ],
  },
  {
    id: 'bounce',
    name: 'Bounce',
    category: 'Motion',
    animationName: 'squash-bounce',
    durationMs: 1100,
    timingFunction: 'ease-in-out',
    direction: 'normal',
    transformOrigin: { x: 50, y: 100 },
    stops: [
      { offset: 0, props: p({ translateY: 0, scaleX: 1.08, scaleY: 0.9 }), easing: 'cubic-bezier(0.2, 0.85, 0.35, 1)' },
      { offset: 42, props: p({ translateY: -54, scaleX: 0.93, scaleY: 1.08 }), easing: 'cubic-bezier(0.6, 0, 0.85, 0.4)' },
      { offset: 78, props: p({ translateY: 0, scaleX: 1.12, scaleY: 0.86 }), easing: 'ease-out' },
      { offset: 90, props: p({ translateY: -10, scaleX: 0.98, scaleY: 1.03 }), easing: 'ease-in' },
      { offset: 100, props: p({ translateY: 0, scaleX: 1.08, scaleY: 0.9 }) },
    ],
  },
  {
    id: 'spin',
    name: 'Spin 360',
    category: 'Motion',
    animationName: 'spin-loop',
    durationMs: 2400,
    timingFunction: 'linear',
    direction: 'normal',
    transformOrigin: { x: 50, y: 50 },
    stops: [
      { offset: 0, props: p({ rotate: 0 }) },
      { offset: 100, props: p({ rotate: 360 }) },
    ],
  },
  {
    id: 'pulse',
    name: 'Pulse',
    category: 'Emphasis',
    animationName: 'heartbeat-pulse',
    durationMs: 1200,
    timingFunction: 'ease-in-out',
    direction: 'normal',
    transformOrigin: { x: 50, y: 50 },
    stops: [
      { offset: 0, props: p({ scaleX: 1, scaleY: 1 }) },
      { offset: 18, props: p({ scaleX: 1.14, scaleY: 1.14 }) },
      { offset: 34, props: p({ scaleX: 0.98, scaleY: 0.98 }) },
      { offset: 50, props: p({ scaleX: 1.1, scaleY: 1.1 }) },
      { offset: 100, props: p({ scaleX: 1, scaleY: 1 }) },
    ],
  },
  {
    id: 'swing',
    name: 'Swing',
    category: 'Motion',
    animationName: 'pendulum-swing',
    durationMs: 1600,
    timingFunction: 'ease-in-out',
    direction: 'normal',
    transformOrigin: { x: 50, y: 0 },
    stops: [
      { offset: 0, props: p({ rotate: 0 }) },
      { offset: 25, props: p({ rotate: 16 }) },
      { offset: 50, props: p({ rotate: -14 }) },
      { offset: 75, props: p({ rotate: 10 }) },
      { offset: 100, props: p({ rotate: 0 }) },
    ],
  },
  {
    id: 'wiggle',
    name: 'Wiggle',
    category: 'Emphasis',
    animationName: 'snappy-wiggle',
    durationMs: 900,
    timingFunction: 'ease-in-out',
    direction: 'normal',
    transformOrigin: { x: 50, y: 50 },
    stops: [
      { offset: 0, props: p({ rotate: 0, scaleX: 1, scaleY: 1 }) },
      { offset: 15, props: p({ rotate: -10, scaleX: 1.04, scaleY: 1.04 }) },
      { offset: 30, props: p({ rotate: 9, scaleX: 1.04, scaleY: 1.04 }) },
      { offset: 45, props: p({ rotate: -7, scaleX: 1.02, scaleY: 1.02 }) },
      { offset: 60, props: p({ rotate: 5, scaleX: 1.01, scaleY: 1.01 }) },
      { offset: 75, props: p({ rotate: 0, scaleX: 1, scaleY: 1 }) },
      { offset: 100, props: p({ rotate: 0, scaleX: 1, scaleY: 1 }) },
    ],
  },
  {
    id: 'jelly',
    name: 'Jelly',
    category: 'Emphasis',
    animationName: 'jelly-squash',
    durationMs: 1100,
    timingFunction: 'ease-in-out',
    direction: 'normal',
    transformOrigin: { x: 50, y: 50 },
    stops: [
      { offset: 0, props: p({ scaleX: 1, scaleY: 1 }) },
      { offset: 25, props: p({ scaleX: 1.22, scaleY: 0.78, skewX: -4 }) },
      { offset: 45, props: p({ scaleX: 0.84, scaleY: 1.18, skewX: 3 }) },
      { offset: 65, props: p({ scaleX: 1.08, scaleY: 0.92, skewX: -2 }) },
      { offset: 82, props: p({ scaleX: 0.97, scaleY: 1.03 }) },
      { offset: 100, props: p({ scaleX: 1, scaleY: 1 }) },
    ],
  },
  {
    id: 'flip',
    name: 'Coin Flip',
    category: 'Motion',
    animationName: 'coin-flip',
    durationMs: 1600,
    timingFunction: 'ease-in-out',
    direction: 'normal',
    transformOrigin: { x: 50, y: 50 },
    stops: [
      { offset: 0, props: p({ scaleX: 1, brightness: 100 }) },
      { offset: 25, props: p({ scaleX: 0.06, brightness: 125 }) },
      { offset: 50, props: p({ scaleX: -1, brightness: 100 }) },
      { offset: 75, props: p({ scaleX: -0.06, brightness: 125 }) },
      { offset: 100, props: p({ scaleX: 1, brightness: 100 }) },
    ],
  },
  {
    id: 'fade-glide',
    name: 'Fade Glide',
    category: 'Motion',
    animationName: 'fade-glide',
    durationMs: 1800,
    timingFunction: 'cubic-bezier(0.2, 0.9, 0.2, 1)',
    direction: 'normal',
    transformOrigin: { x: 50, y: 50 },
    stops: [
      { offset: 0, props: p({ translateX: -60, opacity: 0 }) },
      { offset: 25, props: p({ translateX: 0, opacity: 1 }) },
      { offset: 75, props: p({ translateX: 0, opacity: 1 }) },
      { offset: 100, props: p({ translateX: 60, opacity: 0 }) },
    ],
  },
  {
    id: 'hue-shimmer',
    name: 'Hue Cycle',
    category: 'Filter',
    animationName: 'hue-cycle',
    durationMs: 2800,
    timingFunction: 'linear',
    direction: 'normal',
    transformOrigin: { x: 50, y: 50 },
    stops: [
      { offset: 0, props: p({ hueRotate: 0, saturate: 115, scaleX: 1, scaleY: 1 }) },
      { offset: 50, props: p({ hueRotate: 180, saturate: 140, scaleX: 1.05, scaleY: 1.05 }) },
      { offset: 100, props: p({ hueRotate: 360, saturate: 115, scaleX: 1, scaleY: 1 }) },
    ],
  },
  {
    id: 'pop-blur',
    name: 'Focus Pop',
    category: 'Filter',
    animationName: 'focus-pop',
    durationMs: 1600,
    timingFunction: 'ease-in-out',
    direction: 'normal',
    transformOrigin: { x: 50, y: 50 },
    stops: [
      { offset: 0, props: p({ scaleX: 0.72, scaleY: 0.72, blur: 10, opacity: 0.15 }) },
      { offset: 30, props: p({ scaleX: 1.06, scaleY: 1.06, blur: 0, opacity: 1 }) },
      { offset: 72, props: p({ scaleX: 1, scaleY: 1, blur: 0, opacity: 1 }) },
      { offset: 100, props: p({ scaleX: 1.25, scaleY: 1.25, blur: 8, opacity: 0 }) },
    ],
  },
  {
    id: 'steps-retro',
    name: 'Stepped Sticker',
    category: 'Emphasis',
    animationName: 'sticker-steps',
    durationMs: 1000,
    timingFunction: 'steps(4, end)',
    direction: 'normal',
    transformOrigin: { x: 50, y: 50 },
    stops: [
      { offset: 0, props: p({ rotate: -8, translateY: 0, scaleX: 1, scaleY: 1 }) },
      { offset: 25, props: p({ rotate: 7, translateY: -8, scaleX: 1.06, scaleY: 1.06 }) },
      { offset: 50, props: p({ rotate: -5, translateY: 2, scaleX: 0.98, scaleY: 0.98 }) },
      { offset: 75, props: p({ rotate: 9, translateY: -6, scaleX: 1.05, scaleY: 1.05 }) },
      { offset: 100, props: p({ rotate: -8, translateY: 0, scaleX: 1, scaleY: 1 }) },
    ],
  },
];

export function instantiatePresetStops(preset: AnimationPreset): KeyframeStop[] {
  return preset.stops.map((s) => ({
    id: createId('stop'),
    offset: s.offset,
    props: { ...s.props },
    easing: s.easing,
  }));
}

const CUSTOM_PRESETS_KEY = 'keygif_custom_presets_v1';

export function loadCustomPresets(): AnimationPreset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveCustomPresets(presets: AnimationPreset[]): void {
  try {
    localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // ignore storage quota errors
  }
}

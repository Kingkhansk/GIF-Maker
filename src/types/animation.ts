export type AnimationDirection = 'normal' | 'reverse' | 'alternate' | 'alternate-reverse';

export interface KeyframeProps {
  translateX: number; // px
  translateY: number; // px
  rotate: number; // deg
  scaleX: number; // multiplier
  scaleY: number; // multiplier
  skewX: number; // deg
  skewY: number; // deg
  opacity: number; // 0..1
  blur: number; // px
  brightness: number; // % (100 default)
  contrast: number; // % (100 default)
  saturate: number; // % (100 default)
  hueRotate: number; // deg (0 default)
  grayscale: number; // % (0 default)
}

export interface KeyframeStop {
  id: string;
  offset: number; // 0..100
  props: KeyframeProps;
  easing?: string; // optional per-keyframe animation-timing-function
}

export interface TransformOrigin {
  x: number; // 0..100 (%)
  y: number; // 0..100 (%)
}

export interface AnimationLayer {
  id: string;
  name: string;
  imageSrc: string;
  naturalWidth: number;
  naturalHeight: number;
  visible: boolean;
  baseScale: number; // fit scale multiplier relative to canvas (default 0.65)
  offsetX: number; // static base offset px
  offsetY: number; // static base offset px
  transformOrigin: TransformOrigin;
  animationName: string;
  durationMs: number;
  delayMs: number;
  timingFunction: string;
  direction: AnimationDirection;
  stops: KeyframeStop[];
  lockScale: boolean;
}

export type BackgroundMode = 'transparent' | 'solid' | 'gradient';

export interface BackgroundConfig {
  mode: BackgroundMode;
  solidColor: string;
  gradientFrom: string;
  gradientTo: string;
  gradientAngle: number;
}

export interface CanvasConfig {
  width: number;
  height: number;
  background: BackgroundConfig;
  showGuide: boolean;
  checkerTheme: 'dark' | 'light';
}

export interface ExportConfig {
  fps: number;
  scale: number; // 0.5 | 1 | 2
  maxColors: number; // 32 | 64 | 128 | 256
  repeat: number; // 0 = forever, 1+ = exact loops
  transparent: boolean;
  alphaThreshold: number; // 1..254
  matteColor: string;
  pingPong: boolean;
  qualityMode: 'per-frame' | 'global';
}

export interface AnimationPreset {
  id: string;
  name: string;
  category: 'Motion' | 'Emphasis' | 'Filter' | 'Custom';
  animationName: string;
  durationMs: number;
  timingFunction: string;
  direction: AnimationDirection;
  transformOrigin: TransformOrigin;
  stops: Omit<KeyframeStop, 'id'>[];
  custom?: boolean;
}

export const DEFAULT_KEYFRAME_PROPS: KeyframeProps = {
  translateX: 0,
  translateY: 0,
  rotate: 0,
  scaleX: 1,
  scaleY: 1,
  skewX: 0,
  skewY: 0,
  opacity: 1,
  blur: 0,
  brightness: 100,
  contrast: 100,
  saturate: 100,
  hueRotate: 0,
  grayscale: 0,
};

export function createId(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}-${Date.now().toString(36)}`;
}

export type EasingFunction = (t: number) => number;

const NAMED_BEZIERS: Record<string, [number, number, number, number]> = {
  ease: [0.25, 0.1, 0.25, 1.0],
  'ease-in': [0.42, 0.0, 1.0, 1.0],
  'ease-out': [0.0, 0.0, 0.58, 1.0],
  'ease-in-out': [0.42, 0.0, 0.58, 1.0],
  'ease-out-back': [0.34, 1.56, 0.64, 1.0],
  'ease-in-out-cubic': [0.65, 0.0, 0.35, 1.0],
};

export const EASING_PRESETS: { label: string; value: string }[] = [
  { label: 'Linear', value: 'linear' },
  { label: 'Ease', value: 'ease' },
  { label: 'Ease In', value: 'ease-in' },
  { label: 'Ease Out', value: 'ease-out' },
  { label: 'Ease In-Out', value: 'ease-in-out' },
  { label: 'Overshoot', value: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
  { label: 'Snappy', value: 'cubic-bezier(0.2, 0.9, 0.2, 1)' },
  { label: 'Sharp', value: 'cubic-bezier(0.7, 0, 0.3, 1)' },
  { label: 'Steps (4)', value: 'steps(4, end)' },
  { label: 'Steps (8)', value: 'steps(8, end)' },
];

function cubicBezier(x1: number, y1: number, x2: number, y2: number): EasingFunction {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const sampleDX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  const solveCurveX = (x: number): number => {
    let u = x;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(u) - x;
      if (Math.abs(err) < 1e-6) return u;
      const d = sampleDX(u);
      if (Math.abs(d) < 1e-6) break;
      u -= err / d;
    }
    // Bisection fallback for steep curves
    let lo = 0;
    let hi = 1;
    u = x;
    for (let i = 0; i < 16; i++) {
      const val = sampleX(u);
      if (Math.abs(val - x) < 1e-6) return u;
      if (val < x) lo = u;
      else hi = u;
      u = (lo + hi) * 0.5;
    }
    return u;
  };

  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return sampleY(solveCurveX(t));
  };
}

function makeSteps(count: number, position: string): EasingFunction {
  const n = Math.max(1, Math.floor(count));
  const pos = position.toLowerCase();
  return (t: number) => {
    if (t <= 0) return pos === 'start' || pos === 'jump-start' ? 1 / n : 0;
    if (t >= 1) return 1;
    if (pos === 'start' || pos === 'jump-start') {
      return Math.min(1, Math.ceil(t * n) / n);
    }
    if (pos === 'jump-both') {
      return Math.min(1, (Math.floor(t * n) + 1) / (n + 1));
    }
    if (pos === 'jump-none') {
      if (n <= 1) return 0;
      return Math.min(1, Math.floor(t * n) / (n - 1));
    }
    // default 'end' / 'jump-end'
    return Math.min(1, Math.floor(t * n) / n);
  };
}

export function parseEasing(input: string | undefined): EasingFunction {
  const raw = (input || 'ease').trim().toLowerCase();
  if (raw === 'linear') return (t) => t;
  if (raw === 'step-start') return makeSteps(1, 'start');
  if (raw === 'step-end') return makeSteps(1, 'end');

  const named = NAMED_BEZIERS[raw];
  if (named) return cubicBezier(named[0], named[1], named[2], named[3]);

  const bezierMatch = raw.match(
    /^cubic-bezier\(\s*([+-]?[\d.]+)\s*,\s*([+-]?[\d.]+)\s*,\s*([+-]?[\d.]+)\s*,\s*([+-]?[\d.]+)\s*\)$/
  );
  if (bezierMatch) {
    const x1 = Math.max(0, Math.min(1, parseFloat(bezierMatch[1])));
    const y1 = parseFloat(bezierMatch[2]);
    const x2 = Math.max(0, Math.min(1, parseFloat(bezierMatch[3])));
    const y2 = parseFloat(bezierMatch[4]);
    if ([x1, y1, x2, y2].every((v) => Number.isFinite(v))) {
      return cubicBezier(x1, y1, x2, y2);
    }
  }

  const stepsMatch = raw.match(/^steps\(\s*(\d+)\s*(?:,\s*(start|end|jump-start|jump-end|jump-none|jump-both))?\s*\)$/);
  if (stepsMatch) {
    return makeSteps(parseInt(stepsMatch[1], 10), stepsMatch[2] || 'end');
  }

  return cubicBezier(0.25, 0.1, 0.25, 1.0);
}

export function isValidEasing(input: string): boolean {
  const raw = input.trim().toLowerCase();
  if (['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out', 'step-start', 'step-end'].includes(raw)) {
    return true;
  }
  if (/^cubic-bezier\(\s*[+-]?[\d.]+\s*,\s*[+-]?[\d.]+\s*,\s*[+-]?[\d.]+\s*,\s*[+-]?[\d.]+\s*\)$/.test(raw)) {
    return true;
  }
  if (/^steps\(\s*\d+\s*(?:,\s*(start|end|jump-start|jump-end|jump-none|jump-both))?\s*\)$/.test(raw)) {
    return true;
  }
  return false;
}

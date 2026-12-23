import { AlertCircle, Check, Code2, Copy, Link2, RotateCcw, Unlink2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { parseKeyframesCSS, serializeKeyframesCSS } from '../lib/cssKeyframes';
import { EASING_PRESETS, isValidEasing } from '../lib/easing';
import {
  AnimationDirection,
  AnimationLayer,
  DEFAULT_KEYFRAME_PROPS,
  KeyframeProps,
  KeyframeStop,
} from '../types/animation';

type RightTab = 'visual' | 'code';

interface InspectorPanelProps {
  layer: AnimationLayer | undefined;
  selectedStop: KeyframeStop | undefined;
  onUpdateLayer: (id: string, patch: Partial<AnimationLayer>) => void;
  onUpdateStopProps: (layerId: string, stopId: string, patch: Partial<KeyframeProps>) => void;
  onUpdateStopMeta: (layerId: string, stopId: string, patch: Partial<Pick<KeyframeStop, 'offset' | 'easing'>>) => void;
  onApplyParsedCSS: (layerId: string, animationName: string, stops: KeyframeStop[]) => void;
  onCopyCSS: () => void;
  copiedCSS: boolean;
}

const ORIGIN_POINTS = [
  { x: 0, y: 0, label: 'Top Left' },
  { x: 50, y: 0, label: 'Top Center' },
  { x: 100, y: 0, label: 'Top Right' },
  { x: 0, y: 50, label: 'Middle Left' },
  { x: 50, y: 50, label: 'Center' },
  { x: 100, y: 50, label: 'Middle Right' },
  { x: 0, y: 100, label: 'Bottom Left' },
  { x: 50, y: 100, label: 'Bottom Center' },
  { x: 100, y: 100, label: 'Bottom Right' },
];

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between gap-2 text-[11.5px]">
        <span className="text-[#9ca3b4]">{label}</span>
        <div className="flex items-center gap-0.5">
          <input
            type="number"
            step={step}
            value={Number.isInteger(step) ? Math.round(value) : Number(value.toFixed(2))}
            onChange={(e) => {
              const parsed = parseFloat(e.target.value);
              if (Number.isFinite(parsed)) onChange(parsed);
            }}
            className="w-14 px-1.5 py-0.5 text-right bg-[#0c0d10] border border-[#23262f] focus:border-[#f25c3b] focus:outline-none rounded text-[11.5px] font-mono tabular-nums text-[#eef0f4]"
          />
          {unit && (
            <span className="text-[10.5px] font-mono text-[#6b7280] w-5 text-left">{unit}</span>
          )}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.max(min, Math.min(max, value))}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="studio-slider"
      />
    </div>
  );
}

export function InspectorPanel({
  layer,
  selectedStop,
  onUpdateLayer,
  onUpdateStopProps,
  onUpdateStopMeta,
  onApplyParsedCSS,
  onCopyCSS,
  copiedCSS,
}: InspectorPanelProps) {
  const [tab, setTab] = useState<RightTab>('visual');
  const [codeDraft, setCodeDraft] = useState('');
  const [codeDirty, setCodeDirty] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parseWarnings, setParseWarnings] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(true);
  const [includeUsageClass, setIncludeUsageClass] = useState(true);

  // Sync visual changes into CSS editor when user isn't mid-edit on invalid syntax
  useEffect(() => {
    if (!layer) return;
    if (!codeDirty) {
      setCodeDraft(serializeKeyframesCSS(layer.animationName, layer.stops));
      setParseError(null);
      setParseWarnings([]);
    }
  }, [layer, codeDirty]);

  // Reset dirty flag when switching layers
  useEffect(() => {
    setCodeDirty(false);
  }, [layer?.id]);

  if (!layer) {
    return (
      <aside className="w-full lg:w-[320px] shrink-0 bg-[#13151a] lg:border-l border-[#23262f] flex items-center justify-center p-6 text-[13px] text-[#7c8396] flex-1 lg:flex-initial">
        Select or upload a PNG layer to inspect keyframes.
      </aside>
    );
  }

  const handleCodeChange = (next: string) => {
    setCodeDraft(next);
    setCodeDirty(true);
    const result = parseKeyframesCSS(next);
    if (result.ok && result.stops && result.animationName) {
      setParseError(null);
      setParseWarnings(result.warnings);
      onApplyParsedCSS(layer.id, result.animationName, result.stops);
    } else {
      setParseError(result.error || 'Invalid CSS @keyframes syntax');
      setParseWarnings(result.warnings);
    }
  };

  const handleFormatCSS = () => {
    const result = parseKeyframesCSS(codeDraft);
    if (result.ok && result.stops && result.animationName) {
      const formatted = serializeKeyframesCSS(result.animationName, result.stops);
      setCodeDraft(formatted);
      setCodeDirty(false);
      setParseError(null);
      setParseWarnings(result.warnings);
    }
  };

  const isPresetEasing = EASING_PRESETS.some((p) => p.value === layer.timingFunction);
  const usageSnippet = includeUsageClass
    ? `\n\n.animated-png {\n  transform-origin: ${layer.transformOrigin.x}% ${layer.transformOrigin.y}%;\n  animation: ${layer.animationName} ${
        layer.durationMs >= 1000 ? `${(layer.durationMs / 1000).toFixed(2).replace(/\.00$/, '')}s` : `${layer.durationMs}ms`
      } ${layer.timingFunction}${layer.delayMs > 0 ? ` ${layer.delayMs}ms` : ''} infinite ${layer.direction};\n}`
    : '';

  const lineCount = codeDraft.split('\n').length;

  return (
    <aside className="w-full lg:w-[320px] shrink-0 flex flex-col bg-[#13151a] lg:border-l border-[#23262f] min-h-0 flex-1 lg:flex-initial">
      {/* Tabs */}
      <div className="p-2.5 border-b border-[#23262f]">
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#0c0d10] rounded-lg">
          <button
            type="button"
            onClick={() => setTab('visual')}
            className={`py-1.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'visual'
                ? 'bg-[#22252f] text-[#f4f5f7]'
                : 'text-[#8b92a4] hover:text-[#dce0e8]'
            }`}
          >
            Visual Inspector
          </button>
          <button
            type="button"
            onClick={() => {
              setCodeDirty(false);
              setCodeDraft(serializeKeyframesCSS(layer.animationName, layer.stops));
              setTab('code');
            }}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'code'
                ? 'bg-[#22252f] text-[#f4f5f7]'
                : 'text-[#8b92a4] hover:text-[#dce0e8]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            CSS Code
          </button>
        </div>
      </div>

      {tab === 'visual' ? (
        <div className="flex-1 overflow-y-auto studio-scroll min-h-0 divide-y divide-[#23262f]">
          {/* Timing & Transform Origin */}
          <div className="p-3.5 space-y-3">
            <h2 className="text-[12px] font-semibold text-[#c5cad6]">
              Animation Timing
            </h2>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="block text-[11px] text-[#8b92a4] mb-1">Duration (ms)</span>
                <input
                  type="number"
                  min={100}
                  max={15000}
                  step={50}
                  value={layer.durationMs}
                  onChange={(e) =>
                    onUpdateLayer(layer.id, {
                      durationMs: Math.max(100, Math.min(15000, Number(e.target.value) || 1000)),
                    })
                  }
                  className="w-full px-2 py-1.5 bg-[#0c0d10] border border-[#23262f] focus:border-[#f25c3b] focus:outline-none rounded-md text-[12px] font-mono tabular-nums text-[#eef0f4]"
                />
              </label>
              <label className="block">
                <span className="block text-[11px] text-[#8b92a4] mb-1">Delay (ms)</span>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  step={50}
                  value={layer.delayMs}
                  onChange={(e) =>
                    onUpdateLayer(layer.id, {
                      delayMs: Math.max(0, Math.min(5000, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-full px-2 py-1.5 bg-[#0c0d10] border border-[#23262f] focus:border-[#f25c3b] focus:outline-none rounded-md text-[12px] font-mono tabular-nums text-[#eef0f4]"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[11px] text-[#8b92a4]">Timing Function</span>
              <select
                value={isPresetEasing ? layer.timingFunction : 'custom'}
                onChange={(e) => {
                  if (e.target.value !== 'custom') {
                    onUpdateLayer(layer.id, { timingFunction: e.target.value });
                  }
                }}
                className="w-full px-2.5 py-1.5 bg-[#0c0d10] border border-[#23262f] focus:border-[#f25c3b] focus:outline-none rounded-md text-[12px] text-[#eef0f4]"
              >
                {EASING_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
                {!isPresetEasing && <option value="custom">Custom</option>}
              </select>
              <input
                type="text"
                value={layer.timingFunction}
                onChange={(e) => onUpdateLayer(layer.id, { timingFunction: e.target.value })}
                placeholder="cubic-bezier(0.4, 0, 0.2, 1)"
                className={`w-full px-2 py-1 bg-[#0c0d10] border focus:outline-none rounded-md text-[11px] font-mono text-[#c5cad6] ${
                  isValidEasing(layer.timingFunction)
                    ? 'border-[#23262f] focus:border-[#f25c3b]'
                    : 'border-[#ef4444]'
                }`}
              />
            </div>

            <div className="grid grid-cols-[1fr_auto] gap-3 items-start pt-1">
              <label className="block">
                <span className="block text-[11px] text-[#8b92a4] mb-1">Direction</span>
                <select
                  value={layer.direction}
                  onChange={(e) =>
                    onUpdateLayer(layer.id, { direction: e.target.value as AnimationDirection })
                  }
                  className="w-full px-2 py-1.5 bg-[#0c0d10] border border-[#23262f] focus:border-[#f25c3b] focus:outline-none rounded-md text-[12px] text-[#eef0f4]"
                >
                  <option value="normal">normal</option>
                  <option value="reverse">reverse</option>
                  <option value="alternate">alternate</option>
                  <option value="alternate-reverse">alternate-reverse</option>
                </select>
              </label>

              <div>
                <span className="block text-[11px] text-[#8b92a4] mb-1">Origin</span>
                <div className="grid grid-cols-3 gap-1 p-1 bg-[#0c0d10] border border-[#23262f] rounded-md">
                  {ORIGIN_POINTS.map((pt) => {
                    const active =
                      layer.transformOrigin.x === pt.x && layer.transformOrigin.y === pt.y;
                    return (
                      <button
                        key={pt.label}
                        type="button"
                        onClick={() =>
                          onUpdateLayer(layer.id, {
                            transformOrigin: { x: pt.x, y: pt.y },
                          })
                        }
                        title={pt.label}
                        className={`w-4 h-4 rounded-[3px] flex items-center justify-center transition-colors ${
                          active ? 'bg-[#f25c3b]' : 'hover:bg-[#23262f]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            active ? 'bg-white' : 'bg-[#5c6375]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Selected Stop Properties */}
          {selectedStop ? (
            <div className="p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-[12px] font-semibold text-[#c5cad6]">
                    Stop
                  </h2>
                  <div className="flex items-center">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={selectedStop.offset}
                      onChange={(e) => {
                        const v = Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0)));
                        onUpdateStopMeta(layer.id, selectedStop.id, { offset: v });
                      }}
                      className="w-12 px-1.5 py-0.5 bg-[#0c0d10] border border-[#23262f] focus:border-[#f25c3b] focus:outline-none rounded text-[11.5px] font-mono tabular-nums text-[#f25c3b] text-right"
                    />
                    <span className="text-[11px] font-mono text-[#7c8396] ml-0.5">%</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateStopProps(layer.id, selectedStop.id, { ...DEFAULT_KEYFRAME_PROPS })
                  }
                  className="inline-flex items-center gap-1 text-[11px] text-[#8b92a4] hover:text-[#eef0f4] transition-colors"
                  title="Reset stop properties"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>

              <div className="space-y-2.5">
                <SliderRow
                  label="Translate X"
                  value={selectedStop.props.translateX}
                  min={-200}
                  max={200}
                  step={1}
                  unit="px"
                  onChange={(v) => onUpdateStopProps(layer.id, selectedStop.id, { translateX: v })}
                />
                <SliderRow
                  label="Translate Y"
                  value={selectedStop.props.translateY}
                  min={-200}
                  max={200}
                  step={1}
                  unit="px"
                  onChange={(v) => onUpdateStopProps(layer.id, selectedStop.id, { translateY: v })}
                />
                <SliderRow
                  label="Rotate"
                  value={selectedStop.props.rotate}
                  min={-360}
                  max={360}
                  step={1}
                  unit="deg"
                  onChange={(v) => onUpdateStopProps(layer.id, selectedStop.id, { rotate: v })}
                />

                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-[11px] font-medium text-[#7c8396]">Scale</span>
                  <button
                    type="button"
                    onClick={() => onUpdateLayer(layer.id, { lockScale: !layer.lockScale })}
                    className="inline-flex items-center gap-1 text-[10.5px] text-[#9ca3b4] hover:text-[#eef0f4]"
                    title="Lock uniform X/Y scale"
                  >
                    {layer.lockScale ? (
                      <>
                        <Link2 className="w-3 h-3 text-[#f25c3b]" />
                        Linked
                      </>
                    ) : (
                      <>
                        <Unlink2 className="w-3 h-3" />
                        Free
                      </>
                    )}
                  </button>
                </div>

                <SliderRow
                  label={layer.lockScale ? 'Scale' : 'Scale X'}
                  value={selectedStop.props.scaleX}
                  min={-2}
                  max={2.5}
                  step={0.01}
                  unit=""
                  onChange={(v) =>
                    onUpdateStopProps(
                      layer.id,
                      selectedStop.id,
                      layer.lockScale ? { scaleX: v, scaleY: v } : { scaleX: v }
                    )
                  }
                />
                {!layer.lockScale && (
                  <SliderRow
                    label="Scale Y"
                    value={selectedStop.props.scaleY}
                    min={-2}
                    max={2.5}
                    step={0.01}
                    unit=""
                    onChange={(v) => onUpdateStopProps(layer.id, selectedStop.id, { scaleY: v })}
                  />
                )}

                <SliderRow
                  label="Skew X"
                  value={selectedStop.props.skewX}
                  min={-45}
                  max={45}
                  step={1}
                  unit="deg"
                  onChange={(v) => onUpdateStopProps(layer.id, selectedStop.id, { skewX: v })}
                />
                <SliderRow
                  label="Opacity"
                  value={selectedStop.props.opacity}
                  min={0}
                  max={1}
                  step={0.01}
                  unit=""
                  onChange={(v) => onUpdateStopProps(layer.id, selectedStop.id, { opacity: v })}
                />
              </div>

              {/* Per-stop easing override */}
              <div className="pt-2 border-t border-[#1e2129]">
                <label className="block">
                  <span className="block text-[11px] text-[#8b92a4] mb-1">
                    Segment Easing (to next stop)
                  </span>
                  <select
                    value={selectedStop.easing || ''}
                    onChange={(e) =>
                      onUpdateStopMeta(layer.id, selectedStop.id, {
                        easing: e.target.value || undefined,
                      })
                    }
                    className="w-full px-2 py-1.5 bg-[#0c0d10] border border-[#23262f] focus:border-[#f25c3b] focus:outline-none rounded-md text-[11.5px] text-[#eef0f4]"
                  >
                    <option value="">Inherit ({layer.timingFunction})</option>
                    {EASING_PRESETS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* CSS Filter section */}
              <div className="pt-2 border-t border-[#1e2129] space-y-2.5">
                <button
                  type="button"
                  onClick={() => setShowFilters((v) => !v)}
                  className="w-full flex items-center justify-between text-[12px] font-semibold text-[#c5cad6] hover:text-white"
                >
                  <span>Filters</span>
                  <span className="text-[11px] font-normal text-[#7c8396]">
                    {showFilters ? 'Hide' : 'Show'}
                  </span>
                </button>
                {showFilters && (
                  <div className="space-y-2.5">
                    <SliderRow
                      label="Blur"
                      value={selectedStop.props.blur}
                      min={0}
                      max={20}
                      step={0.5}
                      unit="px"
                      onChange={(v) => onUpdateStopProps(layer.id, selectedStop.id, { blur: v })}
                    />
                    <SliderRow
                      label="Brightness"
                      value={selectedStop.props.brightness}
                      min={0}
                      max={250}
                      step={5}
                      unit="%"
                      onChange={(v) =>
                        onUpdateStopProps(layer.id, selectedStop.id, { brightness: v })
                      }
                    />
                    <SliderRow
                      label="Contrast"
                      value={selectedStop.props.contrast}
                      min={0}
                      max={250}
                      step={5}
                      unit="%"
                      onChange={(v) => onUpdateStopProps(layer.id, selectedStop.id, { contrast: v })}
                    />
                    <SliderRow
                      label="Saturate"
                      value={selectedStop.props.saturate}
                      min={0}
                      max={300}
                      step={5}
                      unit="%"
                      onChange={(v) => onUpdateStopProps(layer.id, selectedStop.id, { saturate: v })}
                    />
                    <SliderRow
                      label="Hue Rotate"
                      value={selectedStop.props.hueRotate}
                      min={0}
                      max={360}
                      step={5}
                      unit="deg"
                      onChange={(v) =>
                        onUpdateStopProps(layer.id, selectedStop.id, { hueRotate: v })
                      }
                    />
                    <SliderRow
                      label="Grayscale"
                      value={selectedStop.props.grayscale}
                      min={0}
                      max={100}
                      step={5}
                      unit="%"
                      onChange={(v) =>
                        onUpdateStopProps(layer.id, selectedStop.id, { grayscale: v })
                      }
                    />
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 text-[12px] text-[#7c8396]">
              Click a diamond marker on the timeline to edit its properties.
            </div>
          )}
        </div>
      ) : (
        /* CSS @keyframes Code Editor Tab */
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="px-3.5 py-2 border-b border-[#23262f] flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-medium text-[#9ca3b4]">
              Edit @keyframes directly
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleFormatCSS}
                className="px-2 py-1 text-[11px] font-medium text-[#c5cad6] bg-[#1c1f28] hover:bg-[#262a36] rounded transition-colors"
              >
                Format
              </button>
              <button
                type="button"
                onClick={onCopyCSS}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#c5cad6] bg-[#1c1f28] hover:bg-[#262a36] rounded transition-colors"
              >
                {copiedCSS ? <Check className="w-3 h-3 text-[#34d399]" /> : <Copy className="w-3 h-3" />}
                {copiedCSS ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 flex bg-[#0a0b0e] overflow-auto studio-scroll">
            <div
              aria-hidden="true"
              className="py-3 px-2.5 text-right font-mono text-[12px] leading-[1.6] text-[#454b5b] select-none border-r border-[#1b1e26] shrink-0"
            >
              {Array.from({ length: lineCount }, (_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <textarea
              value={codeDraft}
              onChange={(e) => handleCodeChange(e.target.value)}
              spellCheck={false}
              className="flex-1 min-w-0 py-3 px-3 bg-transparent text-[#e5e8f0] font-mono text-[12px] leading-[1.6] resize-none focus:outline-none whitespace-pre"
            />
          </div>

          {/* Diagnostics */}
          {parseError && (
            <div className="px-3.5 py-2 bg-[#2a1719] border-t border-[#5c2529] flex items-start gap-2 text-[11.5px] text-[#fca5a5]">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{parseError}</span>
            </div>
          )}
          {!parseError && parseWarnings.length > 0 && (
            <div className="px-3.5 py-1.5 bg-[#241f14] border-t border-[#4b3e1f] text-[11px] text-[#fcd34d]">
              {parseWarnings[0]}
            </div>
          )}

          {/* Usage snippet preview */}
          <div className="border-t border-[#23262f] bg-[#0f1116] p-3">
            <label className="flex items-center justify-between text-[11px] text-[#9ca3b4] mb-1.5 cursor-pointer">
              <span>Include .animated-png class</span>
              <input
                type="checkbox"
                checked={includeUsageClass}
                onChange={(e) => setIncludeUsageClass(e.target.checked)}
                className="accent-[#f25c3b]"
              />
            </label>
            {includeUsageClass && (
              <pre className="p-2 rounded bg-[#0a0b0e] border border-[#1f222c] font-mono text-[10.5px] leading-[1.5] text-[#9ca3b4] overflow-x-auto">
                {usageSnippet.trim()}
              </pre>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}

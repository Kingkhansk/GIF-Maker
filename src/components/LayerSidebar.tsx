import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Copy,
  Eye,
  EyeOff,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { SampleAsset } from '../lib/sampleAssets';
import {
  AnimationLayer,
  AnimationPreset,
  CanvasConfig,
} from '../types/animation';

type LeftTab = 'layers' | 'presets' | 'canvas';

interface LayerSidebarProps {
  layers: AnimationLayer[];
  selectedLayerId: string;
  onSelectLayer: (id: string) => void;
  onUploadFiles: (files: FileList) => void;
  onToggleVisibility: (id: string) => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onMoveLayer: (id: string, dir: -1 | 1) => void;
  onUpdateLayer: (id: string, patch: Partial<AnimationLayer>) => void;
  samples: SampleAsset[];
  onAddSample: (sample: SampleAsset) => void;
  presets: AnimationPreset[];
  activePresetId: string | null;
  onApplyPreset: (preset: AnimationPreset) => void;
  onSaveCustomPreset: (name: string) => void;
  onDeleteCustomPreset: (id: string) => void;
  canvasConfig: CanvasConfig;
  onUpdateCanvas: (patch: Partial<CanvasConfig>) => void;
  onMatchPngSize: () => void;
}

const CANVAS_SIZES = [
  { label: '256', w: 256, h: 256 },
  { label: '320', w: 320, h: 320 },
  { label: '512', w: 512, h: 512 },
  { label: '16:9', w: 640, h: 360 },
];

const SOLID_SWATCHES = ['#0c0d10', '#ffffff', '#f5f0e8', '#1e293b', '#f25c3b', '#00b140'];

export function LayerSidebar({
  layers,
  selectedLayerId,
  onSelectLayer,
  onUploadFiles,
  onToggleVisibility,
  onDuplicateLayer,
  onDeleteLayer,
  onMoveLayer,
  onUpdateLayer,
  samples,
  onAddSample,
  presets,
  activePresetId,
  onApplyPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  canvasConfig,
  onUpdateCanvas,
  onMatchPngSize,
}: LayerSidebarProps) {
  const [tab, setTab] = useState<LeftTab>('layers');
  const [presetCategory, setPresetCategory] = useState<string>('All');
  const [presetName, setPresetName] = useState('');
  const [savingPreset, setSavingPreset] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? layers[0];

  const categories = ['All', 'Motion', 'Emphasis', 'Filter', 'Custom'];
  const filteredPresets =
    presetCategory === 'All'
      ? presets
      : presets.filter((p) => p.category === presetCategory);

  const handleSavePresetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSaveCustomPreset(trimmed);
    setPresetName('');
    setSavingPreset(false);
    setPresetCategory('Custom');
  };

  return (
    <aside className="w-full lg:w-[272px] shrink-0 flex flex-col bg-[#13151a] lg:border-r border-[#23262f] min-h-0 flex-1 lg:flex-initial">
      {/* Segmented tabs */}
      <div className="p-2.5 border-b border-[#23262f]">
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#0c0d10] rounded-lg">
          {(['layers', 'presets', 'canvas'] as LeftTab[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`py-1.5 text-[12px] font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                tab === key
                  ? 'bg-[#22252f] text-[#f4f5f7]'
                  : 'text-[#8b92a4] hover:text-[#dce0e8]'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable panel body */}
      <div className="flex-1 overflow-y-auto studio-scroll min-h-0">
        {tab === 'layers' && (
          <div className="p-3.5 space-y-5">
            {/* Upload button */}
            <div>
              <input
                ref={inputRef}
                type="file"
                accept="image/png,image/webp,image/jpeg,image/svg+xml"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    onUploadFiles(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-dashed border-[#343846] hover:border-[#f25c3b] bg-[#0f1116] hover:bg-[#161922] text-[13px] font-medium text-[#e5e7ec] transition-colors"
              >
                <Upload className="w-4 h-4 text-[#f25c3b]" />
                Add PNG Image
              </button>
              <p className="mt-1.5 text-[11px] text-[#7c8396] text-center">
                Or drop files onto the stage
              </p>
            </div>

            {/* Layers list */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-[12px] font-semibold text-[#c5cad6]">
                  Layers
                </h2>
                <span className="text-[11px] font-mono tabular-nums text-[#7c8396]">
                  {layers.length}
                </span>
              </div>
              <div className="space-y-1.5">
                {layers.map((layer, idx) => {
                  const isSelected = layer.id === selectedLayerId;
                  return (
                    <div
                      key={layer.id}
                      onClick={() => onSelectLayer(layer.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectLayer(layer.id);
                        }
                      }}
                      className={`group flex items-center gap-2.5 p-2 rounded-lg border transition-colors ${
                        isSelected
                          ? 'bg-[#1c1f28] border-[#f25c3b]/70'
                          : 'bg-[#0f1116] border-[#23262f] hover:border-[#343846]'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-md overflow-hidden bg-checkerboard shrink-0 flex items-center justify-center p-1">
                        <img
                          src={layer.imageSrc}
                          alt={layer.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[12.5px] font-medium text-[#eef0f4] truncate">
                          {layer.name}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-[#7c8396] truncate">
                          {layer.naturalWidth}×{layer.naturalHeight} · {layer.stops.length} stops
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleVisibility(layer.id);
                        }}
                        className="p-1 text-[#7c8396] hover:text-[#eef0f4] transition-colors shrink-0"
                        title={layer.visible ? 'Hide layer' : 'Show layer'}
                      >
                        {layer.visible ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 opacity-50" />
                        )}
                      </button>
                      {isSelected && (
                        <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onMoveLayer(layer.id, -1);
                              }}
                              className="p-1 text-[#7c8396] hover:text-[#eef0f4]"
                              title="Move back"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                          )}
                          {idx < layers.length - 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onMoveLayer(layer.id, 1);
                              }}
                              className="p-1 text-[#7c8396] hover:text-[#eef0f4]"
                              title="Move forward"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {selectedLayer && (
                <div className="mt-2.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onDuplicateLayer(selectedLayer.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-[11.5px] font-medium text-[#b8bfce] bg-[#1a1d24] hover:bg-[#232732] rounded-md transition-colors"
                  >
                    <Copy className="w-3 h-3" />
                    Duplicate
                  </button>
                  <button
                    type="button"
                    disabled={layers.length <= 1}
                    onClick={() => onDeleteLayer(selectedLayer.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-[11.5px] font-medium text-[#b8bfce] hover:text-[#f87171] disabled:opacity-35 bg-[#1a1d24] hover:bg-[#261c1f] rounded-md transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remove
                  </button>
                </div>
              )}
            </div>

            {/* Base placement for selected layer */}
            {selectedLayer && (
              <div className="pt-4 border-t border-[#23262f] space-y-3">
                <h2 className="text-[12px] font-semibold text-[#c5cad6]">
                  Base Placement
                </h2>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="text-[#8b92a4]">Size</span>
                    <span className="font-mono tabular-nums text-[#dce0e8]">
                      {Math.round(selectedLayer.baseScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1.8}
                    step={0.01}
                    value={selectedLayer.baseScale}
                    onChange={(e) =>
                      onUpdateLayer(selectedLayer.id, { baseScale: parseFloat(e.target.value) })
                    }
                    className="studio-slider"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="block text-[11px] text-[#8b92a4] mb-1">Offset X (px)</span>
                    <input
                      type="number"
                      value={Math.round(selectedLayer.offsetX)}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, { offsetX: Number(e.target.value) || 0 })
                      }
                      className="w-full px-2 py-1.5 bg-[#0c0d10] border border-[#23262f] focus:border-[#f25c3b] focus:outline-none rounded-md text-[12px] font-mono tabular-nums text-[#eef0f4]"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-[11px] text-[#8b92a4] mb-1">Offset Y (px)</span>
                    <input
                      type="number"
                      value={Math.round(selectedLayer.offsetY)}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, { offsetY: Number(e.target.value) || 0 })
                      }
                      className="w-full px-2 py-1.5 bg-[#0c0d10] border border-[#23262f] focus:border-[#f25c3b] focus:outline-none rounded-md text-[12px] font-mono tabular-nums text-[#eef0f4]"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Starter PNGs */}
            <div className="pt-4 border-t border-[#23262f]">
              <h2 className="text-[12px] font-semibold text-[#c5cad6] mb-2">
                Starter PNGs
              </h2>
              <div className="grid grid-cols-3 gap-2">
                {samples.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onAddSample(s)}
                    title={`Add ${s.name}`}
                    className="group flex flex-col items-center gap-1 p-1.5 rounded-lg bg-[#0f1116] border border-[#23262f] hover:border-[#f25c3b]/70 transition-colors"
                  >
                    <div className="w-full aspect-square rounded bg-checkerboard flex items-center justify-center p-1.5">
                      <img
                        src={s.dataUrl}
                        alt={s.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <span className="text-[10.5px] text-[#8b92a4] truncate w-full text-center">
                      {s.name.replace('.png', '').replace('-', ' ')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'presets' && (
          <div className="p-3.5 space-y-4">
            {/* Category selector */}
            <div className="flex flex-wrap gap-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPresetCategory(cat)}
                  className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                    presetCategory === cat
                      ? 'bg-[#22252f] text-[#f4f5f7]'
                      : 'text-[#8b92a4] hover:text-[#dce0e8]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Save current as custom preset */}
            {savingPreset ? (
              <form onSubmit={handleSavePresetSubmit} className="space-y-2 p-2.5 rounded-lg bg-[#0f1116] border border-[#23262f]">
                <input
                  type="text"
                  autoFocus
                  placeholder="Preset name..."
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#13151a] border border-[#313542] focus:border-[#f25c3b] focus:outline-none rounded-md text-[12px] text-[#eef0f4]"
                />
                <div className="flex gap-1.5">
                  <button
                    type="submit"
                    className="flex-1 py-1.5 text-[11.5px] font-medium bg-[#f25c3b] hover:bg-[#ff6f4f] text-white rounded-md"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setSavingPreset(false)}
                    className="flex-1 py-1.5 text-[11.5px] font-medium bg-[#1a1d24] text-[#9ca3b4] hover:text-[#eef0f4] rounded-md"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setSavingPreset(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-[12px] font-medium text-[#d5d9e2] bg-[#1a1d24] hover:bg-[#232732] rounded-lg transition-colors"
              >
                <BookmarkPlus className="w-3.5 h-3.5 text-[#f25c3b]" />
                Save Current as Preset
              </button>
            )}

            {/* Presets grid */}
            {filteredPresets.length === 0 ? (
              <p className="text-[12px] text-[#7c8396] py-6 text-center">
                No custom presets saved yet.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {filteredPresets.map((preset) => {
                  const isActive = activePresetId === preset.id;
                  return (
                    <div
                      key={preset.id}
                      onClick={() => onApplyPreset(preset)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onApplyPreset(preset);
                        }
                      }}
                      className={`group relative p-2.5 rounded-lg border text-left transition-colors ${
                        isActive
                          ? 'bg-[#1c1f28] border-[#f25c3b]'
                          : 'bg-[#0f1116] border-[#23262f] hover:border-[#383d4d]'
                      }`}
                    >
                      <div className="text-[12.5px] font-semibold text-[#eef0f4] truncate pr-4">
                        {preset.name}
                      </div>
                      <div className="mt-1 text-[10.5px] font-mono tabular-nums text-[#7c8396] truncate">
                        {(preset.durationMs / 1000).toFixed(1)}s · {preset.stops.length} stops
                      </div>
                      <div className="mt-1 text-[10px] text-[#6d7487] truncate">
                        {preset.category}
                      </div>
                      {preset.custom && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteCustomPreset(preset.id);
                          }}
                          className="absolute top-2 right-2 p-0.5 text-[#7c8396] hover:text-[#f87171] opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Delete preset"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'canvas' && (
          <div className="p-3.5 space-y-5">
            {/* Dimensions */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[12px] font-semibold text-[#c5cad6]">
                  Dimensions
                </h2>
                <button
                  type="button"
                  onClick={onMatchPngSize}
                  className="text-[11px] font-medium text-[#f25c3b] hover:text-[#ff7e61] transition-colors"
                >
                  Match PNG
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {CANVAS_SIZES.map((s) => {
                  const active = canvasConfig.width === s.w && canvasConfig.height === s.h;
                  return (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => onUpdateCanvas({ width: s.w, height: s.h })}
                      className={`py-1.5 text-[11px] font-mono tabular-nums rounded-md transition-colors ${
                        active
                          ? 'bg-[#22252f] text-[#f4f5f7] border border-[#f25c3b]/70'
                          : 'bg-[#0f1116] text-[#8b92a4] border border-[#23262f] hover:text-[#eef0f4]'
                      }`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="block text-[11px] text-[#8b92a4] mb-1">Width (px)</span>
                  <input
                    type="number"
                    min={64}
                    max={1280}
                    value={canvasConfig.width}
                    onChange={(e) =>
                      onUpdateCanvas({
                        width: Math.max(64, Math.min(1280, Number(e.target.value) || 256)),
                      })
                    }
                    className="w-full px-2 py-1.5 bg-[#0c0d10] border border-[#23262f] focus:border-[#f25c3b] focus:outline-none rounded-md text-[12px] font-mono tabular-nums text-[#eef0f4]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] text-[#8b92a4] mb-1">Height (px)</span>
                  <input
                    type="number"
                    min={64}
                    max={1280}
                    value={canvasConfig.height}
                    onChange={(e) =>
                      onUpdateCanvas({
                        height: Math.max(64, Math.min(1280, Number(e.target.value) || 256)),
                      })
                    }
                    className="w-full px-2 py-1.5 bg-[#0c0d10] border border-[#23262f] focus:border-[#f25c3b] focus:outline-none rounded-md text-[12px] font-mono tabular-nums text-[#eef0f4]"
                  />
                </label>
              </div>
            </div>

            {/* Background */}
            <div className="pt-4 border-t border-[#23262f] space-y-3">
              <h2 className="text-[12px] font-semibold text-[#c5cad6]">
                Background
              </h2>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#0c0d10] rounded-lg">
                {(['transparent', 'solid', 'gradient'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      onUpdateCanvas({
                        background: { ...canvasConfig.background, mode },
                      })
                    }
                    className={`py-1.5 text-[11px] font-medium rounded-md capitalize transition-colors ${
                      canvasConfig.background.mode === mode
                        ? 'bg-[#22252f] text-[#f4f5f7]'
                        : 'text-[#8b92a4] hover:text-[#dce0e8]'
                    }`}
                  >
                    {mode === 'transparent' ? 'Alpha' : mode}
                  </button>
                ))}
              </div>

              {canvasConfig.background.mode === 'transparent' && (
                <div className="space-y-2">
                  <span className="block text-[11px] text-[#8b92a4]">
                    Preview Checkerboard
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['dark', 'light'] as const).map((theme) => (
                      <button
                        key={theme}
                        type="button"
                        onClick={() => onUpdateCanvas({ checkerTheme: theme })}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md border text-[11.5px] capitalize transition-colors ${
                          canvasConfig.checkerTheme === theme
                            ? 'border-[#f25c3b] bg-[#1c1f28] text-[#f4f5f7]'
                            : 'border-[#23262f] bg-[#0f1116] text-[#8b92a4]'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-sm shrink-0 ${
                            theme === 'dark' ? 'bg-checkerboard' : 'bg-checkerboard-light'
                          }`}
                        />
                        {theme}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {canvasConfig.background.mode === 'solid' && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={canvasConfig.background.solidColor}
                      onChange={(e) =>
                        onUpdateCanvas({
                          background: { ...canvasConfig.background, solidColor: e.target.value },
                        })
                      }
                      className="w-8 h-8 rounded bg-transparent border border-[#313542] cursor-pointer"
                    />
                    <input
                      type="text"
                      value={canvasConfig.background.solidColor}
                      onChange={(e) =>
                        onUpdateCanvas({
                          background: { ...canvasConfig.background, solidColor: e.target.value },
                        })
                      }
                      className="flex-1 px-2 py-1.5 bg-[#0c0d10] border border-[#23262f] focus:border-[#f25c3b] focus:outline-none rounded-md text-[12px] font-mono text-[#eef0f4]"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {SOLID_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          onUpdateCanvas({
                            background: { ...canvasConfig.background, solidColor: hex },
                          })
                        }
                        style={{ backgroundColor: hex }}
                        className="w-6 h-6 rounded border border-[#3a3e4d] hover:scale-110 transition-transform"
                        title={hex}
                      />
                    ))}
                  </div>
                </div>
              )}

              {canvasConfig.background.mode === 'gradient' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="block text-[11px] text-[#8b92a4] mb-1">Start</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={canvasConfig.background.gradientFrom}
                          onChange={(e) =>
                            onUpdateCanvas({
                              background: { ...canvasConfig.background, gradientFrom: e.target.value },
                            })
                          }
                          className="w-7 h-7 rounded bg-transparent border border-[#313542] cursor-pointer shrink-0"
                        />
                        <input
                          type="text"
                          value={canvasConfig.background.gradientFrom}
                          onChange={(e) =>
                            onUpdateCanvas({
                              background: { ...canvasConfig.background, gradientFrom: e.target.value },
                            })
                          }
                          className="w-full min-w-0 px-1.5 py-1 bg-[#0c0d10] border border-[#23262f] rounded text-[11px] font-mono text-[#eef0f4]"
                        />
                      </div>
                    </label>
                    <label className="block">
                      <span className="block text-[11px] text-[#8b92a4] mb-1">End</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={canvasConfig.background.gradientTo}
                          onChange={(e) =>
                            onUpdateCanvas({
                              background: { ...canvasConfig.background, gradientTo: e.target.value },
                            })
                          }
                          className="w-7 h-7 rounded bg-transparent border border-[#313542] cursor-pointer shrink-0"
                        />
                        <input
                          type="text"
                          value={canvasConfig.background.gradientTo}
                          onChange={(e) =>
                            onUpdateCanvas({
                              background: { ...canvasConfig.background, gradientTo: e.target.value },
                            })
                          }
                          className="w-full min-w-0 px-1.5 py-1 bg-[#0c0d10] border border-[#23262f] rounded text-[11px] font-mono text-[#eef0f4]"
                        />
                      </div>
                    </label>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-[#8b92a4]">Angle</span>
                      <span className="font-mono tabular-nums text-[#dce0e8]">
                        {canvasConfig.background.gradientAngle}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={5}
                      value={canvasConfig.background.gradientAngle}
                      onChange={(e) =>
                        onUpdateCanvas({
                          background: {
                            ...canvasConfig.background,
                            gradientAngle: Number(e.target.value),
                          },
                        })
                      }
                      className="studio-slider"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

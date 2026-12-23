import { Download, Film, Image as ImageIcon, Loader2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ExportProgress,
  ExportResult,
  exportAnimationToGIF,
  exportSpriteSheetPNG,
  formatBytes,
} from '../lib/gifExporter';
import { getCycleDurationMs } from '../lib/renderer';
import { AnimationLayer, CanvasConfig, ExportConfig } from '../types/animation';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  layers: AnimationLayer[];
  canvasConfig: CanvasConfig;
  defaultName: string;
}

const DEFAULT_EXPORT: ExportConfig = {
  fps: 20,
  scale: 1,
  maxColors: 128,
  repeat: 0,
  transparent: true,
  alphaThreshold: 128,
  matteColor: '#0c0d10',
  pingPong: false,
  qualityMode: 'per-frame',
};

export function ExportModal({
  isOpen,
  onClose,
  layers,
  canvasConfig,
  defaultName,
}: ExportModalProps) {
  const [config, setConfig] = useState<ExportConfig>(DEFAULT_EXPORT);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingSheet, setIsExportingSheet] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [result, setResult] = useState<ExportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Revoke object URL when result changes or modal closes
  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [result]);

  useEffect(() => {
    if (!isOpen) {
      setError(null);
      setProgress(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const cycleMs = getCycleDurationMs(layers);
  const estFrames =
    Math.max(2, Math.round((cycleMs / 1000) * config.fps)) * (config.pingPong ? 2 : 1) -
    (config.pingPong ? 2 : 0);
  const outW = Math.max(32, Math.round(canvasConfig.width * config.scale));
  const outH = Math.max(32, Math.round(canvasConfig.height * config.scale));
  const canExportTransparent = canvasConfig.background.mode === 'transparent';

  const handleRenderGIF = async () => {
    setError(null);
    setIsExporting(true);
    try {
      const next = await exportAnimationToGIF(layers, canvasConfig, config, setProgress);
      setResult((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to encode GIF.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadGIF = () => {
    if (!result) return;
    const safeName = defaultName.replace(/[^a-zA-Z0-9_-]+/g, '-').toLowerCase() || 'keygif';
    const a = document.createElement('a');
    a.href = result.url;
    a.download = `${safeName}.gif`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleExportSpriteSheet = async () => {
    setError(null);
    setIsExportingSheet(true);
    try {
      const sheet = await exportSpriteSheetPNG(layers, canvasConfig, config.fps, config.scale);
      const safeName = defaultName.replace(/[^a-zA-Z0-9_-]+/g, '-').toLowerCase() || 'keygif';
      const a = document.createElement('a');
      a.href = sheet.url;
      a.download = `${safeName}-spritesheet-${sheet.frameCount}f.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(sheet.url), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export sprite sheet.');
    } finally {
      setIsExportingSheet(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[780px] bg-[#13151a] border border-[#2a2e3a] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 sm:py-4 border-b border-[#23262f] flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#f4f5f7]">
              Export Animated GIF
            </h2>
            <p className="text-[12px] font-mono tabular-nums text-[#8b92a4] mt-0.5">
              {outW}×{outH} px · ~{estFrames} frames · {config.fps} fps
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#8b92a4] hover:text-[#f4f5f7] hover:bg-[#1e212a] transition-colors"
            aria-label="Close export dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto studio-scroll grid grid-cols-1 md:grid-cols-[1fr_300px] divide-y md:divide-y-0 md:divide-x divide-[#23262f]">
          {/* Preview pane */}
          <div className="p-5 flex flex-col items-center justify-center bg-[#0a0b0f] min-h-[280px] gap-4">
            {result ? (
              <>
                <div
                  className={`rounded-md overflow-hidden ring-1 ring-[#2a2e3a] max-w-full ${
                    canExportTransparent && config.transparent ? 'bg-checkerboard' : ''
                  }`}
                >
                  <img
                    src={result.url}
                    alt="Exported GIF preview"
                    className="max-w-full max-h-[300px] object-contain block"
                  />
                </div>
                <div className="text-[12px] font-mono tabular-nums text-[#9ca3b4] text-center">
                  {formatBytes(result.sizeBytes)} · {result.frameCount} frames · {result.width}×{result.height} px · {(result.durationMs / 1000).toFixed(2)}s
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center text-center max-w-[260px] gap-2.5">
                <div className="w-12 h-12 rounded-xl bg-[#161922] border border-[#252936] flex items-center justify-center">
                  <Film className="w-5 h-5 text-[#f25c3b]" />
                </div>
                <p className="text-[13.5px] font-medium text-[#e5e7ec]">
                  Ready to encode GIF
                </p>
                <p className="text-[12px] text-[#8b92a4] leading-relaxed">
                  Adjust frame rate, scale, colors, or transparency, then click Generate GIF to preview the final encoded file.
                </p>
              </div>
            )}

            {isExporting && progress && (
              <div className="w-full max-w-[280px] space-y-1.5">
                <div className="flex items-center justify-between text-[11.5px] text-[#c5cad6]">
                  <span>{progress.message}</span>
                  <span className="font-mono tabular-nums">
                    {Math.round((progress.current / Math.max(1, progress.total)) * 100)}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#222631] overflow-hidden">
                  <div
                    style={{
                      width: `${Math.round((progress.current / Math.max(1, progress.total)) * 100)}%`,
                    }}
                    className="h-full bg-[#f25c3b] transition-[width] duration-100"
                  />
                </div>
              </div>
            )}

            {error && (
              <p className="text-[12px] text-[#f87171] text-center">{error}</p>
            )}
          </div>

          {/* Controls pane */}
          <div className="p-5 space-y-4">
            {/* Frame rate */}
            <div className="space-y-1.5">
              <span className="block text-[11.5px] font-medium text-[#c5cad6]">Frame Rate</span>
              <div className="grid grid-cols-5 gap-1">
                {[10, 15, 20, 24, 30].map((fps) => (
                  <button
                    key={fps}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, fps }))}
                    className={`py-1.5 text-[11.5px] font-mono tabular-nums rounded-md transition-colors ${
                      config.fps === fps
                        ? 'bg-[#22252f] text-[#f4f5f7] border border-[#f25c3b]/80'
                        : 'bg-[#0c0d10] text-[#8b92a4] border border-[#23262f] hover:text-[#eef0f4]'
                    }`}
                  >
                    {fps}
                  </button>
                ))}
              </div>
            </div>

            {/* Scale */}
            <div className="space-y-1.5">
              <span className="block text-[11.5px] font-medium text-[#c5cad6]">Output Scale</span>
              <div className="grid grid-cols-3 gap-1">
                {[0.5, 1, 1.5].map((scale) => (
                  <button
                    key={scale}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, scale }))}
                    className={`py-1.5 text-[11.5px] font-mono tabular-nums rounded-md transition-colors ${
                      config.scale === scale
                        ? 'bg-[#22252f] text-[#f4f5f7] border border-[#f25c3b]/80'
                        : 'bg-[#0c0d10] text-[#8b92a4] border border-[#23262f] hover:text-[#eef0f4]'
                    }`}
                  >
                    {scale}×
                  </button>
                ))}
              </div>
            </div>

            {/* Colors */}
            <div className="space-y-1.5">
              <span className="block text-[11.5px] font-medium text-[#c5cad6]">Color Palette</span>
              <div className="grid grid-cols-4 gap-1">
                {[32, 64, 128, 256].map((maxColors) => (
                  <button
                    key={maxColors}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, maxColors }))}
                    className={`py-1.5 text-[11.5px] font-mono tabular-nums rounded-md transition-colors ${
                      config.maxColors === maxColors
                        ? 'bg-[#22252f] text-[#f4f5f7] border border-[#f25c3b]/80'
                        : 'bg-[#0c0d10] text-[#8b92a4] border border-[#23262f] hover:text-[#eef0f4]'
                    }`}
                  >
                    {maxColors}
                  </button>
                ))}
              </div>
            </div>

            {/* Loop & Ping-Pong */}
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="block text-[11.5px] font-medium text-[#c5cad6] mb-1">Looping</span>
                <select
                  value={config.repeat}
                  onChange={(e) => setConfig((c) => ({ ...c, repeat: Number(e.target.value) }))}
                  className="w-full px-2 py-1.5 bg-[#0c0d10] border border-[#23262f] focus:border-[#f25c3b] focus:outline-none rounded-md text-[12px] text-[#eef0f4]"
                >
                  <option value={0}>Forever</option>
                  <option value={1}>Once</option>
                  <option value={2}>2 loops</option>
                  <option value={3}>3 loops</option>
                  <option value={5}>5 loops</option>
                </select>
              </label>
              <label className="flex flex-col justify-end">
                <span className="flex items-center gap-2 px-2.5 py-1.5 bg-[#0c0d10] border border-[#23262f] rounded-md text-[12px] text-[#d5d9e2] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.pingPong}
                    onChange={(e) => setConfig((c) => ({ ...c, pingPong: e.target.checked }))}
                    className="accent-[#f25c3b]"
                  />
                  Ping-pong
                </span>
              </label>
            </div>

            {/* Transparency options */}
            {canExportTransparent && (
              <div className="pt-3 border-t border-[#23262f] space-y-2.5">
                <label className="flex items-center justify-between text-[12px] text-[#d5d9e2] cursor-pointer">
                  <span>Transparent background</span>
                  <input
                    type="checkbox"
                    checked={config.transparent}
                    onChange={(e) => setConfig((c) => ({ ...c, transparent: e.target.checked }))}
                    className="accent-[#f25c3b]"
                  />
                </label>

                {config.transparent ? (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-[#8b92a4]">
                      <span>Alpha cutoff</span>
                      <span className="font-mono tabular-nums">{config.alphaThreshold}</span>
                    </div>
                    <input
                      type="range"
                      min={16}
                      max={240}
                      step={4}
                      value={config.alphaThreshold}
                      onChange={(e) =>
                        setConfig((c) => ({ ...c, alphaThreshold: Number(e.target.value) }))
                      }
                      className="studio-slider"
                    />
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[#8b92a4]">Matte color</span>
                    <input
                      type="color"
                      value={config.matteColor}
                      onChange={(e) => setConfig((c) => ({ ...c, matteColor: e.target.value }))}
                      className="w-7 h-7 rounded bg-transparent border border-[#313542] cursor-pointer"
                    />
                    <span className="text-[11px] font-mono text-[#c5cad6]">{config.matteColor}</span>
                  </div>
                )}
              </div>
            )}

            {/* Palette mode when opaque */}
            {(!canExportTransparent || !config.transparent) && (
              <div className="pt-2 border-t border-[#23262f] space-y-1.5">
                <span className="block text-[11.5px] font-medium text-[#c5cad6]">Palette Mode</span>
                <div className="grid grid-cols-2 gap-1">
                  {([
                    { label: 'Per-Frame', value: 'per-frame' },
                    { label: 'Shared Global', value: 'global' },
                  ] as const).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, qualityMode: opt.value }))}
                      className={`py-1.5 text-[11px] font-medium rounded-md transition-colors ${
                        config.qualityMode === opt.value
                          ? 'bg-[#22252f] text-[#f4f5f7] border border-[#f25c3b]/80'
                          : 'bg-[#0c0d10] text-[#8b92a4] border border-[#23262f]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-t border-[#23262f] bg-[#0f1116] flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <button
            type="button"
            disabled={isExporting || isExportingSheet}
            onClick={handleExportSpriteSheet}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-[12px] font-medium text-[#c5cad6] hover:text-white bg-[#1a1d24] hover:bg-[#232732] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
          >
            {isExportingSheet ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ImageIcon className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">Download Sprite Sheet</span>
            <span className="sm:hidden">Sprite Sheet</span>
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              disabled={isExporting}
              onClick={handleRenderGIF}
              className="inline-flex items-center gap-2 px-4 py-2 text-[12.5px] font-semibold text-[#eef0f4] bg-[#242834] hover:bg-[#2f3443] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              {isExporting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {result ? 'Re-encode GIF' : 'Generate GIF'}
            </button>

            <button
              type="button"
              disabled={!result || isExporting}
              onClick={handleDownloadGIF}
              className="inline-flex items-center gap-2 px-4 py-2 text-[12.5px] font-semibold text-white bg-[#f25c3b] hover:bg-[#ff6f4f] disabled:opacity-35 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download GIF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

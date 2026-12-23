import {
  Crosshair,
  Layers,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { renderFrame } from '../lib/renderer';
import { AnimationLayer, CanvasConfig } from '../types/animation';

interface StageCanvasProps {
  layers: AnimationLayer[];
  canvasConfig: CanvasConfig;
  imageCache: Map<string, HTMLImageElement>;
  imageVersion: number;
  elapsedMs: number;
  cycleDurationMs: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onRestart: () => void;
  onStep: (direction: -1 | 1) => void;
  onToggleGuide: () => void;
  onionSkin: boolean;
  onToggleOnionSkin: () => void;
  onUploadFiles: (files: FileList) => void;
}

type ZoomMode = 'fit' | 0.5 | 1 | 1.5;

export function StageCanvas({
  layers,
  canvasConfig,
  imageCache,
  imageVersion,
  elapsedMs,
  cycleDurationMs,
  isPlaying,
  onTogglePlay,
  onRestart,
  onStep,
  onToggleGuide,
  onionSkin,
  onToggleOnionSkin,
  onUploadFiles,
}: StageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wellRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<ZoomMode>('fit');
  const [fitScale, setFitScale] = useState(1);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  // Observe available stage well size to compute crisp 'fit' scale
  useEffect(() => {
    const el = wellRef.current;
    if (!el) return;
    const update = () => {
      const compact = el.clientWidth < 520;
      const padX = compact ? 24 : 56;
      const padY = compact ? 24 : 56;
      const availW = Math.max(120, el.clientWidth - padX);
      const availH = Math.max(120, el.clientHeight - padY);
      const s = Math.min(availW / canvasConfig.width, availH / canvasConfig.height, 1.35);
      setFitScale(s);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [canvasConfig.width, canvasConfig.height]);

  // Draw deterministic frame onto Canvas 2D
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = canvasConfig.width * dpr;
    const targetH = canvasConfig.height * dpr;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderFrame(ctx, canvasConfig.width, canvasConfig.height, layers, imageCache, canvasConfig, elapsedMs, {
      onionSkin,
      showGuide: canvasConfig.showGuide,
      cycleDurationMs,
    });
    ctx.restore();
  }, [layers, canvasConfig, imageCache, imageVersion, elapsedMs, onionSkin, cycleDurationMs]);

  const effectiveScale = zoom === 'fit' ? fitScale : zoom;
  const displayW = Math.round(canvasConfig.width * effectiveScale);
  const displayH = Math.round(canvasConfig.height * effectiveScale);

  const percent = cycleDurationMs > 0 ? Math.min(100, Math.round((elapsedMs / cycleDurationMs) * 100)) : 0;

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadFiles(e.dataTransfer.files);
    }
  };

  return (
    <section
      className="flex-1 min-w-0 min-h-0 flex flex-col bg-[#08090c] relative"
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDraggingOver) setIsDraggingOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setIsDraggingOver(false);
      }}
      onDrop={handleDrop}
    >
      {/* Stage top bar */}
      <div className="min-h-10 shrink-0 px-3 sm:px-4 py-1.5 sm:py-0 flex items-center justify-between gap-2 sm:gap-4 border-b border-[#1c1e26] bg-[#0c0d10] overflow-x-auto studio-scroll">
        <div className="flex items-center gap-1.5 sm:gap-2 text-[11.5px] sm:text-[12px] font-mono tabular-nums text-[#8b92a4] whitespace-nowrap shrink-0">
          <span>{canvasConfig.width}×{canvasConfig.height}</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="hidden sm:inline capitalize font-sans text-[#9ca3b4]">
            {canvasConfig.background.mode === 'transparent'
              ? 'Transparent'
              : canvasConfig.background.mode}
          </span>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleOnionSkin}
            className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 text-[11.5px] font-medium rounded-md transition-colors whitespace-nowrap ${
              onionSkin
                ? 'bg-[#f25c3b]/15 text-[#ff8669]'
                : 'text-[#8b92a4] hover:text-[#eef0f4] hover:bg-[#171920]'
            }`}
            title="Show ghost frames around playhead"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Onion Skin</span>
          </button>
          <button
            type="button"
            onClick={onToggleGuide}
            className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 text-[11.5px] font-medium rounded-md transition-colors whitespace-nowrap ${
              canvasConfig.showGuide
                ? 'bg-[#f25c3b]/15 text-[#ff8669]'
                : 'text-[#8b92a4] hover:text-[#eef0f4] hover:bg-[#171920]'
            }`}
            title="Toggle center crosshair and safe zone"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Guides</span>
          </button>

          <div className="w-px h-4 bg-[#23262f] mx-0.5 sm:mx-1" />

          <div className="flex items-center gap-0.5 bg-[#13151a] p-0.5 rounded-md">
            {([
              { label: 'Fit', value: 'fit' },
              { label: '50%', value: 0.5 },
              { label: '100%', value: 1 },
              { label: '150%', value: 1.5 },
            ] as { label: string; value: ZoomMode }[]).map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setZoom(opt.value)}
                className={`px-1.5 sm:px-2 py-0.5 text-[10.5px] sm:text-[11px] font-mono tabular-nums rounded transition-colors whitespace-nowrap ${
                  zoom === opt.value
                    ? 'bg-[#262a35] text-[#f4f5f7]'
                    : 'text-[#7c8396] hover:text-[#dce0e8]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Viewport well */}
      <div
        ref={wellRef}
        className="flex-1 min-h-0 flex items-center justify-center overflow-auto studio-scroll relative"
      >
        <div
          style={{ width: displayW, height: displayH }}
          className={`relative shrink-0 rounded-md overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.6)] ring-1 ring-[#2a2e3a] ${
            canvasConfig.background.mode === 'transparent'
              ? canvasConfig.checkerTheme === 'light'
                ? 'bg-checkerboard-light'
                : 'bg-checkerboard'
              : ''
          }`}
        >
          <canvas
            ref={canvasRef}
            style={{ width: displayW, height: displayH }}
            className="block"
          />
        </div>

        {/* Drag-and-drop PNG overlay */}
        {isDraggingOver && (
          <div className="absolute inset-4 rounded-xl border-2 border-dashed border-[#f25c3b] bg-[#0c0d10]/85 flex flex-col items-center justify-center gap-2 pointer-events-none z-20">
            <Upload className="w-8 h-8 text-[#f25c3b]" />
            <p className="text-[15px] font-semibold text-[#f4f5f7]">
              Drop PNG to add layer
            </p>
            <p className="text-[12px] text-[#9ca3b4]">
              Transparent PNGs preserve alpha on export
            </p>
          </div>
        )}
      </div>

      {/* Transport bar */}
      <div className="h-11 shrink-0 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-4 border-t border-[#1c1e26] bg-[#0c0d10]">
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={onRestart}
            className="p-1.5 rounded-md text-[#9ca3b4] hover:text-[#f4f5f7] hover:bg-[#1a1d24] transition-colors"
            title="Restart (Home)"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onStep(-1)}
            className="p-1.5 rounded-md text-[#9ca3b4] hover:text-[#f4f5f7] hover:bg-[#1a1d24] transition-colors"
            title="Previous frame (Left Arrow)"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md bg-[#eef0f4] hover:bg-white text-[#0c0d10] text-[12px] font-semibold transition-colors whitespace-nowrap"
            title="Play / Pause (Space)"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={() => onStep(1)}
            className="p-1.5 rounded-md text-[#9ca3b4] hover:text-[#f4f5f7] hover:bg-[#1a1d24] transition-colors"
            title="Next frame (Right Arrow)"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 text-[11px] sm:text-[12px] font-mono tabular-nums text-[#a4abba] whitespace-nowrap">
          <span>
            {(elapsedMs / 1000).toFixed(2)}s / {(cycleDurationMs / 1000).toFixed(2)}s
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-[#4a4f5e]">·</span>
          <span className="hidden sm:inline w-10 text-right text-[#eef0f4]">{percent}%</span>
        </div>
      </div>
    </section>
  );
}

import { Check, Copy, PanelLeft, Redo2, SlidersHorizontal, Undo2, Upload, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExportModal } from './components/ExportModal';
import { InspectorPanel } from './components/InspectorPanel';
import { LayerSidebar } from './components/LayerSidebar';
import { ShortcutsModal } from './components/ShortcutsModal';
import { StageCanvas } from './components/StageCanvas';
import { TimelinePanel } from './components/TimelinePanel';
import { TopBar } from './components/TopBar';
import { serializeKeyframesCSS } from './lib/cssKeyframes';
import {
  BUILTIN_PRESETS,
  instantiatePresetStops,
  loadCustomPresets,
  saveCustomPresets,
} from './lib/presets';
import { evaluateLayerProps, getCycleDurationMs } from './lib/renderer';
import { SampleAsset, getSampleAssets } from './lib/sampleAssets';
import {
  AnimationLayer,
  AnimationPreset,
  CanvasConfig,
  KeyframeProps,
  KeyframeStop,
  createId,
} from './types/animation';

const INITIAL_CANVAS: CanvasConfig = {
  width: 400,
  height: 400,
  background: {
    mode: 'transparent',
    solidColor: '#0c0d10',
    gradientFrom: '#1f2937',
    gradientTo: '#0f172a',
    gradientAngle: 135,
  },
  showGuide: false,
  checkerTheme: 'dark',
};

function createLayerFromAsset(
  name: string,
  imageSrc: string,
  naturalWidth: number,
  naturalHeight: number,
  preset: AnimationPreset
): AnimationLayer {
  return {
    id: createId('layer'),
    name,
    imageSrc,
    naturalWidth,
    naturalHeight,
    visible: true,
    baseScale: 0.62,
    offsetX: 0,
    offsetY: 0,
    transformOrigin: { ...preset.transformOrigin },
    animationName: preset.animationName,
    durationMs: preset.durationMs,
    delayMs: 0,
    timingFunction: preset.timingFunction,
    direction: preset.direction,
    stops: instantiatePresetStops(preset),
    lockScale: true,
  };
}

export default function App() {
  const samples = useMemo(() => getSampleAssets(), []);
  const initialLayer = useMemo(() => {
    const first = samples[0];
    return createLayerFromAsset(first.name, first.dataUrl, first.width, first.height, BUILTIN_PRESETS[0]);
  }, [samples]);

  const [layers, setLayers] = useState<AnimationLayer[]>([initialLayer]);
  const [selectedLayerId, setSelectedLayerId] = useState<string>(initialLayer.id);
  const [selectedStopId, setSelectedStopId] = useState<string | null>(initialLayer.stops[0]?.id ?? null);
  const [canvasConfig, setCanvasConfig] = useState<CanvasConfig>(INITIAL_CANVAS);
  const [customPresets, setCustomPresets] = useState<AnimationPreset[]>(() => loadCustomPresets());
  const [activePresetId, setActivePresetId] = useState<string | null>(BUILTIN_PRESETS[0].id);

  // History for undo/redo
  const [past, setPast] = useState<AnimationLayer[][]>([]);
  const [future, setFuture] = useState<AnimationLayer[][]>([]);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [onionSkin, setOnionSkin] = useState(false);

  // Modals & UI feedback
  const [exportOpen, setExportOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [copiedCSS, setCopiedCSS] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'layers' | 'inspector'>('none');
  const mobileFileRef = useRef<HTMLInputElement>(null);

  // Image cache for crisp 60fps Canvas 2D drawing
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [imageVersion, setImageVersion] = useState(0);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  // Keep image cache populated whenever layers change
  useEffect(() => {
    const srcs = new Set(layers.map((l) => l.imageSrc));
    srcs.forEach((src) => {
      if (imageCacheRef.current.has(src)) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        imageCacheRef.current.set(src, img);
        setImageVersion((v) => v + 1);
      };
      img.src = src;
    });
  }, [layers]);

  const cycleDurationMs = useMemo(() => getCycleDurationMs(layers), [layers]);
  const selectedLayer = useMemo(
    () => layers.find((l) => l.id === selectedLayerId) ?? layers[0],
    [layers, selectedLayerId]
  );
  const selectedStop = useMemo(
    () => selectedLayer?.stops.find((s) => s.id === selectedStopId) ?? selectedLayer?.stops[0],
    [selectedLayer, selectedStopId]
  );

  // Keep selectedStopId valid when switching layers or deleting stops
  useEffect(() => {
    if (!selectedLayer) return;
    if (!selectedLayer.stops.some((s) => s.id === selectedStopId)) {
      setSelectedStopId(selectedLayer.stops[0]?.id ?? null);
    }
  }, [selectedLayer, selectedStopId]);

  // Deterministic requestAnimationFrame playback loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - lastTs));
      lastTs = now;
      setElapsedMs((prev) => (prev + dt) % Math.max(100, cycleDurationMs));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, cycleDurationMs]);

  const commitLayers = useCallback((updater: (prev: AnimationLayer[]) => AnimationLayer[], recordHistory = true) => {
    setLayers((prev) => {
      const next = updater(prev);
      if (recordHistory) {
        setPast((h) => [...h.slice(-39), prev]);
        setFuture([]);
      }
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setFuture((f) => [layers, ...f.slice(0, 39)]);
      setLayers(previous);
      return prevPast.slice(0, -1);
    });
  }, [layers]);

  const handleRedo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setPast((p) => [...p.slice(-39), layers]);
      setLayers(next);
      return prevFuture.slice(1);
    });
  }, [layers]);

  const handleUploadFiles = useCallback(
    (files: FileList) => {
      const arr = Array.from(files).filter((f) => f.type.startsWith('image/'));
      if (arr.length === 0) {
        showToast('Please select PNG, WebP, JPG, or SVG images.');
        return;
      }

      arr.forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = reader.result as string;
          const img = new Image();
          img.onload = () => {
            const preset = BUILTIN_PRESETS[0];
            const newLayer = createLayerFromAsset(
              file.name,
              dataUrl,
              img.naturalWidth || 512,
              img.naturalHeight || 512,
              preset
            );
            imageCacheRef.current.set(dataUrl, img);
            setImageVersion((v) => v + 1);
            // If this is the user's first uploaded PNG and only the starter sample exists, replace smoothly?
            // Actually keeping existing or replacing? Adding as a new layer gives non-destructive control;
            // if user had only 1 untouched sample, replacing feels even snappier, let's replace if name matches initial sample and user hasn't modified.
            setLayers((prev) => {
              const isUntouchedStarter =
                prev.length === 1 && prev[0].id === initialLayer.id && past.length === 0;
              setPast((h) => [...h.slice(-39), prev]);
              setFuture([]);
              return isUntouchedStarter ? [newLayer] : [...prev, newLayer];
            });
            setSelectedLayerId(newLayer.id);
            setSelectedStopId(newLayer.stops[0]?.id ?? null);
            setActivePresetId(preset.id);
            showToast(`Loaded ${file.name}`);
          };
          img.src = dataUrl;
        };
        reader.readAsDataURL(file);
      });
    },
    [initialLayer.id, past.length, showToast]
  );

  const handleAddSample = useCallback(
    (sample: SampleAsset) => {
      const preset = BUILTIN_PRESETS.find((p) => p.id === activePresetId) ?? BUILTIN_PRESETS[0];
      const newLayer = createLayerFromAsset(
        sample.name,
        sample.dataUrl,
        sample.width,
        sample.height,
        preset
      );
      commitLayers((prev) => [...prev, newLayer]);
      setSelectedLayerId(newLayer.id);
      setSelectedStopId(newLayer.stops[0]?.id ?? null);
      showToast(`Added ${sample.name}`);
    },
    [activePresetId, commitLayers, showToast]
  );

  const handleUpdateLayer = useCallback(
    (id: string, patch: Partial<AnimationLayer>) => {
      commitLayers((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)), false);
    },
    [commitLayers]
  );

  const handleToggleVisibility = useCallback(
    (id: string) => {
      commitLayers((prev) => prev.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)));
    },
    [commitLayers]
  );

  const handleDuplicateLayer = useCallback(
    (id: string) => {
      const target = layers.find((l) => l.id === id);
      if (!target) return;
      const copy: AnimationLayer = {
        ...target,
        id: createId('layer'),
        name: `${target.name} copy`,
        offsetX: target.offsetX + 18,
        offsetY: target.offsetY + 12,
        stops: target.stops.map((s) => ({
          ...s,
          id: createId('stop'),
          props: { ...s.props },
        })),
      };
      commitLayers((prev) => [...prev, copy]);
      setSelectedLayerId(copy.id);
      setSelectedStopId(copy.stops[0]?.id ?? null);
    },
    [commitLayers, layers]
  );

  const handleDeleteLayer = useCallback(
    (id: string) => {
      if (layers.length <= 1) return;
      const remaining = layers.filter((l) => l.id !== id);
      commitLayers(() => remaining);
      if (selectedLayerId === id && remaining[0]) {
        setSelectedLayerId(remaining[0].id);
        setSelectedStopId(remaining[0].stops[0]?.id ?? null);
      }
    },
    [commitLayers, layers, selectedLayerId]
  );

  const handleMoveLayer = useCallback(
    (id: string, dir: -1 | 1) => {
      commitLayers((prev) => {
        const idx = prev.findIndex((l) => l.id === id);
        if (idx === -1) return prev;
        const nextIdx = idx + dir;
        if (nextIdx < 0 || nextIdx >= prev.length) return prev;
        const copy = [...prev];
        const [item] = copy.splice(idx, 1);
        copy.splice(nextIdx, 0, item);
        return copy;
      });
    },
    [commitLayers]
  );

  const handleApplyPreset = useCallback(
    (preset: AnimationPreset) => {
      if (!selectedLayer) return;
      const newStops = instantiatePresetStops(preset);
      commitLayers((prev) =>
        prev.map((l) =>
          l.id === selectedLayer.id
            ? {
                ...l,
                animationName: preset.animationName,
                durationMs: preset.durationMs,
                timingFunction: preset.timingFunction,
                direction: preset.direction,
                transformOrigin: { ...preset.transformOrigin },
                stops: newStops,
              }
            : l
        )
      );
      setSelectedStopId(newStops[0]?.id ?? null);
      setActivePresetId(preset.id);
      setElapsedMs(0);
      setIsPlaying(true);
      showToast(`Applied "${preset.name}"`);
    },
    [commitLayers, selectedLayer, showToast]
  );

  const handleSaveCustomPreset = useCallback(
    (name: string) => {
      if (!selectedLayer) return;
      const preset: AnimationPreset = {
        id: createId('preset'),
        name,
        category: 'Custom',
        animationName: selectedLayer.animationName,
        durationMs: selectedLayer.durationMs,
        timingFunction: selectedLayer.timingFunction,
        direction: selectedLayer.direction,
        transformOrigin: { ...selectedLayer.transformOrigin },
        stops: selectedLayer.stops.map(({ offset, props, easing }) => ({
          offset,
          props: { ...props },
          easing,
        })),
        custom: true,
      };
      setCustomPresets((prev) => {
        const next = [preset, ...prev];
        saveCustomPresets(next);
        return next;
      });
      setActivePresetId(preset.id);
      showToast(`Saved preset "${name}"`);
    },
    [selectedLayer, showToast]
  );

  const handleDeleteCustomPreset = useCallback((id: string) => {
    setCustomPresets((prev) => {
      const next = prev.filter((p) => p.id !== id);
      saveCustomPresets(next);
      return next;
    });
    setActivePresetId((curr) => (curr === id ? null : curr));
  }, []);

  const handleAddStopAtPercent = useCallback(
    (percent: number) => {
      if (!selectedLayer) return;
      const clamped = Math.max(0, Math.min(100, Math.round(percent)));
      const existing = selectedLayer.stops.find((s) => Math.abs(s.offset - clamped) < 0.5);
      if (existing) {
        setSelectedStopId(existing.id);
        return;
      }
      const interpolated = evaluateLayerProps(
        selectedLayer.stops,
        clamped,
        selectedLayer.timingFunction
      );
      const newStop: KeyframeStop = {
        id: createId('stop'),
        offset: clamped,
        props: interpolated,
      };
      commitLayers((prev) =>
        prev.map((l) =>
          l.id === selectedLayer.id
            ? { ...l, stops: [...l.stops, newStop].sort((a, b) => a.offset - b.offset) }
            : l
        )
      );
      setSelectedStopId(newStop.id);
    },
    [commitLayers, selectedLayer]
  );

  const handleMoveStop = useCallback(
    (stopId: string, newOffset: number) => {
      if (!selectedLayer) return;
      const clamped = Math.max(0, Math.min(100, newOffset));
      commitLayers(
        (prev) =>
          prev.map((l) =>
            l.id === selectedLayer.id
              ? {
                  ...l,
                  stops: l.stops
                    .map((s) => (s.id === stopId ? { ...s, offset: clamped } : s))
                    .sort((a, b) => a.offset - b.offset),
                }
              : l
          ),
        false
      );
    },
    [commitLayers, selectedLayer]
  );

  const handleDeleteStop = useCallback(
    (stopId: string) => {
      if (!selectedLayer || selectedLayer.stops.length <= 2) return;
      const remaining = selectedLayer.stops.filter((s) => s.id !== stopId);
      commitLayers((prev) =>
        prev.map((l) => (l.id === selectedLayer.id ? { ...l, stops: remaining } : l))
      );
      setSelectedStopId(remaining[0]?.id ?? null);
    },
    [commitLayers, selectedLayer]
  );

  const handleUpdateStopProps = useCallback(
    (layerId: string, stopId: string, patch: Partial<KeyframeProps>) => {
      setLayers((prev) =>
        prev.map((l) =>
          l.id === layerId
            ? {
                ...l,
                stops: l.stops.map((s) =>
                  s.id === stopId ? { ...s, props: { ...s.props, ...patch } } : s
                ),
              }
            : l
        )
      );
    },
    []
  );

  const handleUpdateStopMeta = useCallback(
    (
      layerId: string,
      stopId: string,
      patch: Partial<Pick<KeyframeStop, 'offset' | 'easing'>>
    ) => {
      setLayers((prev) =>
        prev.map((l) =>
          l.id === layerId
            ? {
                ...l,
                stops: l.stops
                  .map((s) => (s.id === stopId ? { ...s, ...patch } : s))
                  .sort((a, b) => a.offset - b.offset),
              }
            : l
        )
      );
    },
    []
  );

  const handleApplyParsedCSS = useCallback(
    (layerId: string, animationName: string, stops: KeyframeStop[]) => {
      setLayers((prev) =>
        prev.map((l) => (l.id === layerId ? { ...l, animationName, stops } : l))
      );
      setActivePresetId(null);
    },
    []
  );

  const handleCopyCSS = useCallback(() => {
    if (!selectedLayer) return;
    const css = serializeKeyframesCSS(selectedLayer.animationName, selectedLayer.stops, {
      includeUsageClass: true,
      layer: selectedLayer,
    });
    navigator.clipboard?.writeText(css).then(
      () => {
        setCopiedCSS(true);
        showToast('Copied CSS @keyframes');
        setTimeout(() => setCopiedCSS(false), 1800);
      },
      () => showToast('Copy failed — use the CSS Code tab')
    );
  }, [selectedLayer, showToast]);

  const handleMatchPngSize = useCallback(() => {
    if (!selectedLayer) return;
    const w = Math.max(64, Math.min(1024, selectedLayer.naturalWidth));
    const h = Math.max(64, Math.min(1024, selectedLayer.naturalHeight));
    setCanvasConfig((c) => ({ ...c, width: w, height: h }));
    showToast(`Canvas set to ${w}×${h}`);
  }, [selectedLayer, showToast]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        setExportOpen(false);
        setShortcutsOpen(false);
        setMobileDrawer('none');
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setExportOpen(true);
        return;
      }

      if (inInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        setElapsedMs((t) => (t + 50) % Math.max(100, cycleDurationMs));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        setElapsedMs((t) => (t - 50 + Math.max(100, cycleDurationMs)) % Math.max(100, cycleDurationMs));
      } else if (e.key === 'Home') {
        e.preventDefault();
        setElapsedMs(0);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cycleDurationMs, handleRedo, handleUndo]);

  const allPresets = useMemo(
    () => [...customPresets, ...BUILTIN_PRESETS],
    [customPresets]
  );

  return (
    <div className="h-dvh w-screen overflow-hidden flex flex-col bg-[#0c0d10] text-[#eef0f4]">
      <TopBar
        onUploadFiles={handleUploadFiles}
        onCopyCSS={handleCopyCSS}
        copiedCSS={copiedCSS}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenExport={() => setExportOpen(true)}
        hasLayers={layers.length > 0}
      />

      {/* Hidden file input for mobile quick-upload */}
      <input
        ref={mobileFileRef}
        type="file"
        accept="image/png,image/webp,image/jpeg,image/svg+xml"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleUploadFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {/* Mobile / Tablet top action strip to toggle slide-over sidebars */}
      <div className="lg:hidden shrink-0 h-10 px-2.5 flex items-center justify-between gap-2 bg-[#0f1116] border-b border-[#23262f]">
        <button
          type="button"
          onClick={() => setMobileDrawer((d) => (d === 'layers' ? 'none' : 'layers'))}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap ${
            mobileDrawer === 'layers'
              ? 'bg-[#22252f] text-[#f4f5f7]'
              : 'text-[#c5cad6] hover:text-white hover:bg-[#1a1d24]'
          }`}
        >
          <PanelLeft className="w-3.5 h-3.5 text-[#f25c3b]" />
          Layers
        </button>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => mobileFileRef.current?.click()}
            className="p-2 rounded-md text-[#b8bfce] hover:text-white hover:bg-[#1a1d24] transition-colors"
            aria-label="Upload PNG"
            title="Upload PNG"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={past.length === 0}
            className="p-2 rounded-md text-[#b8bfce] hover:text-white disabled:opacity-30 hover:bg-[#1a1d24] transition-colors"
            aria-label="Undo"
            title="Undo"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={future.length === 0}
            className="p-2 rounded-md text-[#b8bfce] hover:text-white disabled:opacity-30 hover:bg-[#1a1d24] transition-colors"
            aria-label="Redo"
            title="Redo"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopyCSS}
            className="p-2 rounded-md text-[#b8bfce] hover:text-white hover:bg-[#1a1d24] transition-colors"
            aria-label="Copy CSS"
            title="Copy CSS"
          >
            {copiedCSS ? (
              <Check className="w-3.5 h-3.5 text-[#34d399]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileDrawer((d) => (d === 'inspector' ? 'none' : 'inspector'))}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap ${
            mobileDrawer === 'inspector'
              ? 'bg-[#22252f] text-[#f4f5f7]'
              : 'text-[#c5cad6] hover:text-white hover:bg-[#1a1d24]'
          }`}
        >
          Inspector
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#f25c3b]" />
        </button>
      </div>

      {/* Main studio workspace (slide-over sidebars on <lg, fixed 3-column on lg+) */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* Backdrop for open mobile sidebar */}
        {mobileDrawer !== 'none' && (
          <div
            onClick={() => setMobileDrawer('none')}
            className="lg:hidden fixed inset-0 z-30 bg-black/60 backdrop-blur-[1px]"
            aria-hidden="true"
          />
        )}

        {/* Left Sidebar: Layers / Presets / Canvas */}
        <div
          className={`fixed inset-y-0 left-0 z-40 w-[min(300px,86vw)] flex flex-col bg-[#13151a] border-r border-[#2a2e3a] shadow-2xl transition-transform duration-200 ease-out lg:static lg:inset-auto lg:z-auto lg:w-auto lg:border-r-0 lg:shadow-none lg:translate-x-0 lg:visible lg:pointer-events-auto ${
            mobileDrawer === 'layers'
              ? 'translate-x-0 visible pointer-events-auto'
              : '-translate-x-full invisible pointer-events-none'
          }`}
        >
          <div className="lg:hidden h-12 px-3.5 flex items-center justify-between border-b border-[#23262f] bg-[#0f1116] shrink-0">
            <span className="font-display text-sm font-semibold text-[#f4f5f7]">
              Layers & Presets
            </span>
            <button
              type="button"
              onClick={() => setMobileDrawer('none')}
              className="p-1.5 rounded-md text-[#9ca3b4] hover:text-white hover:bg-[#1e212a]"
              aria-label="Close layers sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <LayerSidebar
            layers={layers}
            selectedLayerId={selectedLayer?.id ?? ''}
            onSelectLayer={setSelectedLayerId}
            onUploadFiles={handleUploadFiles}
            onToggleVisibility={handleToggleVisibility}
            onDuplicateLayer={handleDuplicateLayer}
            onDeleteLayer={handleDeleteLayer}
            onMoveLayer={handleMoveLayer}
            onUpdateLayer={handleUpdateLayer}
            samples={samples}
            onAddSample={handleAddSample}
            presets={allPresets}
            activePresetId={activePresetId}
            onApplyPreset={handleApplyPreset}
            onSaveCustomPreset={handleSaveCustomPreset}
            onDeleteCustomPreset={handleDeleteCustomPreset}
            canvasConfig={canvasConfig}
            onUpdateCanvas={(patch) => setCanvasConfig((c) => ({ ...c, ...patch }))}
            onMatchPngSize={handleMatchPngSize}
          />
        </div>

        {/* Center Stage + Timeline (always full height on small screens) */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col">
          <StageCanvas
            layers={layers}
            canvasConfig={canvasConfig}
            imageCache={imageCacheRef.current}
            imageVersion={imageVersion}
            elapsedMs={elapsedMs}
            cycleDurationMs={cycleDurationMs}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onRestart={() => setElapsedMs(0)}
            onStep={(dir) => {
              setIsPlaying(false);
              setElapsedMs(
                (t) => (t + dir * 50 + Math.max(100, cycleDurationMs)) % Math.max(100, cycleDurationMs)
              );
            }}
            onToggleGuide={() => setCanvasConfig((c) => ({ ...c, showGuide: !c.showGuide }))}
            onionSkin={onionSkin}
            onToggleOnionSkin={() => setOnionSkin((v) => !v)}
            onUploadFiles={handleUploadFiles}
          />

          <TimelinePanel
            layers={layers}
            selectedLayer={selectedLayer}
            selectedStopId={selectedStop?.id ?? null}
            elapsedMs={elapsedMs}
            cycleDurationMs={cycleDurationMs}
            onSelectLayer={setSelectedLayerId}
            onSelectStop={(stopId) => {
              setSelectedStopId(stopId);
              const stop = selectedLayer?.stops.find((s) => s.id === stopId);
              if (stop && !isPlaying) {
                setElapsedMs((stop.offset / 100) * cycleDurationMs);
              }
            }}
            onScrub={(ms) => {
              setIsPlaying(false);
              setElapsedMs(Math.max(0, Math.min(cycleDurationMs, ms)));
            }}
            onAddStopAtPercent={handleAddStopAtPercent}
            onMoveStop={handleMoveStop}
            onDeleteStop={handleDeleteStop}
          />
        </div>

        {/* Right Sidebar: Visual Inspector / CSS Code */}
        <div
          className={`fixed inset-y-0 right-0 z-40 w-[min(320px,88vw)] flex flex-col bg-[#13151a] border-l border-[#2a2e3a] shadow-2xl transition-transform duration-200 ease-out lg:static lg:inset-auto lg:z-auto lg:w-auto lg:border-l-0 lg:shadow-none lg:translate-x-0 lg:visible lg:pointer-events-auto ${
            mobileDrawer === 'inspector'
              ? 'translate-x-0 visible pointer-events-auto'
              : 'translate-x-full invisible pointer-events-none'
          }`}
        >
          <div className="lg:hidden h-12 px-3.5 flex items-center justify-between border-b border-[#23262f] bg-[#0f1116] shrink-0">
            <span className="font-display text-sm font-semibold text-[#f4f5f7]">
              Inspector & CSS
            </span>
            <button
              type="button"
              onClick={() => setMobileDrawer('none')}
              className="p-1.5 rounded-md text-[#9ca3b4] hover:text-white hover:bg-[#1e212a]"
              aria-label="Close inspector sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <InspectorPanel
            layer={selectedLayer}
            selectedStop={selectedStop}
            onUpdateLayer={handleUpdateLayer}
            onUpdateStopProps={handleUpdateStopProps}
            onUpdateStopMeta={handleUpdateStopMeta}
            onApplyParsedCSS={handleApplyParsedCSS}
            onCopyCSS={handleCopyCSS}
            copiedCSS={copiedCSS}
          />
        </div>
      </div>

      {/* Modals */}
      <ExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        layers={layers}
        canvasConfig={canvasConfig}
        defaultName={selectedLayer?.animationName || 'keygif'}
      />

      <ShortcutsModal isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      {/* Subtle transient toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 bg-[#1c1f28] border border-[#313646] rounded-lg text-[12px] font-medium text-[#f4f5f7] shadow-lg pointer-events-none"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

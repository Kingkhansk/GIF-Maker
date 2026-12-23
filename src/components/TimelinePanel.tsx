import { Plus, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { resolveLayerPercent } from '../lib/renderer';
import { AnimationLayer, KeyframeStop } from '../types/animation';

interface TimelinePanelProps {
  layers: AnimationLayer[];
  selectedLayer: AnimationLayer | undefined;
  selectedStopId: string | null;
  elapsedMs: number;
  cycleDurationMs: number;
  onSelectLayer: (id: string) => void;
  onSelectStop: (stopId: string) => void;
  onScrub: (ms: number) => void;
  onAddStopAtPercent: (percent: number) => void;
  onMoveStop: (stopId: string, newOffset: number) => void;
  onDeleteStop: (stopId: string) => void;
}

export function TimelinePanel({
  layers,
  selectedLayer,
  selectedStopId,
  elapsedMs,
  cycleDurationMs,
  onSelectLayer,
  onSelectStop,
  onScrub,
  onAddStopAtPercent,
  onMoveStop,
  onDeleteStop,
}: TimelinePanelProps) {
  const rulerRef = useRef<HTMLDivElement>(null);
  const [draggingStopId, setDraggingStopId] = useState<string | null>(null);

  const clientXToPercent = (el: HTMLElement, clientX: number): number => {
    const rect = el.getBoundingClientRect();
    const raw = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    return Math.round(Math.max(0, Math.min(100, raw)) * 2) / 2; // snap to 0.5%
  };

  const handleRulerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const pct = clientXToPercent(el, e.clientX);
    onScrub((pct / 100) * cycleDurationMs);
  };

  const handleRulerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const pct = clientXToPercent(e.currentTarget, e.clientX);
    onScrub((pct / 100) * cycleDurationMs);
  };

  const handleRulerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleStopPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    layerId: string,
    stop: KeyframeStop
  ) => {
    e.stopPropagation();
    onSelectLayer(layerId);
    onSelectStop(stop.id);
    setDraggingStopId(stop.id);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleStopPointerMove = (
    e: React.PointerEvent<HTMLButtonElement>,
    stopId: string
  ) => {
    if (draggingStopId !== stopId || !rulerRef.current) return;
    e.stopPropagation();
    const pct = clientXToPercent(rulerRef.current, e.clientX);
    onMoveStop(stopId, Math.round(pct));
  };

  const handleStopPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDraggingStopId(null);
  };

  const playheadPct =
    cycleDurationMs > 0 ? Math.max(0, Math.min(100, (elapsedMs / cycleDurationMs) * 100)) : 0;

  const currentLayerPct = selectedLayer ? Math.round(resolveLayerPercent(selectedLayer, elapsedMs)) : 0;

  const ticks = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

  return (
    <div className="h-[180px] sm:h-[168px] shrink-0 bg-[#101217] border-t border-[#23262f] flex flex-col select-none">
      {/* Timeline toolbar */}
      <div className="h-9 shrink-0 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-4 border-b border-[#1d2028]">
        <div className="flex items-center gap-2 sm:gap-3 text-[12px] min-w-0">
          <span className="font-semibold text-[#d2d6e0] whitespace-nowrap">Keyframes</span>
          {selectedLayer && (
            <span className="hidden sm:inline text-[#7c8396] font-mono tabular-nums truncate">
              @{selectedLayer.animationName} · {selectedLayer.stops.length} stops
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            disabled={!selectedLayer}
            onClick={() => onAddStopAtPercent(currentLayerPct)}
            className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 text-[11.5px] font-medium text-[#eef0f4] bg-[#1e212b] hover:bg-[#282c38] disabled:opacity-40 rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-[#f25c3b]" />
            <span className="sm:hidden">Stop ({currentLayerPct}%)</span>
            <span className="hidden sm:inline">Add Stop at {currentLayerPct}%</span>
          </button>
          <button
            type="button"
            disabled={!selectedLayer || !selectedStopId || selectedLayer.stops.length <= 2}
            onClick={() => {
              if (selectedStopId) onDeleteStop(selectedStopId);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-medium text-[#9ca3b4] hover:text-[#f87171] disabled:opacity-30 bg-[#171921] hover:bg-[#261c1f] rounded-md transition-colors whitespace-nowrap"
            title="Delete selected keyframe stop"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Delete</span>
          </button>
        </div>
      </div>

      {/* Tracks area */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left label column */}
        <div className="w-[96px] sm:w-[152px] shrink-0 border-r border-[#1d2028] flex flex-col">
          <div className="h-7 border-b border-[#1d2028] px-2 sm:px-3 flex items-center text-[10px] sm:text-[10.5px] font-mono text-[#6b7280] whitespace-nowrap">
            0% — 100%
          </div>
          <div className="flex-1 overflow-y-auto studio-scroll">
            {layers.map((layer) => {
              const isSelected = selectedLayer?.id === layer.id;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => onSelectLayer(layer.id)}
                  className={`w-full h-10 px-2 sm:px-3 flex items-center gap-1.5 sm:gap-2 text-left border-b border-[#181b22] transition-colors ${
                    isSelected
                      ? 'bg-[#1a1d26] text-[#f4f5f7]'
                      : 'text-[#8b92a4] hover:bg-[#151820] hover:text-[#d5d9e2]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isSelected ? 'bg-[#f25c3b]' : 'bg-[#3a3f4e]'
                    }`}
                  />
                  <span className="text-[11px] sm:text-[11.5px] font-medium truncate">{layer.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right scrubbable ruler + keyframe rows */}
        <div className="flex-1 min-w-0 flex flex-col relative px-3 sm:px-4">
          {/* Ruler */}
          <div
            ref={rulerRef}
            onPointerDown={handleRulerPointerDown}
            onPointerMove={handleRulerPointerMove}
            onPointerUp={handleRulerPointerUp}
            className="h-7 border-b border-[#1d2028] relative cursor-ew-resize touch-none"
          >
            {ticks.map((t) => (
              <div
                key={t}
                style={{ left: `${t}%` }}
                className={`absolute bottom-0 -translate-x-1/2 flex-col items-center pointer-events-none ${
                  t % 20 === 0 ? 'flex' : 'hidden sm:flex'
                }`}
              >
                <span className="text-[10px] font-mono tabular-nums text-[#6d7487] leading-none mb-1">
                  {t}%
                </span>
                <span className="w-px h-2 bg-[#2d3240]" />
              </div>
            ))}
          </div>

          {/* Tracks */}
          <div className="flex-1 overflow-y-auto studio-scroll relative">
            {/* Subtle vertical guide grid */}
            <div className="absolute inset-0 pointer-events-none">
              {ticks.map((t) => (
                <div
                  key={t}
                  style={{ left: `${t}%` }}
                  className="absolute top-0 bottom-0 w-px bg-[#181b22]"
                />
              ))}
            </div>

            {layers.map((layer) => {
              const isSelected = selectedLayer?.id === layer.id;
              return (
                <div
                  key={layer.id}
                  onDoubleClick={(e) => {
                    onSelectLayer(layer.id);
                    const pct = clientXToPercent(e.currentTarget, e.clientX);
                    onAddStopAtPercent(Math.round(pct));
                  }}
                  onClick={(e) => {
                    onSelectLayer(layer.id);
                    if (rulerRef.current) {
                      const pct = clientXToPercent(rulerRef.current, e.clientX);
                      onScrub((pct / 100) * cycleDurationMs);
                    }
                  }}
                  className={`h-10 relative border-b border-[#181b22] ${
                    isSelected ? 'bg-[#171a22]/80' : ''
                  }`}
                >
                  {/* Connecting span line between first and last stop */}
                  {layer.stops.length >= 2 && (() => {
                    const sorted = [...layer.stops].sort((a, b) => a.offset - b.offset);
                    const start = sorted[0].offset;
                    const end = sorted[sorted.length - 1].offset;
                    return (
                      <div
                        style={{ left: `${start}%`, width: `${end - start}%` }}
                        className={`absolute top-1/2 -translate-y-1/2 h-[2px] pointer-events-none ${
                          isSelected ? 'bg-[#f25c3b]/45' : 'bg-[#2e3342]'
                        }`}
                      />
                    );
                  })()}

                  {/* Draggable diamond keyframe stops */}
                  {layer.stops.map((stop) => {
                    const active = isSelected && stop.id === selectedStopId;
                    return (
                      <button
                        key={stop.id}
                        type="button"
                        onPointerDown={(e) => handleStopPointerDown(e, layer.id, stop)}
                        onPointerMove={(e) => handleStopPointerMove(e, stop.id)}
                        onPointerUp={handleStopPointerUp}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectLayer(layer.id);
                          onSelectStop(stop.id);
                        }}
                        style={{ left: `${stop.offset}%` }}
                        title={`${stop.offset}% — Drag to reposition`}
                        className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 p-2 sm:p-1.5 z-10 cursor-ew-resize touch-none group"
                      >
                        <span
                          className={`block w-3.5 h-3.5 sm:w-3 sm:h-3 rotate-45 rounded-[2px] border transition-transform ${
                            active
                              ? 'bg-[#f25c3b] border-white scale-115 shadow-[0_0_0_3px_rgba(242,92,59,0.22)]'
                              : isSelected
                              ? 'bg-[#e5e7ec] border-[#0c0d10] group-hover:bg-[#f25c3b] group-hover:scale-110'
                              : 'bg-[#6b7280] border-[#0c0d10] group-hover:bg-[#cbd5e1]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              );
            })}

            {/* Playhead vertical line */}
            <div
              style={{ left: `${playheadPct}%` }}
              className="absolute top-0 bottom-0 w-px bg-[#f25c3b] pointer-events-none z-20"
            />
          </div>

          {/* Playhead cap on ruler */}
          <div
            style={{ left: `calc(16px + (100% - 32px) * ${playheadPct / 100})` }}
            className="hidden sm:block absolute top-0 -translate-x-1/2 pointer-events-none z-30"
          >
            <div className="w-2.5 h-3 bg-[#f25c3b] rounded-b-[3px]" />
          </div>
          <div
            style={{ left: `calc(12px + (100% - 24px) * ${playheadPct / 100})` }}
            className="sm:hidden absolute top-0 -translate-x-1/2 pointer-events-none z-30"
          >
            <div className="w-2.5 h-3 bg-[#f25c3b] rounded-b-[3px]" />
          </div>
        </div>
      </div>
    </div>
  );
}

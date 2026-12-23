import { X } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: 'Space', label: 'Play / Pause animation' },
  { keys: '← / →', label: 'Step one frame back / forward' },
  { keys: 'Home', label: 'Jump to 0% start' },
  { keys: 'Ctrl / ⌘ + Z', label: 'Undo last change' },
  { keys: 'Ctrl / ⌘ + Shift + Z', label: 'Redo change' },
  { keys: 'Ctrl / ⌘ + E', label: 'Open Export GIF dialog' },
  { keys: 'Double-click track', label: 'Insert keyframe stop' },
  { keys: 'Esc', label: 'Close open dialog' },
];

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[400px] bg-[#13151a] border border-[#2a2e3a] rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[#23262f] flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-[#f4f5f7]">
            Keyboard Shortcuts
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[#8b92a4] hover:text-[#f4f5f7] hover:bg-[#1e212a]"
            aria-label="Close shortcuts"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 divide-y divide-[#1e2129]">
          {SHORTCUTS.map((item) => (
            <div key={item.keys} className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-[12.5px] text-[#c5cad6]">{item.label}</span>
              <kbd className="px-2 py-0.5 text-[11px] font-mono text-[#eef0f4] bg-[#0c0d10] border border-[#2a2e3a] rounded whitespace-nowrap">
                {item.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

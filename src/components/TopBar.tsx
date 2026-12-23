import { Check, Download } from 'lucide-react';
import { useRef } from 'react';

interface TopBarProps {
  onUploadFiles: (files: FileList) => void;
  onCopyCSS: () => void;
  copiedCSS: boolean;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onOpenShortcuts: () => void;
  onOpenExport: () => void;
  hasLayers: boolean;
}

export function TopBar({
  onUploadFiles,
  onCopyCSS,
  copiedCSS,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onOpenShortcuts,
  onOpenExport,
  hasLayers,
}: TopBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <header className="h-12 sm:h-14 shrink-0 flex items-center justify-between gap-3 sm:gap-8 px-3.5 sm:px-5 bg-[#0f1116] border-b border-[#23262f]">
      {/* Zone 1: Single wordmark */}
      <a
        href="#top"
        onClick={(e) => e.preventDefault()}
        className="font-display text-base sm:text-lg font-bold tracking-tight text-[#f4f5f7] whitespace-nowrap shrink-0"
      >
        KeyGIF
      </a>

      {/* Zone 2: Clean single-line text links */}
      <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-[#9ca3b4]">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="hover:text-[#f4f5f7] transition-colors whitespace-nowrap shrink-0"
        >
          Upload PNG
        </button>
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="hover:text-[#f4f5f7] disabled:opacity-35 transition-colors whitespace-nowrap shrink-0"
          title="Undo (Ctrl/Cmd + Z)"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className="hover:text-[#f4f5f7] disabled:opacity-35 transition-colors whitespace-nowrap shrink-0"
          title="Redo (Ctrl/Cmd + Shift + Z)"
        >
          Redo
        </button>
        <button
          type="button"
          onClick={onCopyCSS}
          className="hover:text-[#f4f5f7] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
        >
          {copiedCSS && <Check className="w-3.5 h-3.5 text-[#34d399]" />}
          {copiedCSS ? 'Copied CSS' : 'Copy CSS'}
        </button>
        <button
          type="button"
          onClick={onOpenShortcuts}
          className="hover:text-[#f4f5f7] transition-colors whitespace-nowrap shrink-0"
        >
          Shortcuts
        </button>
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="flex items-center shrink-0">
        <input
          ref={fileInputRef}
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
          onClick={onOpenExport}
          disabled={!hasLayers}
          className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-semibold text-white bg-[#f25c3b] hover:bg-[#ff6f4f] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Export GIF
        </button>
      </div>
    </header>
  );
}

# KeyGIF

A client-side studio for animating PNG images with CSS-style `@keyframes` and exporting them as crisp, transparent animated GIFs (or PNG sprite sheets) directly in your browser.

Everything runs locally in the browser—no backend server, no database, no API keys, and no external uploads. Your images never leave your device.

## Features

- **PNG & Multi-Layer Support** — Drag and drop one or more PNG images (also accepts WebP, JPG, and SVG) onto the stage or use the built-in transparent starter artwork. Reorder, hide/show, duplicate, scale, and offset each layer independently.
- **Bidirectional CSS `@keyframes` Editing** — Switch freely between the **Visual Inspector** and the **CSS Code** editor. Changes made with sliders or on the timeline update the generated CSS immediately, and editing valid `@keyframes` CSS updates the timeline and live preview in real time.
- **Interactive Timeline** — Scrub the playhead from `0%` to `100%`, drag diamond keyframe stops to re-time them, double-click a track to insert an interpolated stop, and delete stops directly.
- **Curated & Custom Presets** — Includes 12 built-in presets (Float, Bounce, Spin 360, Pulse, Swing, Wiggle, Jelly, Coin Flip, Fade Glide, Hue Cycle, Focus Pop, Stepped Sticker). Save your own custom animations to `localStorage`.
- **Stage Preview Tools** — Toggle **Onion Skin** ghost frames, center crosshair and safe-zone **Guides**, zoom levels (`Fit`, `50%`, `100%`, `150%`), and transparent checkerboard (`Dark`/`Light`), solid color, or linear gradient backgrounds.
- **Accurate Easing & Playback** — Uses a deterministic Canvas 2D renderer shared by both live preview and GIF export, supporting `linear`, `ease`, `ease-in`, `ease-out`, `ease-in-out`, custom `cubic-bezier(...)`, `steps(...)`, per-stop easing overrides, and all `animation-direction` modes (`normal`, `reverse`, `alternate`, `alternate-reverse`).
- **Client-Side GIF Export** — Powered by [`gifenc`](https://github.com/mattdesl/gifenc):
  - Configurable frame rate (`10`–`30 fps`), output scale (`0.5×`, `1×`, `1.5×`), and palette size (`32`–`256` colors).
  - Clean 1-bit transparency using `rgb565` palette allocation, adjustable alpha cutoff, and `dispose: 2` frame clearing so moving sprites never leave trails.
  - Optional matte color flattening, per-frame or shared global palette mode, loop count, and ping-pong looping.
  - Instant preview of the final encoded GIF with exact file size, dimensions, frame count, and duration before downloading.
  - One-click horizontal **PNG Sprite Sheet** export.
- **Copy CSS Snippet** — Copy the `@keyframes` block along with a ready-to-use `.animated-png` class rule.
- **Undo / Redo** — Track and revert layer and timeline edits.

## Supported CSS Properties

Inside `@keyframes` blocks, the parser supports:

- **Selectors**: `from`, `to`, percentage stops (`0%`, `50%`, `100%`, decimals), and comma-separated lists (`0%, 100%`).
- **`transform`**: `translate`, `translateX`, `translateY`, `rotate`, `scale`, `scaleX`, `scaleY`, `skew`, `skewX`, `skewY`.
- **Individual transform properties**: `translate`, `rotate`, `scale`.
- **`opacity`**: `0` to `1`.
- **`filter`**: `blur`, `brightness`, `contrast`, `saturate`, `hue-rotate`, `grayscale`.
- **`animation-timing-function`**: Per-stop easing override for the segment leading to the next keyframe.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Space` | Play / Pause animation |
| `←` / `→` | Step one frame back / forward |
| `Home` | Jump to `0%` start |
| `Ctrl / ⌘ + Z` | Undo last change |
| `Ctrl / ⌘ + Shift + Z` | Redo change |
| `Ctrl / ⌘ + E` | Open Export GIF dialog |
| Double-click track | Insert keyframe stop |
| `Esc` | Close open dialog |

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Run Locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (defaults to port `3000`).

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the static production bundle into `dist/` |
| `npm run preview` | Preview the built `dist/` bundle locally |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run clean` | Remove build artifacts (`dist`, `server.js`) |

### Deployment

Because KeyGIF is fully static, you can run `npm run build` and deploy the resulting `dist/` directory to any static host (Netlify, Vercel, GitHub Pages, Cloudflare Pages, etc.) with no environment variables or server configuration required.

## Project Structure

```text
src/
├── App.tsx                    # Main studio state, rAF playback loop, undo/redo, shortcuts
├── index.css                  # Tailwind CSS v4 theme, checkerboard utilities, range sliders
├── types/
│   ├── animation.ts           # Layer, keyframe, canvas, preset, and export types
│   └── gifenc.d.ts            # TypeScript declarations for gifenc
├── lib/
│   ├── cssKeyframes.ts        # Bidirectional CSS @keyframes parser and serializer
│   ├── easing.ts              # CSS easing evaluator (cubic-bezier, steps, named curves)
│   ├── gifExporter.ts         # GIF89a encoder (rgb565 transparency) & sprite sheet export
│   ├── presets.ts             # Built-in animation presets & localStorage helpers
│   ├── renderer.ts            # Deterministic Canvas 2D frame renderer & onion skinning
│   └── sampleAssets.ts        # Transparent starter PNG generators (offscreen canvas)
└── components/
    ├── TopBar.tsx             # Header navigation, undo/redo, copy CSS, and Export GIF action
    ├── LayerSidebar.tsx       # Layers, Presets, and Canvas tabs
    ├── StageCanvas.tsx        # Live viewport, drag-and-drop overlay, zoom, transport bar
    ├── TimelinePanel.tsx      # Scrubbable ruler and draggable keyframe diamond stops
    ├── InspectorPanel.tsx     # Visual Inspector sliders and live CSS Code editor
    ├── ExportModal.tsx        # GIF encoding settings, live output preview, and downloads
    └── ShortcutsModal.tsx     # Keyboard shortcut reference dialog
```

## Privacy & Notes

- **Zero API calls**: The only external request is loading Google Fonts (`Bricolage Grotesque`, `Plus Jakarta Sans`, `JetBrains Mono`) from `index.html`.
- **Browser storage**: Only user-saved custom presets are persisted in `localStorage` under `keygif_custom_presets_v1`.
- **GIF format limits**: GIF supports 1-bit transparency (fully transparent or opaque per pixel) and up to 256 colors per frame, with frame delays rounded to 10ms increments (minimum 20ms). Use the **Alpha cutoff** slider in Export GIF to tune semi-transparent edges.

<div align="center">
  <img src="public/logo.png" alt="Img-in Logo" width="84" height="84" />

  <h1>Img-in.</h1>

  <p>
    A fast, privacy-first, browser-based image editor for resizing, rotating, flipping, and cropping images — processed 100% locally via the HTML5 Canvas API.
  </p>

  <p>
    <a href="https://img-in.netlify.app/">
      <img src="https://img.shields.io/badge/Live%20Demo-img--in.netlify.app-2563EB?style=for-the-badge&logo=netlify&logoColor=white" alt="Live Demo" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white" alt="HTML5" />
    <img src="https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white" alt="CSS3" />
    <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript" />
    <img src="https://img.shields.io/badge/Canvas%20API-2D-4B5563?style=flat-square" alt="HTML5 Canvas 2D API" />
    <img src="https://img.shields.io/badge/Vite-8.3-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/License-MIT-16A34A?style=flat-square" alt="MIT License" />
  </p>
</div>

---

## Preview

<!-- Drop a screenshot at docs/preview.png and uncomment the line below -->
<!-- ![Img-in Application Preview](docs/preview.png) -->

> **Screenshot placeholder:** Save a screenshot of the editor at `docs/preview.png` and uncomment the image tag above to display it here.

Live application: **[https://img-in.netlify.app/](https://img-in.netlify.app/)**

---

## Key Features

- **Local Image Upload** — Upload via file picker, drag-and-drop, or clipboard paste (`Ctrl+V`). Supports `JPG`, `PNG`, `WEBP`, `GIF`, `BMP`, and `SVG` with live metadata (filename, dimensions, aspect ratio, file size, format) and validation for unsupported/corrupted files.
- **Image Resizing** — Custom pixel dimensions with aspect ratio lock/unlock, quick percentage presets (`25%`, `50%`, `75%`, `100%`, `150%`, `200%`), and collapsible standard size presets (`1920×1080`, `1280×720`, `1080×1080`, `800×600`, `640×480`) with smooth (stepped downscaling) or nearest-neighbor scaling modes.
- **Rotation & Flip** — Instant `90° Left`, `90° Right`, and `180°` rotations, horizontal and vertical flips, plus a `0°–360°` custom angle slider with automatic bounding-box expansion and configurable corner background (transparent, white, or black).
- **Interactive Cropping** — 8-handle resizable crop box with a rule-of-thirds grid, click-and-drag repositioning, aspect ratio presets (`Free`, `1:1`, `4:3`, `16:9`, `3:2`, `2:3`), and collapsible pixel coordinate inputs (`X`, `Y`, `W`, `H`).
- **Undo, Redo & History** — Snapshot-based history stack (up to 25 states) with `Ctrl+Z` / `Ctrl+Y` support and a clickable History timeline to jump directly to any previous step.
- **Reset & Before/After Compare** — Confirmation-guarded reset back to the original uploaded image, plus a draggable split comparison slider synced across zoom and pan states.
- **Viewport Controls** — Cursor-centered mouse wheel zoom, zoom toolbar (`Fit`, `100%`, zoom in/out), and `Space + Drag` (or middle-mouse drag) panning.
- **Export & Download** — Export as `PNG`, `JPG`, or `WEBP` with quality slider (for `JPG`/`WEBP`), real-time estimated file size, automatic filename extension handling, and one-click copy to clipboard.
- **100% Client-Side** — No backend, no uploads to external servers; all editing happens directly in the browser.

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+Z` / `Cmd+Z` | Undo last change |
| `Ctrl+Y` / `Ctrl+Shift+Z` | Redo change |
| `Ctrl+S` / `Cmd+S` | Open Download modal |
| `Ctrl+O` / `Cmd+O` | Choose image |
| `Ctrl+V` / `Cmd+V` | Paste image from clipboard |
| `Escape` | Cancel crop / exit compare / close modal |
| `Mouse Wheel` | Zoom in / out |
| `Space + Drag` | Pan canvas |

---

## Getting Started

### Prerequisites

- **Node.js** v18+
- **npm**

### Local Development

```bash
# Clone the repository
git clone https://github.com/decodeansh/Img-in.git
cd Img-in

# Install dependencies
npm install

# Start the Vite development server (http://localhost:3000)
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the local Vite dev server on port `3000` |
| `npm run build` | Builds the production bundle into `dist/` |
| `npm run preview` | Previews the production build locally |
| `npm test` | Runs the unit, history, workflow, and DOM integrity tests via `node --test` |

---

## Project Structure

```text
Img-in/
├── index.html                  # Application markup and modals
├── package.json                # Project metadata, scripts, and devDependencies
├── vite.config.js              # Vite server and build configuration
├── LICENSE                     # MIT License
├── README.md                   # Documentation
├── public/
│   ├── favicon.svg             # SVG favicon
│   └── logo.png                # Application logo
├── src/
│   ├── main.js                 # App bootstrap, event wiring, keyboard shortcuts
│   ├── style.css               # Minimal light-theme design system and layout
│   ├── modules/
│   │   ├── imageManager.js     # Core canvas state, file loading, zoom & pan
│   │   ├── resize.js           # Pixel resizing, aspect lock, presets, scaling
│   │   ├── rotate.js           # Orthogonal/custom rotation and flip transforms
│   │   ├── crop.js             # Interactive 8-handle crop overlay and execution
│   │   ├── compare.js          # Before/after split comparison slider
│   │   ├── history.js          # Snapshot-based undo/redo history stack
│   │   ├── export.js           # PNG/JPG/WEBP export, quality, size estimate, clipboard
│   │   └── toast.js            # Toast notification manager
│   └── utils/
│       └── helpers.js          # Formatting, clamping, and rotation bounding-box math
└── test/
    ├── dom_integrity.test.js   # Verifies JS DOM IDs and built assets
    ├── history.test.js         # Undo/redo stack tests
    ├── unit.test.js            # Helper and geometry math tests
    └── workflow.test.js        # Multi-step transformation workflow tests
```

---

## License

Licensed under the [MIT License](LICENSE).

## Author

**Ansh Kumar** — [@decodeansh](https://github.com/decodeansh)

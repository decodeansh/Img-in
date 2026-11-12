# Img-in. – Simple Image Editor

A clean, fast, browser-based image editing tool built with **HTML5 Canvas**, **Vanilla JavaScript**, and **CSS3**.

Designed as a straightforward web application for essential image transformations: **Resizing**, **Rotation**, and **Cropping**. All processing takes place locally in your browser.

*(Developed as a college mini-project for Digital Image Processing).*

---

## ✨ Features

### 1. Image Upload
- **Drag-and-Drop Dropzone**: Drag and drop any image into the workspace.
- **File Picker**: Open images directly from your computer.
- **Clipboard Paste (`Ctrl + V`)**: Paste images directly from the system clipboard.
- **Supported Formats**: `JPG`, `PNG`, `WEBP`, `BMP`, and `GIF`.
- **Live Image Details**: Displays file name, dimensions, aspect ratio, and file size.

### 2. Image Resizing
- **Custom Dimensions**: Resize by entering custom width and height in pixels.
- **Maintain Aspect Ratio**: Toggle aspect ratio lock to automatically adjust the opposite dimension.
- **Quick Resize Presets**: One-click scaling presets: `25%`, `50%`, `75%`, `100%`, `150%`, and `200%`.
- **Standard Presets**: Presets for Full HD (`1920×1080`), HD (`1280×720`), Square (`1080×1080`), and more.
- **Quality Resampling**: Smooth (Bicubic/Bilinear with stepped downscaling) or Nearest Neighbor (pixelated).

### 3. Image Rotation & Flip
- **Quick Rotate**: Instant 90° Left, 90° Right, and 180° rotations.
- **Flip**: Flip horizontally or vertically.
- **Custom Angle Slider**: Continuous 0° to 360° rotation with numeric input.
- **Automatic Boundary Sizing**: Canvas dynamically expands so rotated corners are never clipped.
- **Corner Background**: Choose between transparent, white, or black background for rotated corners.

### 4. Interactive Cropping
- **Interactive Crop Box**: Drag and resize the crop selection with 8 bounding handles.
- **Aspect Ratio Presets**: `Free`, `1:1 Square`, `4:3`, `16:9`, `3:2`, and `2:3`.
- **Composition Grid**: Rule of thirds overlay grid.
- **Precision Inputs**: Manually specify exact X, Y, Width, and Height coordinates.

### 5. History & Undo / Redo
- **Undo (`Ctrl + Z`) & Redo (`Ctrl + Y`)**: Easily step backward or forward through any edits.
- **History List**: Review applied actions and jump back to any previous state.
- **Reset Image**: Return to the original uploaded image with a confirmation prompt.

### 6. Before / After Comparison
- **Compare Slider**: Click "Compare" to drag an interactive divider across the canvas to inspect edits against the original image.

### 7. Download & Export
- **Formats**: Save as `PNG` (lossless), `JPG` (compressed), or `WEBP`.
- **Quality Control**: Slider to adjust output quality for JPG and WEBP.
- **Estimated File Size**: Real-time file size calculation before downloading.
- **Copy to Clipboard**: Quick-copy the edited image directly to your clipboard.

---

## 🛠️ Technologies Used

- **HTML5 & Canvas 2D API** (`CanvasRenderingContext2D`)
- **Vanilla JavaScript (ES Modules)**
- **CSS3** (Clean, minimal light theme)
- **Vite** (Local development and production bundling)

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm

### Installation
```bash
npm install
```

### Running Locally
```bash
npm run dev
```
Open **[http://localhost:5173/](http://localhost:5173/)** in your browser.

### Running Tests
```bash
npm test
```

### Production Build
```bash
npm run build
```
Builds the static files into the `dist/` directory, ready to deploy to Netlify, Vercel, or GitHub Pages.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + Z` / `Cmd + Z` | Undo |
| `Ctrl + Y` / `Ctrl + Shift + Z` | Redo |
| `Ctrl + S` / `Cmd + S` | Open Download modal |
| `Ctrl + O` / `Cmd + O` | Choose Image |
| `Ctrl + V` / `Cmd + V` | Paste Image from Clipboard |
| `Escape` | Cancel active crop or close dialog |
| `Mouse Wheel` | Zoom in / Zoom out |
| `Space + Drag` | Pan canvas |

---

## 📄 License
MIT License. Created for educational coursework and personal image editing.

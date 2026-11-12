/**
 * Crop Module
 * Fully interactive cropping tool with 8 resize handles, aspect ratio presets,
 * Rule of Thirds grid, screen-to-image coordinate mapping, and precision controls.
 */

import { clamp, formatAspectRatio } from '../utils/helpers.js';
import { toast } from './toast.js';

export class CropModule {
  constructor(imageManager) {
    this.imgMgr = imageManager;
    this.isActive = false;

    // Crop box in Image Coordinates (integers)
    this.cropRect = {
      x: 0,
      y: 0,
      width: 0,
      height: 0
    };

    // Aspect ratio constraints: null (Free), 1 (1:1), 4/3, 16/9, 3/2
    this.aspectRatioConstraint = null;

    // Interaction state
    this.interactionType = null; // 'drag', 'resize-nw', 'resize-se', etc., 'create'
    this.dragStart = { x: 0, y: 0 };
    this.initialRect = { ...this.cropRect };

    // Overlay DOM elements
    this.container = null;
    this.overlay = null;
    this.cropBoxEl = null;
    this.dimBadgeEl = null;

    // Control elements in sidebar
    this.startCropBtn = null;
    this.applyCropBtn = null;
    this.cancelCropBtn = null;
    this.resetCropBtn = null;
    this.aspectRatioBtns = [];
    this.coordInputs = {};
  }

  init(elements) {
    this.container = document.getElementById(elements.containerId);
    this.startCropBtn = elements.startCropBtn;
    this.applyCropBtn = elements.applyCropBtn;
    this.cancelCropBtn = elements.cancelCropBtn;
    this.resetCropBtn = elements.resetCropBtn;
    this.aspectRatioBtns = elements.aspectRatioBtns || [];
    this.coordInputs = elements.coordInputs || {};

    this.createOverlayDOM();
    this.bindEvents();
  }

  createOverlayDOM() {
    if (this.overlay) return;

    this.overlay = document.createElement('div');
    this.overlay.className = 'crop-overlay hidden';

    this.overlay.innerHTML = `
      <div class="crop-backdrop-top"></div>
      <div class="crop-backdrop-bottom"></div>
      <div class="crop-backdrop-left"></div>
      <div class="crop-backdrop-right"></div>
      
      <div class="crop-box">
        <!-- Rule of thirds grid -->
        <div class="crop-grid">
          <div class="crop-grid-line crop-grid-h1"></div>
          <div class="crop-grid-line crop-grid-h2"></div>
          <div class="crop-grid-line crop-grid-v1"></div>
          <div class="crop-grid-line crop-grid-v2"></div>
        </div>

        <!-- Dimension info tag -->
        <div class="crop-dimension-badge">0 × 0</div>

        <!-- 8 Resize handles -->
        <div class="crop-handle handle-nw" data-handle="nw"></div>
        <div class="crop-handle handle-n" data-handle="n"></div>
        <div class="crop-handle handle-ne" data-handle="ne"></div>
        <div class="crop-handle handle-e" data-handle="e"></div>
        <div class="crop-handle handle-se" data-handle="se"></div>
        <div class="crop-handle handle-s" data-handle="s"></div>
        <div class="crop-handle handle-sw" data-handle="sw"></div>
        <div class="crop-handle handle-w" data-handle="w"></div>
      </div>
    `;

    this.cropBoxEl = this.overlay.querySelector('.crop-box');
    this.dimBadgeEl = this.overlay.querySelector('.crop-dimension-badge');

    this.container.appendChild(this.overlay);
  }

  bindEvents() {
    // Sync with ImageManager transform & size changes
    this.imgMgr.subscribe((event) => {
      if (['transformUpdated', 'zoomChanged'].includes(event) && this.isActive) {
        this.renderOverlayBox();
      }
      if (['imageLoaded', 'imageReset', 'imageTransformed', 'imageRestored'].includes(event)) {
        if (this.isActive) {
          this.cancel();
        }
      }
    });

    // Start Cropping Button
    if (this.startCropBtn) {
      this.startCropBtn.addEventListener('click', () => {
        if (this.isActive) {
          this.cancel();
        } else {
          this.start();
        }
      });
    }

    // Apply Crop Button
    if (this.applyCropBtn) {
      this.applyCropBtn.addEventListener('click', () => {
        this.apply();
      });
    }

    // Cancel Crop Button
    if (this.cancelCropBtn) {
      this.cancelCropBtn.addEventListener('click', () => {
        this.cancel();
      });
    }

    // Reset Selection
    if (this.resetCropBtn) {
      this.resetCropBtn.addEventListener('click', () => {
        this.resetToDefaultCrop();
      });
    }

    // Aspect Ratio Preset buttons
    this.aspectRatioBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.aspectRatioBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const ratio = btn.dataset.ratio;
        if (!ratio || ratio === 'free') {
          this.aspectRatioConstraint = null;
        } else {
          const [rw, rh] = ratio.split(':').map(Number);
          this.aspectRatioConstraint = rw / rh;
        }

        if (this.isActive) {
          this.adjustCropBoxToAspectRatio();
          this.renderOverlayBox();
          this.updateSidebarInputs();
        }
      });
    });

    // Precision coordinate inputs
    const inputKeys = ['x', 'y', 'width', 'height'];
    inputKeys.forEach(key => {
      const input = this.coordInputs[key];
      if (input) {
        input.addEventListener('change', () => {
          if (!this.isActive) return;
          const val = parseInt(input.value, 10);
          if (isNaN(val)) return;

          const canvas = this.imgMgr.getCanvas();
          if (key === 'x') this.cropRect.x = clamp(val, 0, canvas.width - this.cropRect.width);
          if (key === 'y') this.cropRect.y = clamp(val, 0, canvas.height - this.cropRect.height);
          if (key === 'width') {
            const maxW = canvas.width - this.cropRect.x;
            this.cropRect.width = clamp(val, 10, maxW);
            if (this.aspectRatioConstraint) {
              this.cropRect.height = clamp(Math.round(this.cropRect.width / this.aspectRatioConstraint), 10, canvas.height - this.cropRect.y);
            }
          }
          if (key === 'height') {
            const maxH = canvas.height - this.cropRect.y;
            this.cropRect.height = clamp(val, 10, maxH);
            if (this.aspectRatioConstraint) {
              this.cropRect.width = clamp(Math.round(this.cropRect.height * this.aspectRatioConstraint), 10, canvas.width - this.cropRect.x);
            }
          }

          this.renderOverlayBox();
          this.updateSidebarInputs();
        });
      }
    });

    // Interactive mouse / touch events on overlay
    this.overlay.addEventListener('mousedown', (e) => this.onMouseDown(e));
    window.addEventListener('mousemove', (e) => this.onMouseMove(e));
    window.addEventListener('mouseup', () => this.onMouseUp());
  }

  start() {
    if (!this.imgMgr.hasImage()) {
      toast.warning('Please upload an image first.');
      return;
    }

    this.isActive = true;
    this.overlay.classList.remove('hidden');

    if (this.startCropBtn) {
      this.startCropBtn.classList.add('active');
      this.startCropBtn.textContent = 'Cropping Active';
    }

    this.resetToDefaultCrop();
    toast.info('Crop mode active. Drag handles or draw an area to crop.');
  }

  cancel() {
    this.isActive = false;
    this.interactionType = null;
    this.overlay.classList.add('hidden');

    if (this.startCropBtn) {
      this.startCropBtn.classList.remove('active');
      this.startCropBtn.textContent = 'Enter Crop Mode';
    }
  }

  resetToDefaultCrop() {
    const canvas = this.imgMgr.getCanvas();
    const margin = 0.1; // 10% margin initially
    const w = Math.round(canvas.width * (1 - margin * 2));
    const h = Math.round(canvas.height * (1 - margin * 2));

    this.cropRect = {
      x: Math.round(canvas.width * margin),
      y: Math.round(canvas.height * margin),
      width: w,
      height: h
    };

    if (this.aspectRatioConstraint) {
      this.adjustCropBoxToAspectRatio();
    }

    this.renderOverlayBox();
    this.updateSidebarInputs();
  }

  adjustCropBoxToAspectRatio() {
    if (!this.aspectRatioConstraint) return;

    const canvas = this.imgMgr.getCanvas();
    const ratio = this.aspectRatioConstraint;
    let newW = this.cropRect.width;
    let newH = Math.round(newW / ratio);

    if (newH > canvas.height - this.cropRect.y || newH > canvas.height) {
      newH = canvas.height - this.cropRect.y;
      newW = Math.round(newH * ratio);
    }

    this.cropRect.width = Math.max(20, Math.min(newW, canvas.width - this.cropRect.x));
    this.cropRect.height = Math.max(20, Math.min(newH, canvas.height - this.cropRect.y));
  }

  /**
   * Convert Screen Coordinates to Image Coordinates
   */
  screenToImage(clientX, clientY) {
    const rect = this.container.getBoundingClientRect();
    const screenX = clientX - rect.left;
    const screenY = clientY - rect.top;

    const imgX = (screenX - this.imgMgr.panX) / this.imgMgr.zoom;
    const imgY = (screenY - this.imgMgr.panY) / this.imgMgr.zoom;

    return { x: imgX, y: imgY };
  }

  /**
   * Convert Image Coordinates to Screen Coordinates
   */
  imageToScreen(imgX, imgY) {
    return {
      x: this.imgMgr.panX + imgX * this.imgMgr.zoom,
      y: this.imgMgr.panY + imgY * this.imgMgr.zoom
    };
  }

  onMouseDown(e) {
    if (!this.isActive) return;
    e.preventDefault();

    const handle = e.target.closest('[data-handle]');
    const insideBox = e.target.closest('.crop-box');
    const imgCoords = this.screenToImage(e.clientX, e.clientY);

    this.dragStart = { ...imgCoords };
    this.initialRect = { ...this.cropRect };

    if (handle) {
      this.interactionType = 'resize-' + handle.dataset.handle;
    } else if (insideBox) {
      this.interactionType = 'drag';
    } else {
      // Clicked outside: start new crop rectangle
      const canvas = this.imgMgr.getCanvas();
      const clampedX = clamp(Math.round(imgCoords.x), 0, canvas.width);
      const clampedY = clamp(Math.round(imgCoords.y), 0, canvas.height);

      this.interactionType = 'create';
      this.cropRect = {
        x: clampedX,
        y: clampedY,
        width: 1,
        height: 1
      };
      this.initialRect = { ...this.cropRect };
      this.renderOverlayBox();
    }
  }

  onMouseMove(e) {
    if (!this.isActive || !this.interactionType) return;
    e.preventDefault();

    const imgCoords = this.screenToImage(e.clientX, e.clientY);
    const dx = imgCoords.x - this.dragStart.x;
    const dy = imgCoords.y - this.dragStart.y;
    const canvas = this.imgMgr.getCanvas();

    if (this.interactionType === 'drag') {
      const newX = clamp(Math.round(this.initialRect.x + dx), 0, canvas.width - this.initialRect.width);
      const newY = clamp(Math.round(this.initialRect.y + dy), 0, canvas.height - this.initialRect.height);
      this.cropRect.x = newX;
      this.cropRect.y = newY;
    } else if (this.interactionType === 'create') {
      const startX = this.dragStart.x;
      const startY = this.dragStart.y;

      let curX = clamp(imgCoords.x, 0, canvas.width);
      let curY = clamp(imgCoords.y, 0, canvas.height);

      let x = Math.min(startX, curX);
      let y = Math.min(startY, curY);
      let w = Math.abs(curX - startX);
      let h = Math.abs(curY - startY);

      if (this.aspectRatioConstraint) {
        const ratio = this.aspectRatioConstraint;
        h = w / ratio;
      }

      this.cropRect = {
        x: Math.round(clamp(x, 0, canvas.width - 20)),
        y: Math.round(clamp(y, 0, canvas.height - 20)),
        width: Math.round(Math.max(20, w)),
        height: Math.round(Math.max(20, h))
      };
    } else if (this.interactionType.startsWith('resize-')) {
      const handle = this.interactionType.replace('resize-', '');
      this.handleResizeDrag(handle, dx, dy, canvas);
    }

    this.renderOverlayBox();
    this.updateSidebarInputs();
  }

  handleResizeDrag(handle, dx, dy, canvas) {
    let { x, y, width, height } = { ...this.initialRect };
    const minSize = 20;

    // Handle directional deltas
    if (handle.includes('e')) {
      width = Math.max(minSize, Math.min(this.initialRect.width + dx, canvas.width - x));
    }
    if (handle.includes('s')) {
      height = Math.max(minSize, Math.min(this.initialRect.height + dy, canvas.height - y));
    }
    if (handle.includes('w')) {
      const maxW = this.initialRect.x + this.initialRect.width;
      const proposedW = this.initialRect.width - dx;
      if (proposedW >= minSize && this.initialRect.x + dx >= 0) {
        width = proposedW;
        x = this.initialRect.x + dx;
      }
    }
    if (handle.includes('n')) {
      const proposedH = this.initialRect.height - dy;
      if (proposedH >= minSize && this.initialRect.y + dy >= 0) {
        height = proposedH;
        y = this.initialRect.y + dy;
      }
    }

    // Maintain aspect ratio if set
    if (this.aspectRatioConstraint) {
      const ratio = this.aspectRatioConstraint;
      if (handle === 'e' || handle === 'w') {
        height = Math.round(width / ratio);
      } else if (handle === 'n' || handle === 's') {
        width = Math.round(height * ratio);
      } else {
        // Corner handles
        height = Math.round(width / ratio);
      }

      // Check bounds
      if (x + width > canvas.width) {
        width = canvas.width - x;
        height = Math.round(width / ratio);
      }
      if (y + height > canvas.height) {
        height = canvas.height - y;
        width = Math.round(height * ratio);
      }
    }

    this.cropRect = {
      x: Math.round(x),
      y: Math.round(y),
      width: Math.round(width),
      height: Math.round(height)
    };
  }

  onMouseUp() {
    this.interactionType = null;
  }

  /**
   * Render the crop box and dark backdrops in viewport coordinates
   */
  renderOverlayBox() {
    if (!this.isActive || !this.cropBoxEl) return;

    const screenTopLeft = this.imageToScreen(this.cropRect.x, this.cropRect.y);
    const screenWidth = this.cropRect.width * this.imgMgr.zoom;
    const screenHeight = this.cropRect.height * this.imgMgr.zoom;

    // Position crop box
    this.cropBoxEl.style.left = `${screenTopLeft.x}px`;
    this.cropBoxEl.style.top = `${screenTopLeft.y}px`;
    this.cropBoxEl.style.width = `${screenWidth}px`;
    this.cropBoxEl.style.height = `${screenHeight}px`;

    // Position backdrops around crop box
    const topBackdrop = this.overlay.querySelector('.crop-backdrop-top');
    const bottomBackdrop = this.overlay.querySelector('.crop-backdrop-bottom');
    const leftBackdrop = this.overlay.querySelector('.crop-backdrop-left');
    const rightBackdrop = this.overlay.querySelector('.crop-backdrop-right');

    if (topBackdrop) {
      topBackdrop.style.top = '0px';
      topBackdrop.style.left = '0px';
      topBackdrop.style.width = '100%';
      topBackdrop.style.height = `${Math.max(0, screenTopLeft.y)}px`;
    }

    if (bottomBackdrop) {
      const bottomY = screenTopLeft.y + screenHeight;
      bottomBackdrop.style.top = `${bottomY}px`;
      bottomBackdrop.style.left = '0px';
      bottomBackdrop.style.width = '100%';
      bottomBackdrop.style.height = `calc(100% - ${bottomY}px)`;
    }

    if (leftBackdrop) {
      leftBackdrop.style.top = `${screenTopLeft.y}px`;
      leftBackdrop.style.left = '0px';
      leftBackdrop.style.width = `${Math.max(0, screenTopLeft.x)}px`;
      leftBackdrop.style.height = `${screenHeight}px`;
    }

    if (rightBackdrop) {
      const rightX = screenTopLeft.x + screenWidth;
      rightBackdrop.style.top = `${screenTopLeft.y}px`;
      rightBackdrop.style.left = `${rightX}px`;
      rightBackdrop.style.width = `calc(100% - ${rightX}px)`;
      rightBackdrop.style.height = `${screenHeight}px`;
    }

    // Update dimension badge
    if (this.dimBadgeEl) {
      const ratioStr = formatAspectRatio(this.cropRect.width, this.cropRect.height);
      this.dimBadgeEl.textContent = `${this.cropRect.width} × ${this.cropRect.height} px (${ratioStr})`;
    }
  }

  updateSidebarInputs() {
    if (this.coordInputs.x) this.coordInputs.x.value = this.cropRect.x;
    if (this.coordInputs.y) this.coordInputs.y.value = this.cropRect.y;
    if (this.coordInputs.width) this.coordInputs.width.value = this.cropRect.width;
    if (this.coordInputs.height) this.coordInputs.height.value = this.cropRect.height;
  }

  apply() {
    if (!this.isActive) return;

    const sourceCanvas = this.imgMgr.getCanvas();
    const clampedX = Math.max(0, Math.min(this.cropRect.x, sourceCanvas.width - 1));
    const clampedY = Math.max(0, Math.min(this.cropRect.y, sourceCanvas.height - 1));
    const clampedW = Math.max(1, Math.min(this.cropRect.width, sourceCanvas.width - clampedX));
    const clampedH = Math.max(1, Math.min(this.cropRect.height, sourceCanvas.height - clampedY));

    if (clampedW <= 0 || clampedH <= 0) {
      toast.error('Crop selection area is empty.');
      return;
    }

    const result = document.createElement('canvas');
    result.width = clampedW;
    result.height = clampedH;

    const ctx = result.getContext('2d');
    ctx.drawImage(sourceCanvas, clampedX, clampedY, clampedW, clampedH, 0, 0, clampedW, clampedH);

    this.cancel();
    this.imgMgr.commitTransformation(result, `Crop to ${clampedW} × ${clampedH}`);
    toast.success(`Cropped to ${clampedW} × ${clampedH} px.`);
  }
}


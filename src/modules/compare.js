/**
 * Compare Module (Before & After Preview)
 * Features an interactive split comparison slider and a "Hold to Compare" peek mode.
 */

import { toast } from './toast.js';

export class CompareModule {
  constructor(imageManager) {
    this.imgMgr = imageManager;
    this.isActive = false;
    this.sliderPosition = 0.5; // 0.0 to 1.0 (50% center)
    this.isDragging = false;

    this.container = null;
    this.overlay = null;
    this.sliderDivider = null;
    this.originalCanvasLayer = null;
    this.toggleBtn = null;
    this.holdBtn = null;
  }

  init(elements) {
    this.container = document.getElementById(elements.containerId);
    this.toggleBtn = elements.toggleBtn;
    this.holdBtn = elements.holdBtn;

    this.createDOM();
    this.bindEvents();
  }

  createDOM() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'compare-overlay hidden';

    this.overlay.innerHTML = `
      <canvas class="compare-original-canvas"></canvas>
      <div class="compare-slider-divider">
        <div class="compare-slider-line"></div>
        <div class="compare-slider-handle">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        </div>
      </div>
      <div class="compare-badge compare-badge-before">Original</div>
      <div class="compare-badge compare-badge-after">Edited</div>
    `;

    this.originalCanvasLayer = this.overlay.querySelector('.compare-original-canvas');
    this.sliderDivider = this.overlay.querySelector('.compare-slider-divider');

    this.container.appendChild(this.overlay);
  }

  bindEvents() {
    // Toggle Split Slider Mode
    if (this.toggleBtn) {
      this.toggleBtn.addEventListener('click', () => {
        if (this.isActive) {
          this.stop();
        } else {
          this.start();
        }
      });
    }

    // Hold to Compare Button
    if (this.holdBtn) {
      const showOriginal = () => {
        if (!this.imgMgr.hasImage()) return;
        const mainCanvas = this.imgMgr.getCanvas();
        const origCanvas = this.imgMgr.getOriginalCanvas();
        
        // Store current in temp attribute
        this._savedMainCanvasData = mainCanvas.toDataURL();
        const ctx = mainCanvas.getContext('2d');
        mainCanvas.width = origCanvas.width;
        mainCanvas.height = origCanvas.height;
        ctx.drawImage(origCanvas, 0, 0);
        this.imgMgr.updateCanvasTransform();
        this.holdBtn.classList.add('holding');
      };

      const restoreEdited = () => {
        if (!this._savedMainCanvasData) return;
        const mainCanvas = this.imgMgr.getCanvas();
        const img = new Image();
        img.onload = () => {
          mainCanvas.width = img.width;
          mainCanvas.height = img.height;
          const ctx = mainCanvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          this.imgMgr.updateCanvasTransform();
          this._savedMainCanvasData = null;
        };
        img.src = this._savedMainCanvasData;
        this.holdBtn.classList.remove('holding');
      };

      this.holdBtn.addEventListener('mousedown', showOriginal);
      this.holdBtn.addEventListener('mouseup', restoreEdited);
      this.holdBtn.addEventListener('mouseleave', restoreEdited);
      this.holdBtn.addEventListener('touchstart', showOriginal);
      this.holdBtn.addEventListener('touchend', restoreEdited);
    }

    // Dragging slider divider
    this.sliderDivider.addEventListener('mousedown', (e) => {
      this.isDragging = true;
      e.preventDefault();
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isActive || !this.isDragging) return;
      this.updateSliderFromPointer(e.clientX);
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    // Touch events for mobile
    this.sliderDivider.addEventListener('touchstart', (e) => {
      this.isDragging = true;
    });
    window.addEventListener('touchmove', (e) => {
      if (!this.isActive || !this.isDragging || !e.touches[0]) return;
      this.updateSliderFromPointer(e.touches[0].clientX);
    });
    window.addEventListener('touchend', () => {
      this.isDragging = false;
    });

    // Sync transforms
    this.imgMgr.subscribe((event) => {
      if (this.isActive && ['transformUpdated', 'zoomChanged'].includes(event)) {
        this.syncCanvasPosition();
      }
      if (['imageLoaded', 'imageReset'].includes(event) && this.isActive) {
        this.stop();
      }
    });
  }

  start() {
    if (!this.imgMgr.hasImage()) {
      toast.warning('Please upload an image first.');
      return;
    }

    this.isActive = true;
    this.sliderPosition = 0.5;
    this.overlay.classList.remove('hidden');

    if (this.toggleBtn) {
      this.toggleBtn.classList.add('active');
    }

    this.renderOriginalSnapshot();
    this.syncCanvasPosition();
    this.updateClipAndSlider();

    toast.info('Split comparison active. Drag the slider to compare.');
  }

  stop() {
    this.isActive = false;
    this.overlay.classList.add('hidden');
    if (this.toggleBtn) {
      this.toggleBtn.classList.remove('active');
    }
  }

  renderOriginalSnapshot() {
    const orig = this.imgMgr.getOriginalCanvas();
    const main = this.imgMgr.getCanvas();
    this.originalCanvasLayer.width = main.width;
    this.originalCanvasLayer.height = main.height;
    const ctx = this.originalCanvasLayer.getContext('2d');
    ctx.clearRect(0, 0, main.width, main.height);
    ctx.drawImage(orig, 0, 0, main.width, main.height);
  }

  syncCanvasPosition() {
    if (!this.isActive) return;
    this.originalCanvasLayer.style.transformOrigin = '0 0';
    this.originalCanvasLayer.style.transform = `translate(${this.imgMgr.panX}px, ${this.imgMgr.panY}px) scale(${this.imgMgr.zoom})`;
    this.updateClipAndSlider();
  }

  updateSliderFromPointer(clientX) {
    const rect = this.container.getBoundingClientRect();
    const relativeX = clientX - rect.left;
    this.sliderPosition = Math.max(0.02, Math.min(0.98, relativeX / rect.width));
    this.updateClipAndSlider();
  }

  updateClipAndSlider() {
    const percent = this.sliderPosition * 100;
    this.sliderDivider.style.left = `${percent}%`;

    // Map screen slider divider position to canvas coordinate space
    const contWidth = this.container.clientWidth;
    const screenX = contWidth * this.sliderPosition;
    const canvasScreenW = this.imgMgr.canvas.width * this.imgMgr.zoom;

    let canvasPercent = 50;
    if (canvasScreenW > 0) {
      canvasPercent = Math.max(0, Math.min(100, ((screenX - this.imgMgr.panX) / canvasScreenW) * 100));
    }

    // Clip the original layer to show only left of the slider
    this.originalCanvasLayer.style.clipPath = `polygon(0 0, ${canvasPercent}% 0, ${canvasPercent}% 100%, 0 100%)`;
  }
}


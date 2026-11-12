/**
 * Image Manager Module
 * Manages the core image state, HTML5 canvas, metadata, zoom, and panning.
 */

import { formatBytes, formatAspectRatio } from '../utils/helpers.js';
import { HistoryManager } from './history.js';
import { toast } from './toast.js';

export class ImageManager {
  constructor(canvasContainerId, mainCanvasId) {
    this.container = document.getElementById(canvasContainerId);
    this.canvas = document.getElementById(mainCanvasId);
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });

    // Original image copy for Before/After & Reset
    this.originalCanvas = document.createElement('canvas');
    this.originalCtx = this.originalCanvas.getContext('2d');

    // Metadata
    this.meta = {
      name: '',
      size: 0,
      width: 0,
      height: 0,
      type: '',
      aspectRatio: ''
    };

    // Zoom & Pan state
    this.zoom = 1.0;
    this.minZoom = 0.05;
    this.maxZoom = 10.0;
    this.panX = 0;
    this.panY = 0;
    this.isPanning = false;
    this.startPanX = 0;
    this.startPanY = 0;

    // History
    this.history = new HistoryManager();

    // Event listeners
    this.listeners = new Set();

    this.initViewportControls();
  }

  /**
   * Subscribe to image state changes
   */
  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notify(event, data) {
    for (const listener of this.listeners) {
      try {
        listener(event, data);
      } catch (err) {
        console.error('ImageManager listener error:', err);
      }
    }
  }

  hasImage() {
    return this.meta.width > 0 && this.meta.height > 0;
  }

  getCanvas() {
    return this.canvas;
  }

  getOriginalCanvas() {
    return this.originalCanvas;
  }

  getMetadata() {
    return { ...this.meta };
  }

  /**
   * Load image from a File object (Picker or Drag & Drop)
   */
  async loadFromFile(file) {
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/svg+xml'];
    if (!validTypes.includes(file.type) && !file.name.match(/\.(jpe?g|png|webp|gif|bmp|svg)$/i)) {
      toast.error('Unsupported file format. Please upload JPG, PNG, WEBP, or BMP.');
      return false;
    }

    if (file.size > 50 * 1024 * 1024) {
      toast.warning('Large image detected (>50MB). Processing may take a few moments.');
    }

    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          this.applyNewImage(img, {
            name: file.name,
            size: file.size,
            type: file.type || 'image/png'
          });
          toast.success(`Image "${file.name}" loaded successfully.`);
          resolve(true);
        };
        img.onerror = () => {
          toast.error('Failed to parse image file. File may be corrupted.');
          resolve(false);
        };
        img.src = e.target.result;
      };
      reader.onerror = () => {
        toast.error('Error reading the selected file.');
        resolve(false);
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Load image from a canvas element (e.g. sample images)
   */
  loadFromCanvas(sourceCanvas, name = 'sample-image.png', type = 'image/png') {
    const sizeEstimate = Math.round((sourceCanvas.width * sourceCanvas.height * 4) * 0.4);
    this.applyNewImage(sourceCanvas, {
      name,
      size: sizeEstimate,
      type
    });
    toast.success(`Loaded "${name}".`);
  }

  /**
   * Apply a newly uploaded or generated image source
   */
  applyNewImage(source, fileMeta) {
    const width = source.naturalWidth || source.width;
    const height = source.naturalHeight || source.height;

    // Set up original backup
    this.originalCanvas.width = width;
    this.originalCanvas.height = height;
    this.originalCtx.clearRect(0, 0, width, height);
    this.originalCtx.drawImage(source, 0, 0);

    // Set up active canvas
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx.clearRect(0, 0, width, height);
    this.ctx.drawImage(source, 0, 0);

    // Update metadata
    this.meta = {
      name: fileMeta.name,
      size: fileMeta.size,
      width,
      height,
      type: fileMeta.type,
      aspectRatio: formatAspectRatio(width, height)
    };

    // Reset history
    this.history.reset(this.canvas, 'Initial Upload');

    // Fit canvas to viewport
    this.fitToScreen();

    this.notify('imageLoaded', this.meta);
  }

  /**
   * Update canvas content from an external source or transformation step
   */
  commitTransformation(transformedCanvas, actionName) {
    if (!transformedCanvas) return;

    this.canvas.width = transformedCanvas.width;
    this.canvas.height = transformedCanvas.height;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.drawImage(transformedCanvas, 0, 0);

    // Update dimensions metadata
    this.meta.width = this.canvas.width;
    this.meta.height = this.canvas.height;
    this.meta.aspectRatio = formatAspectRatio(this.meta.width, this.meta.height);

    // Save to history
    this.history.push(this.canvas, actionName);

    // Re-adjust view if size changed dramatically
    this.updateCanvasTransform();

    this.notify('imageTransformed', { action: actionName, meta: this.meta });
  }

  /**
   * Set canvas directly without adding to history (used by Undo/Redo)
   */
  restoreCanvasState(savedCanvas) {
    if (!savedCanvas) return;

    this.canvas.width = savedCanvas.width;
    this.canvas.height = savedCanvas.height;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.drawImage(savedCanvas, 0, 0);

    this.meta.width = this.canvas.width;
    this.meta.height = this.canvas.height;
    this.meta.aspectRatio = formatAspectRatio(this.meta.width, this.meta.height);

    this.updateCanvasTransform();
    this.notify('imageRestored', this.meta);
  }

  /**
   * Reset to the original uploaded image
   */
  resetToOriginal() {
    if (!this.hasImage()) return;

    this.canvas.width = this.originalCanvas.width;
    this.canvas.height = this.originalCanvas.height;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.drawImage(this.originalCanvas, 0, 0);

    this.meta.width = this.canvas.width;
    this.meta.height = this.canvas.height;
    this.meta.aspectRatio = formatAspectRatio(this.meta.width, this.meta.height);

    this.history.reset(this.canvas, 'Reset to Original');
    this.fitToScreen();

    toast.info('Image reset to original state.');
    this.notify('imageReset', this.meta);
  }

  /**
   * Setup Zoom and Pan Controls
   */
  initViewportControls() {
    if (!this.container) return;

    // Mouse wheel zoom
    this.container.addEventListener('wheel', (e) => {
      if (!this.hasImage()) return;
      e.preventDefault();

      const rect = this.container.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
      this.zoomAtPoint(zoomFactor, mouseX, mouseY);
    }, { passive: false });

    // Pan with mouse drag (Middle click or Spacebar + Left click or Left click when in pan mode)
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !e.target.matches('input, textarea, select')) {
        this.container.classList.add('cursor-grab');
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        this.container.classList.remove('cursor-grab', 'cursor-grabbing');
      }
    });

    this.container.addEventListener('mousedown', (e) => {
      if (!this.hasImage()) return;
      // Start panning if middle mouse or spacebar held
      if (e.button === 1 || e.spaceKey || this.container.classList.contains('cursor-grab')) {
        e.preventDefault();
        this.isPanning = true;
        this.startPanX = e.clientX - this.panX;
        this.startPanY = e.clientY - this.panY;
        this.container.classList.add('cursor-grabbing');
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isPanning) return;
      this.panX = e.clientX - this.startPanX;
      this.panY = e.clientY - this.startPanY;
      this.updateCanvasTransform();
    });

    window.addEventListener('mouseup', () => {
      if (this.isPanning) {
        this.isPanning = false;
        this.container.classList.remove('cursor-grabbing');
      }
    });
  }

  zoomAtPoint(factor, mouseX, mouseY) {
    const prevZoom = this.zoom;
    const newZoom = Math.min(Math.max(this.zoom * factor, this.minZoom), this.maxZoom);

    // Adjust pan so zoom centers around the mouse cursor
    this.panX = mouseX - (mouseX - this.panX) * (newZoom / prevZoom);
    this.panY = mouseY - (mouseY - this.panY) * (newZoom / prevZoom);
    this.zoom = newZoom;

    this.updateCanvasTransform();
    this.notify('zoomChanged', { zoom: this.zoom });
  }

  setZoom(newZoom) {
    this.zoom = Math.min(Math.max(newZoom, this.minZoom), this.maxZoom);
    this.updateCanvasTransform();
    this.notify('zoomChanged', { zoom: this.zoom });
  }

  zoomIn() {
    this.setZoom(this.zoom * 1.25);
  }

  zoomOut() {
    this.setZoom(this.zoom * 0.8);
  }

  zoom100() {
    this.zoom = 1.0;
    this.centerCanvas();
    this.updateCanvasTransform();
    this.notify('zoomChanged', { zoom: this.zoom });
  }

  fitToScreen() {
    if (!this.hasImage() || !this.container) return;

    const contWidth = this.container.clientWidth - 48;
    const contHeight = this.container.clientHeight - 48;

    if (contWidth <= 0 || contHeight <= 0) return;

    const scaleX = contWidth / this.canvas.width;
    const scaleY = contHeight / this.canvas.height;
    const fitScale = Math.min(scaleX, scaleY, 1.0); // Don't upscale past 100% on initial fit

    this.zoom = fitScale;
    this.centerCanvas();
    this.updateCanvasTransform();
    this.notify('zoomChanged', { zoom: this.zoom });
  }

  centerCanvas() {
    if (!this.container) return;
    const contWidth = this.container.clientWidth;
    const contHeight = this.container.clientHeight;
    const scaledW = this.canvas.width * this.zoom;
    const scaledH = this.canvas.height * this.zoom;

    this.panX = (contWidth - scaledW) / 2;
    this.panY = (contHeight - scaledH) / 2;
  }

  updateCanvasTransform() {
    if (!this.canvas) return;
    this.canvas.style.transformOrigin = '0 0';
    this.canvas.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
    
    // Also notify any overlays (such as crop box or comparison slider) to sync transforms
    this.notify('transformUpdated', {
      zoom: this.zoom,
      panX: this.panX,
      panY: this.panY,
      width: this.canvas.width,
      height: this.canvas.height
    });
  }
}


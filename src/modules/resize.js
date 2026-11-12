/**
 * Resize Module
 * Performs image scaling, aspect ratio management, presets, and interpolation
 */

import { toast } from './toast.js';

export class ResizeModule {
  constructor(imageManager) {
    this.imgMgr = imageManager;
    this.aspectRatioLocked = true;
    this.originalAspect = 1.0;

    // Cache elements
    this.widthInput = null;
    this.heightInput = null;
    this.lockBtn = null;
    this.interpolationSelect = null;
    this.applyBtn = null;
  }

  init(elements) {
    this.widthInput = elements.widthInput;
    this.heightInput = elements.heightInput;
    this.lockBtn = elements.lockBtn;
    this.interpolationSelect = elements.interpolationSelect;
    this.applyBtn = elements.applyBtn;
    this.presetButtons = elements.presetButtons;
    this.dimensionPresetSelect = elements.dimensionPresetSelect;

    this.bindEvents();
  }

  bindEvents() {
    // Listen to image load / changes to update input values
    this.imgMgr.subscribe((event, data) => {
      if (['imageLoaded', 'imageTransformed', 'imageRestored', 'imageReset'].includes(event)) {
        this.syncInputsFromCanvas();
      }
    });

    // Toggle Aspect Ratio Lock
    if (this.lockBtn) {
      this.lockBtn.addEventListener('click', () => {
        this.aspectRatioLocked = !this.aspectRatioLocked;
        this.updateLockIcon();
      });
    }

    // Width Input Change
    if (this.widthInput) {
      this.widthInput.addEventListener('input', () => {
        const w = parseInt(this.widthInput.value, 10);
        if (isNaN(w) || w <= 0) return;

        if (this.aspectRatioLocked && this.originalAspect) {
          const calculatedH = Math.max(1, Math.round(w / this.originalAspect));
          this.heightInput.value = calculatedH;
        }
      });
    }

    // Height Input Change
    if (this.heightInput) {
      this.heightInput.addEventListener('input', () => {
        const h = parseInt(this.heightInput.value, 10);
        if (isNaN(h) || h <= 0) return;

        if (this.aspectRatioLocked && this.originalAspect) {
          const calculatedW = Math.max(1, Math.round(h * this.originalAspect));
          this.widthInput.value = calculatedW;
        }
      });
    }

    // Percentage Presets (25%, 50%, 75%, 100%, 150%, 200%)
    if (this.presetButtons) {
      this.presetButtons.forEach(btn => {
        btn.addEventListener('click', () => {
          const percent = parseFloat(btn.dataset.percent);
          this.applyPercentagePreset(percent);
        });
      });
    }

    // Dimension Presets (1920x1080, 1280x720, etc.)
    if (this.dimensionPresetSelect) {
      this.dimensionPresetSelect.addEventListener('change', (e) => {
        const val = e.target.value;
        if (!val) return;
        const [w, h] = val.split('x').map(Number);
        if (w && h) {
          this.widthInput.value = w;
          this.heightInput.value = h;
          // Temporarily don't force original aspect when user picks specific target dimension
          e.target.value = '';
        }
      });
    }

    // Apply Resize Button
    if (this.applyBtn) {
      this.applyBtn.addEventListener('click', () => {
        this.executeResize();
      });
    }
  }

  syncInputsFromCanvas() {
    const meta = this.imgMgr.getMetadata();
    if (meta.width && meta.height) {
      if (this.widthInput) this.widthInput.value = meta.width;
      if (this.heightInput) this.heightInput.value = meta.height;
      this.originalAspect = meta.width / meta.height;
    }
  }

  updateLockIcon() {
    if (!this.lockBtn) return;
    this.lockBtn.classList.toggle('active', this.aspectRatioLocked);
    this.lockBtn.setAttribute('title', this.aspectRatioLocked ? 'Aspect Ratio: Locked' : 'Aspect Ratio: Unlocked');
    this.lockBtn.setAttribute('aria-pressed', this.aspectRatioLocked ? 'true' : 'false');
    
    // SVG switch
    const icon = this.lockBtn.querySelector('svg');
    if (icon) {
      if (this.aspectRatioLocked) {
        icon.innerHTML = `<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>`;
      } else {
        icon.innerHTML = `<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path>`;
      }
    }
  }

  applyPercentagePreset(percent) {
    if (!this.imgMgr.hasImage()) {
      toast.warning('Please upload an image first.');
      return;
    }
    const canvas = this.imgMgr.getCanvas();
    const newW = Math.max(1, Math.round((canvas.width * percent) / 100));
    const newH = Math.max(1, Math.round((canvas.height * percent) / 100));

    if (this.widthInput) this.widthInput.value = newW;
    if (this.heightInput) this.heightInput.value = newH;
  }

  executeResize() {
    if (!this.imgMgr.hasImage()) {
      toast.warning('Please upload an image first.');
      return;
    }

    const targetW = parseInt(this.widthInput.value, 10);
    const targetH = parseInt(this.heightInput.value, 10);

    if (isNaN(targetW) || targetW <= 0 || isNaN(targetH) || targetH <= 0) {
      toast.error('Invalid dimensions. Width and Height must be positive numbers.');
      return;
    }

    if (targetW > 16384 || targetH > 16384) {
      toast.error('Dimensions exceed maximum allowed canvas size (16,384 px).');
      return;
    }

    const currentCanvas = this.imgMgr.getCanvas();
    if (targetW === currentCanvas.width && targetH === currentCanvas.height) {
      toast.info('Image is already at the selected dimensions.');
      return;
    }

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = targetW;
    tempCanvas.height = targetH;
    const tempCtx = tempCanvas.getContext('2d', { willReadFrequently: true });

    // Interpolation settings
    const method = this.interpolationSelect ? this.interpolationSelect.value : 'smooth';
    if (method === 'pixelated') {
      tempCtx.imageSmoothingEnabled = false;
    } else {
      tempCtx.imageSmoothingEnabled = true;
      tempCtx.imageSmoothingQuality = 'high';
    }

    // Multi-step downscaling for highest quality if shrinking more than 50%
    if (method === 'smooth' && (targetW < currentCanvas.width * 0.5 || targetH < currentCanvas.height * 0.5)) {
      this.stepDownscale(currentCanvas, tempCanvas, targetW, targetH);
    } else {
      tempCtx.drawImage(currentCanvas, 0, 0, targetW, targetH);
    }

    this.imgMgr.commitTransformation(tempCanvas, `Resize to ${targetW} × ${targetH}`);
    toast.success(`Resized to ${targetW} × ${targetH} px.`);
  }

  /**
   * High-quality stepped downscaling (Bilinear stepping)
   * Prevents aliasing and moiré patterns when scaling down large images
   */
  stepDownscale(sourceCanvas, targetCanvas, targetW, targetH) {
    let curW = sourceCanvas.width;
    let curH = sourceCanvas.height;

    const intermediate = document.createElement('canvas');
    intermediate.width = curW;
    intermediate.height = curH;
    const interCtx = intermediate.getContext('2d');
    interCtx.drawImage(sourceCanvas, 0, 0);

    while (curW * 0.5 > targetW && curH * 0.5 > targetH) {
      curW = Math.round(curW * 0.5);
      curH = Math.round(curH * 0.5);

      const stepCanvas = document.createElement('canvas');
      stepCanvas.width = curW;
      stepCanvas.height = curH;
      const stepCtx = stepCanvas.getContext('2d');
      stepCtx.imageSmoothingEnabled = true;
      stepCtx.imageSmoothingQuality = 'high';
      stepCtx.drawImage(intermediate, 0, 0, curW, curH);

      intermediate.width = curW;
      intermediate.height = curH;
      interCtx.drawImage(stepCanvas, 0, 0);
    }

    const finalCtx = targetCanvas.getContext('2d');
    finalCtx.imageSmoothingEnabled = true;
    finalCtx.imageSmoothingQuality = 'high';
    finalCtx.drawImage(intermediate, 0, 0, targetW, targetH);
  }
}


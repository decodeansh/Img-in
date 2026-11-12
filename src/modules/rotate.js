/**
 * Rotate & Flip Module
 * Handles 90°, 180°, 270° rotations, custom angle slider/input with bounding box expansion,
 * and horizontal / vertical flipping.
 */

import { degToRad, calculateRotatedBoundingBox } from '../utils/helpers.js';
import { toast } from './toast.js';

export class RotateModule {
  constructor(imageManager) {
    this.imgMgr = imageManager;
    this.currentAngle = 0; // custom angle in degrees (0-360)
    this.flipH = false;
    this.flipV = false;
    this.backgroundColor = 'transparent';

    // Elements
    this.rotateLeftBtn = null;
    this.rotateRightBtn = null;
    this.rotate180Btn = null;
    this.flipHBtn = null;
    this.flipVBtn = null;
    this.angleSlider = null;
    this.angleInput = null;
    this.resetAngleBtn = null;
    this.applyBtn = null;
    this.bgColorSelect = null;
  }

  init(elements) {
    this.rotateLeftBtn = elements.rotateLeftBtn;
    this.rotateRightBtn = elements.rotateRightBtn;
    this.rotate180Btn = elements.rotate180Btn;
    this.flipHBtn = elements.flipHBtn;
    this.flipVBtn = elements.flipVBtn;
    this.angleSlider = elements.angleSlider;
    this.angleInput = elements.angleInput;
    this.resetAngleBtn = elements.resetAngleBtn;
    this.applyBtn = elements.applyBtn;
    this.bgColorSelect = elements.bgColorSelect;

    this.bindEvents();
  }

  bindEvents() {
    // Reset rotation slider upon new image load or reset
    this.imgMgr.subscribe((event) => {
      if (['imageLoaded', 'imageReset'].includes(event)) {
        this.currentAngle = 0;
        if (this.angleSlider) this.angleSlider.value = 0;
        if (this.angleInput) this.angleInput.value = 0;
      }
    });

    // Quick 90 deg Left (CCW)
    if (this.rotateLeftBtn) {
      this.rotateLeftBtn.addEventListener('click', () => {
        this.performOrthogonalRotation(-90);
      });
    }

    // Quick 90 deg Right (CW)
    if (this.rotateRightBtn) {
      this.rotateRightBtn.addEventListener('click', () => {
        this.performOrthogonalRotation(90);
      });
    }

    // Quick 180 deg
    if (this.rotate180Btn) {
      this.rotate180Btn.addEventListener('click', () => {
        this.performOrthogonalRotation(180);
      });
    }

    // Flip Horizontal
    if (this.flipHBtn) {
      this.flipHBtn.addEventListener('click', () => {
        this.performFlip(true, false);
      });
    }

    // Flip Vertical
    if (this.flipVBtn) {
      this.flipVBtn.addEventListener('click', () => {
        this.performFlip(false, true);
      });
    }

    // Custom Angle Slider
    if (this.angleSlider) {
      this.angleSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        this.currentAngle = val;
        if (this.angleInput) this.angleInput.value = val;
      });
    }

    // Custom Angle Number Input
    if (this.angleInput) {
      this.angleInput.addEventListener('input', (e) => {
        let val = parseFloat(e.target.value);
        if (isNaN(val)) val = 0;
        val = ((val % 360) + 360) % 360;
        this.currentAngle = val;
        if (this.angleSlider) this.angleSlider.value = val;
      });
    }

    // Reset Angle
    if (this.resetAngleBtn) {
      this.resetAngleBtn.addEventListener('click', () => {
        this.currentAngle = 0;
        if (this.angleSlider) this.angleSlider.value = 0;
        if (this.angleInput) this.angleInput.value = 0;
      });
    }

    // Background color selection for non-orthogonal rotations
    if (this.bgColorSelect) {
      this.bgColorSelect.addEventListener('change', (e) => {
        this.backgroundColor = e.target.value;
      });
    }

    // Apply Custom Rotation
    if (this.applyBtn) {
      this.applyBtn.addEventListener('click', () => {
        this.applyCustomRotation();
      });
    }
  }

  /**
   * Fast lossless 90 / 180 / 270 degree rotation
   */
  performOrthogonalRotation(deg) {
    if (!this.imgMgr.hasImage()) {
      toast.warning('Please upload an image first.');
      return;
    }

    const sourceCanvas = this.imgMgr.getCanvas();
    const w = sourceCanvas.width;
    const h = sourceCanvas.height;

    const result = document.createElement('canvas');

    const normalizedDeg = ((deg % 360) + 360) % 360;

    if (normalizedDeg === 90) {
      // 90° Clockwise
      result.width = h;
      result.height = w;
      const ctx = result.getContext('2d');
      ctx.translate(h, 0);
      ctx.rotate(degToRad(90));
      ctx.drawImage(sourceCanvas, 0, 0);
      this.imgMgr.commitTransformation(result, 'Rotate 90° Right (CW)');
      toast.success('Rotated 90° Right.');
    } else if (normalizedDeg === 180) {
      // 180°
      result.width = w;
      result.height = h;
      const ctx = result.getContext('2d');
      ctx.translate(w, h);
      ctx.rotate(degToRad(180));
      ctx.drawImage(sourceCanvas, 0, 0);
      this.imgMgr.commitTransformation(result, 'Rotate 180°');
      toast.success('Rotated 180°.');
    } else if (normalizedDeg === 270) {
      // 90° Counter-Clockwise
      result.width = h;
      result.height = w;
      const ctx = result.getContext('2d');
      ctx.translate(0, w);
      ctx.rotate(degToRad(270));
      ctx.drawImage(sourceCanvas, 0, 0);
      this.imgMgr.commitTransformation(result, 'Rotate 90° Left (CCW)');
      toast.success('Rotated 90° Left.');
    }
  }

  /**
   * Flip Horizontal or Vertical
   */
  performFlip(flipHorizontal, flipVertical) {
    if (!this.imgMgr.hasImage()) {
      toast.warning('Please upload an image first.');
      return;
    }

    const sourceCanvas = this.imgMgr.getCanvas();
    const w = sourceCanvas.width;
    const h = sourceCanvas.height;

    const result = document.createElement('canvas');
    result.width = w;
    result.height = h;
    const ctx = result.getContext('2d');

    ctx.save();
    ctx.translate(flipHorizontal ? w : 0, flipVertical ? h : 0);
    ctx.scale(flipHorizontal ? -1 : 1, flipVertical ? -1 : 1);
    ctx.drawImage(sourceCanvas, 0, 0);
    ctx.restore();

    const action = flipHorizontal ? 'Flip Horizontal' : 'Flip Vertical';
    this.imgMgr.commitTransformation(result, action);
    toast.success(`${action} applied.`);
  }

  /**
   * Apply Arbitrary Custom Rotation with automatic bounding-box recalculation
   */
  applyCustomRotation() {
    if (!this.imgMgr.hasImage()) {
      toast.warning('Please upload an image first.');
      return;
    }

    const angle = this.currentAngle;
    if (angle === 0 || angle === 360) {
      toast.info('Rotation angle is 0°. No changes applied.');
      return;
    }

    const sourceCanvas = this.imgMgr.getCanvas();
    const origW = sourceCanvas.width;
    const origH = sourceCanvas.height;

    // Calculate new bounding box to prevent clipping
    const { width: newW, height: newH } = calculateRotatedBoundingBox(origW, origH, angle);

    const result = document.createElement('canvas');
    result.width = newW;
    result.height = newH;
    const ctx = result.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Optional background fill for transparent exposed borders
    if (this.backgroundColor && this.backgroundColor !== 'transparent') {
      ctx.fillStyle = this.backgroundColor;
      ctx.fillRect(0, 0, newW, newH);
    }

    // Affine transformation: translate to new center, rotate, draw around center
    ctx.save();
    ctx.translate(newW / 2, newH / 2);
    ctx.rotate(degToRad(angle));
    ctx.drawImage(sourceCanvas, -origW / 2, -origH / 2);
    ctx.restore();

    this.imgMgr.commitTransformation(result, `Rotate ${angle}°`);
    toast.success(`Rotated by ${angle}° (New size: ${newW} × ${newH} px).`);

    // Reset slider to 0 after committing
    this.currentAngle = 0;
    if (this.angleSlider) this.angleSlider.value = 0;
    if (this.angleInput) this.angleInput.value = 0;
  }
}


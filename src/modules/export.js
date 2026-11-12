/**
 * Export & Download Module
 * Handles file format selection (PNG, JPEG, WEBP), quality slider,
 * live size estimation, custom filename, downloading, and clipboard copying.
 */

import { formatBytes, downloadBlob, debounce } from '../utils/helpers.js';
import { toast } from './toast.js';

export class ExportModule {
  constructor(imageManager) {
    this.imgMgr = imageManager;
    this.currentFormat = 'image/png';
    this.quality = 0.92;
    this.filename = 'img-in-edited.png';

    // Elements
    this.modal = null;
    this.openBtn = null;
    this.closeBtn = null;
    this.formatSelect = null;
    this.qualitySlider = null;
    this.qualityValBadge = null;
    this.qualityGroup = null;
    this.filenameInput = null;
    this.fileSizeBadge = null;
    this.downloadBtn = null;
    this.copyClipboardBtn = null;

    this.debouncedEstimateSize = debounce(() => this.estimateFileSize(), 200);
  }

  init(elements) {
    this.modal = elements.modal;
    this.openBtn = elements.openBtn;
    this.closeBtn = elements.closeBtn;
    this.formatSelect = elements.formatSelect;
    this.qualitySlider = elements.qualitySlider;
    this.qualityValBadge = elements.qualityValBadge;
    this.qualityGroup = elements.qualityGroup;
    this.filenameInput = elements.filenameInput;
    this.fileSizeBadge = elements.fileSizeBadge;
    this.downloadBtn = elements.downloadBtn;
    this.copyClipboardBtn = elements.copyClipboardBtn;
    this.cancelBtn = elements.cancelBtn;
    this.formatRadios = elements.formatRadios;

    this.bindEvents();
  }

  bindEvents() {
    // Open Export Modal
    if (this.openBtn) {
      this.openBtn.addEventListener('click', () => {
        if (!this.imgMgr.hasImage()) {
          toast.warning('Please upload an image before exporting.');
          return;
        }
        this.openModal();
      });
    }

    // Close Export Modal
    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.closeModal());
    }
    if (this.cancelBtn) {
      this.cancelBtn.addEventListener('click', () => this.closeModal());
    }

    // Format Radio Buttons
    if (this.formatRadios) {
      this.formatRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
          if (e.target.checked) {
            this.setFormat(e.target.value);
          }
        });
      });
    }

    // Format Select dropdown (if used)
    if (this.formatSelect) {
      this.formatSelect.addEventListener('change', (e) => {
        this.setFormat(e.target.value);
      });
    }

    // Quality Slider
    if (this.qualitySlider) {
      this.qualitySlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        this.quality = val / 100;
        if (this.qualityValBadge) {
          this.qualityValBadge.textContent = `${val}%`;
        }
        this.debouncedEstimateSize();
      });
    }

    // Filename input
    if (this.filenameInput) {
      this.filenameInput.addEventListener('input', (e) => {
        this.filename = e.target.value.trim();
      });
    }

    // Download Button
    if (this.downloadBtn) {
      this.downloadBtn.addEventListener('click', () => {
        this.download();
      });
    }

    // Copy to Clipboard
    if (this.copyClipboardBtn) {
      this.copyClipboardBtn.addEventListener('click', () => {
        this.copyToClipboard();
      });
    }

    // Close on backdrop click
    if (this.modal) {
      this.modal.addEventListener('click', (e) => {
        if (e.target === this.modal) {
          this.closeModal();
        }
      });
    }
  }

  setFormat(format) {
    this.currentFormat = format;
    const isLossy = this.currentFormat === 'image/jpeg' || this.currentFormat === 'image/webp';
    if (this.qualityGroup) {
      this.qualityGroup.style.display = isLossy ? 'block' : 'none';
    }
    this.updateFilenameExtension();
    this.debouncedEstimateSize();
  }

  openModal() {
    this.modal.classList.remove('hidden');
    if (this.formatRadios) {
      this.formatRadios.forEach(radio => {
        radio.checked = (radio.value === this.currentFormat);
      });
    }
    const isLossy = this.currentFormat === 'image/jpeg' || this.currentFormat === 'image/webp';
    if (this.qualityGroup) {
      this.qualityGroup.style.display = isLossy ? 'block' : 'none';
    }
    this.generateDefaultFilename();
    this.debouncedEstimateSize();
  }

  closeModal() {
    this.modal.classList.add('hidden');
  }

  generateDefaultFilename() {
    const meta = this.imgMgr.getMetadata();
    let base = 'image';
    if (meta.name) {
      base = meta.name.replace(/\.[^/.]+$/, '');
    }
    const ext = this.getFormatExtension();
    this.filename = `${base}-edited.${ext}`;
    if (this.filenameInput) {
      this.filenameInput.value = this.filename;
    }
  }

  updateFilenameExtension() {
    const ext = this.getFormatExtension();
    if (this.filenameInput && this.filenameInput.value) {
      const current = this.filenameInput.value;
      const base = current.replace(/\.[^/.]+$/, '');
      this.filename = `${base}.${ext}`;
      this.filenameInput.value = this.filename;
    }
  }

  getFormatExtension() {
    switch (this.currentFormat) {
      case 'image/jpeg': return 'jpg';
      case 'image/webp': return 'webp';
      default: return 'png';
    }
  }

  estimateFileSize() {
    if (!this.imgMgr.hasImage() || !this.fileSizeBadge) return;

    this.fileSizeBadge.textContent = 'Calculating...';
    const canvas = this.imgMgr.getCanvas();

    const isLossy = this.currentFormat === 'image/jpeg' || this.currentFormat === 'image/webp';
    const q = isLossy ? this.quality : undefined;

    canvas.toBlob((blob) => {
      if (blob && this.fileSizeBadge) {
        this.fileSizeBadge.textContent = `~ ${formatBytes(blob.size)}`;
      }
    }, this.currentFormat, q);
  }

  download() {
    if (!this.imgMgr.hasImage()) {
      toast.warning('No image available to export.');
      return;
    }

    const canvas = this.imgMgr.getCanvas();
    const isLossy = this.currentFormat === 'image/jpeg' || this.currentFormat === 'image/webp';
    const q = isLossy ? this.quality : undefined;

    // For JPEG export, handle transparency if present by painting onto white canvas
    let exportCanvas = canvas;
    if (this.currentFormat === 'image/jpeg') {
      exportCanvas = document.createElement('canvas');
      exportCanvas.width = canvas.width;
      exportCanvas.height = canvas.height;
      const ctx = exportCanvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
      ctx.drawImage(canvas, 0, 0);
    }

    exportCanvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Failed to encode image for download.');
        return;
      }
      let fname = (this.filename && this.filename.trim()) || `img-in-export.${this.getFormatExtension()}`;
      const ext = this.getFormatExtension();
      if (!fname.toLowerCase().endsWith('.' + ext)) {
        fname = `${fname.replace(/\.[^/.]+$/, '')}.${ext}`;
      }
      downloadBlob(blob, fname);
      toast.success(`Downloaded "${fname}" (${formatBytes(blob.size)}).`);
      this.closeModal();
    }, this.currentFormat, q);
  }

  async copyToClipboard() {
    if (!this.imgMgr.hasImage()) {
      toast.warning('No image available to copy.');
      return;
    }

    if (!navigator.clipboard || !window.ClipboardItem) {
      toast.error('Clipboard copy is not supported in this browser.');
      return;
    }

    const canvas = this.imgMgr.getCanvas();
    canvas.toBlob(async (blob) => {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob })
        ]);
        toast.success('Image copied to clipboard!');
      } catch (err) {
        console.error('Clipboard error:', err);
        toast.error('Could not copy image to clipboard.');
      }
    }, 'image/png');
  }
}


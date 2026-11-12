/**
 * Img-in - Main Application Entrypoint
 * Clean, lightweight, modern image editor.
 */

import { ImageManager } from './modules/imageManager.js';
import { ResizeModule } from './modules/resize.js';
import { RotateModule } from './modules/rotate.js';
import { CropModule } from './modules/crop.js';
import { CompareModule } from './modules/compare.js';
import { ExportModule } from './modules/export.js';
import { toast } from './modules/toast.js';
import { formatBytes } from './utils/helpers.js';

document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize Core Image Manager
  const imgMgr = new ImageManager('canvas-container', 'main-canvas');

  // Cache DOM references
  const mainCanvas = document.getElementById('main-canvas');
  const emptyState = document.getElementById('empty-state');
  const fileInfoBar = document.getElementById('file-info-bar');
  const viewportToolbar = document.getElementById('viewport-toolbar');
  const fileInput = document.getElementById('file-input');
  const dropzone = document.getElementById('upload-dropzone');

  // File Info Elements
  const infoName = document.getElementById('info-name-text');
  const infoDimensions = document.getElementById('info-dimensions-text');
  const infoAspect = document.getElementById('info-aspect-text');
  const infoSize = document.getElementById('info-size-text');
  const infoFormat = document.getElementById('info-format-text');

  // Undo / Redo elements
  const btnUndoHeader = document.getElementById('btn-undo');
  const btnRedoHeader = document.getElementById('btn-redo');
  const btnUndoHistory = document.getElementById('btn-history-undo');
  const btnRedoHistory = document.getElementById('btn-history-redo');
  const historyListContainer = document.getElementById('history-list');

  // Reset elements
  const btnReset = document.getElementById('btn-reset-image');
  const modalReset = document.getElementById('modal-reset');
  const btnCloseReset = document.getElementById('btn-close-reset');
  const btnCancelReset = document.getElementById('btn-cancel-reset');
  const btnConfirmReset = document.getElementById('btn-confirm-reset');

  // Zoom elements
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnZoomVal = document.getElementById('btn-zoom-val');
  const btnZoomFit = document.getElementById('btn-zoom-fit');
  const btnZoom100 = document.getElementById('btn-zoom-100');

  // 2. Initialize Transformation Modules
  const resizeModule = new ResizeModule(imgMgr);
  resizeModule.init({
    widthInput: document.getElementById('resize-width'),
    heightInput: document.getElementById('resize-height'),
    lockBtn: document.getElementById('btn-aspect-lock'),
    presetButtons: document.querySelectorAll('.btn-resize-percent'),
    dimensionPresetSelect: document.getElementById('select-dimension-preset'),
    interpolationSelect: document.getElementById('select-interpolation'),
    applyBtn: document.getElementById('btn-apply-resize')
  });

  const rotateModule = new RotateModule(imgMgr);
  rotateModule.init({
    rotateLeftBtn: document.getElementById('btn-rotate-left'),
    rotateRightBtn: document.getElementById('btn-rotate-right'),
    rotate180Btn: document.getElementById('btn-rotate-180'),
    flipHBtn: document.getElementById('btn-flip-h'),
    flipVBtn: document.getElementById('btn-flip-v'),
    angleSlider: document.getElementById('rotate-slider'),
    angleInput: document.getElementById('rotate-number'),
    resetAngleBtn: document.getElementById('btn-reset-angle'),
    applyBtn: document.getElementById('btn-apply-rotation'),
    bgColorSelect: document.getElementById('select-corner-bg')
  });

  const cropModule = new CropModule(imgMgr);
  cropModule.init({
    containerId: 'canvas-container',
    startCropBtn: document.getElementById('btn-start-crop'),
    applyCropBtn: document.getElementById('btn-apply-crop'),
    cancelCropBtn: document.getElementById('btn-cancel-crop'),
    resetCropBtn: document.getElementById('btn-reset-crop'),
    aspectRatioBtns: document.querySelectorAll('.btn-aspect-preset'),
    coordInputs: {
      x: document.getElementById('crop-coord-x'),
      y: document.getElementById('crop-coord-y'),
      width: document.getElementById('crop-coord-w'),
      height: document.getElementById('crop-coord-h')
    }
  });

  const compareModule = new CompareModule(imgMgr);
  compareModule.init({
    containerId: 'canvas-container',
    toggleBtn: document.getElementById('btn-compare-slider')
  });

  const exportModule = new ExportModule(imgMgr);
  exportModule.init({
    modal: document.getElementById('modal-export'),
    openBtn: document.getElementById('btn-export-modal'),
    closeBtn: document.getElementById('btn-close-export'),
    cancelBtn: document.getElementById('btn-cancel-export'),
    formatSelect: document.getElementById('export-format'),
    formatRadios: document.querySelectorAll('input[name="export-format-radio"]'),
    qualitySlider: document.getElementById('export-quality'),
    qualityValBadge: document.getElementById('export-quality-val'),
    qualityGroup: document.getElementById('export-quality-group'),
    filenameInput: document.getElementById('export-filename'),
    fileSizeBadge: document.getElementById('export-size-badge'),
    downloadBtn: document.getElementById('btn-download-image'),
    copyClipboardBtn: document.getElementById('btn-copy-clipboard')
  });

  // 3. Tab Switching in Left Sidebar
  const tabs = document.querySelectorAll('.tool-tab');
  const panels = document.querySelectorAll('.tool-panel');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetTab = tab.dataset.tab;

      tabs.forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      panels.forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      const targetPanel = document.getElementById(`panel-${targetTab}`);
      if (targetPanel) {
        targetPanel.classList.add('active');
      }

      // If switching to crop tab and image is loaded, start crop mode
      if (targetTab === 'crop' && imgMgr.hasImage() && !cropModule.isActive) {
        cropModule.start();
      }
    });
  });

  // 4. Image Upload & File Handling
  const triggerFileInput = () => fileInput.click();

  document.getElementById('btn-browse-files')?.addEventListener('click', triggerFileInput);
  document.getElementById('btn-header-upload')?.addEventListener('click', triggerFileInput);

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      imgMgr.loadFromFile(file);
      fileInput.value = '';
    }
  });

  // Drag & drop support
  const setupDragDrop = (targetEl) => {
    ['dragenter', 'dragover'].forEach(eventName => {
      targetEl.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        targetEl.classList.add('dragover');
      }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
      targetEl.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        targetEl.classList.remove('dragover');
      }, false);
    });

    targetEl.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      const file = dt.files && dt.files[0];
      if (file) {
        imgMgr.loadFromFile(file);
      }
    });
  };

  setupDragDrop(dropzone);
  setupDragDrop(document.getElementById('canvas-container'));

  // Clipboard Paste support (Ctrl+V)
  window.addEventListener('paste', (e) => {
    const items = (e.clipboardData || e.originalEvent.clipboardData).items;
    for (const item of items) {
      if (item.type.indexOf('image') === 0) {
        const file = item.getAsFile();
        if (file) {
          imgMgr.loadFromFile(file);
          toast.info('Loaded image from clipboard.');
        }
        break;
      }
    }
  });

  // 5. UI Synchronization with ImageManager Events
  imgMgr.subscribe((event, data) => {
    if (event === 'imageLoaded') {
      emptyState.classList.add('hidden');
      mainCanvas.classList.remove('hidden');
      fileInfoBar.classList.remove('hidden');
      viewportToolbar.classList.remove('hidden');
      updateFileInfoUI(data);
    }

    if (['imageLoaded', 'imageTransformed', 'imageRestored', 'imageReset'].includes(event)) {
      updateFileInfoUI(imgMgr.getMetadata());
    }

    if (event === 'zoomChanged') {
      btnZoomVal.textContent = `${Math.round(data.zoom * 100)}%`;
    }
  });

  function updateFileInfoUI(meta) {
    if (!meta) return;
    if (infoName) infoName.textContent = meta.name || 'image';
    if (infoDimensions) infoDimensions.textContent = `${meta.width} × ${meta.height} px`;
    if (infoAspect) infoAspect.textContent = meta.aspectRatio || '-';
    if (infoSize) infoSize.textContent = formatBytes(meta.size);
    if (infoFormat) {
      let ext = 'IMG';
      if (meta.type) {
        ext = meta.type.replace('image/', '').toUpperCase();
      } else if (meta.name) {
        ext = meta.name.split('.').pop().toUpperCase();
      }
      infoFormat.textContent = ext;
    }
  }

  // 6. Undo / Redo System Wiring
  const triggerUndo = () => {
    const restored = imgMgr.history.undo();
    if (restored) {
      imgMgr.restoreCanvasState(restored);
      toast.info('Undo applied.');
    }
  };

  const triggerRedo = () => {
    const restored = imgMgr.history.redo();
    if (restored) {
      imgMgr.restoreCanvasState(restored);
      toast.info('Redo applied.');
    }
  };

  btnUndoHeader?.addEventListener('click', triggerUndo);
  btnRedoHeader?.addEventListener('click', triggerRedo);
  btnUndoHistory?.addEventListener('click', triggerUndo);
  btnRedoHistory?.addEventListener('click', triggerRedo);

  // Subscribe to History stack mutations
  imgMgr.history.subscribe((state) => {
    const canUndo = state.canUndo;
    const canRedo = state.canRedo;

    if (btnUndoHeader) btnUndoHeader.disabled = !canUndo;
    if (btnRedoHeader) btnRedoHeader.disabled = !canRedo;
    if (btnUndoHistory) btnUndoHistory.disabled = !canUndo;
    if (btnRedoHistory) btnRedoHistory.disabled = !canRedo;

    renderHistoryList(state.historyList);
  });

  function renderHistoryList(historyItems) {
    if (!historyListContainer) return;
    historyListContainer.innerHTML = '';

    if (!historyItems || historyItems.length === 0) {
      historyListContainer.innerHTML = `<div class="panel-subtitle" style="text-align: center; padding: 1.5rem 0;">No edits yet.</div>`;
      return;
    }

    historyItems.forEach((item) => {
      const el = document.createElement('div');
      el.className = `history-item ${item.isCurrent ? 'current' : ''}`;
      el.innerHTML = `
        <div class="history-item-left">
          <span class="history-action-name">${item.action}</span>
          <span class="history-meta-sub">${item.dimensions} • ${item.time}</span>
        </div>
        ${item.isCurrent ? '<span class="history-badge">Current</span>' : ''}
      `;

      el.addEventListener('click', () => {
        const restored = imgMgr.history.jumpTo(item.index);
        if (restored) {
          imgMgr.restoreCanvasState(restored);
          toast.info(`Restored to: ${item.action}`);
        }
      });

      historyListContainer.appendChild(el);
    });
  }

  // 7. Reset to Original Confirmation
  btnReset?.addEventListener('click', () => {
    if (!imgMgr.hasImage()) {
      toast.warning('No image is loaded.');
      return;
    }
    modalReset.classList.remove('hidden');
  });

  const closeResetModal = () => {
    modalReset.classList.add('hidden');
  };

  btnCloseReset?.addEventListener('click', closeResetModal);
  btnCancelReset?.addEventListener('click', closeResetModal);

  btnConfirmReset?.addEventListener('click', () => {
    modalReset.classList.add('hidden');
    imgMgr.resetToOriginal();
  });

  modalReset?.addEventListener('click', (e) => {
    if (e.target === modalReset) {
      closeResetModal();
    }
  });

  // 8. Viewport Navigation Controls
  btnZoomIn?.addEventListener('click', () => imgMgr.zoomIn());
  btnZoomOut?.addEventListener('click', () => imgMgr.zoomOut());
  btnZoom100?.addEventListener('click', () => imgMgr.zoom100());
  btnZoomVal?.addEventListener('click', () => imgMgr.zoom100());
  btnZoomFit?.addEventListener('click', () => imgMgr.fitToScreen());

  // 9. Global Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    const isCtrl = e.ctrlKey || e.metaKey;

    // Undo: Ctrl+Z
    if (isCtrl && !e.shiftKey && e.key.toLowerCase() === 'z') {
      if (!e.target.matches('input, textarea')) {
        e.preventDefault();
        triggerUndo();
      }
    }

    // Redo: Ctrl+Y or Ctrl+Shift+Z
    if ((isCtrl && e.key.toLowerCase() === 'y') || (isCtrl && e.shiftKey && e.key.toLowerCase() === 'z')) {
      if (!e.target.matches('input, textarea')) {
        e.preventDefault();
        triggerRedo();
      }
    }

    // Export: Ctrl+S
    if (isCtrl && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (imgMgr.hasImage()) {
        exportModule.openModal();
      }
    }

    // Open File: Ctrl+O
    if (isCtrl && e.key.toLowerCase() === 'o') {
      e.preventDefault();
      triggerFileInput();
    }

    // Escape: Close active overlays or modals
    if (e.key === 'Escape') {
      if (cropModule.isActive) {
        cropModule.cancel();
      }
      if (compareModule.isActive) {
        compareModule.stop();
      }
      exportModule.closeModal();
      modalReset.classList.add('hidden');
    }
  });

  // Handle window resizing
  window.addEventListener('resize', () => {
    imgMgr.updateCanvasTransform();
  });

  console.log('Img-in loaded successfully.');
});

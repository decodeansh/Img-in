import test from 'node:test';
import assert from 'node:assert/strict';

import { calculateRotatedBoundingBox, formatBytes, formatAspectRatio, clamp } from '../src/utils/helpers.js';
import { HistoryManager } from '../src/modules/history.js';

test('Full Transformation Workflow Simulation', async (t) => {
  // Step 1: Initial upload / image state
  const originalWidth = 1200;
  const originalHeight = 800;
  assert.equal(formatAspectRatio(originalWidth, originalHeight), '3:2');

  const history = new HistoryManager(20);
  history.cloneCanvas = (c) => ({ width: c.width, height: c.height });

  let currentCanvas = { width: originalWidth, height: originalHeight };
  history.reset(currentCanvas, 'Initial Upload');

  assert.equal(history.canUndo(), false);
  assert.equal(history.canRedo(), false);

  // Step 2: Resize with aspect ratio lock
  const targetW = 600;
  const aspect = originalWidth / originalHeight; // 1.5
  const targetH = Math.round(targetW / aspect); // 400
  assert.equal(targetH, 400);

  currentCanvas = { width: targetW, height: targetH };
  history.push(currentCanvas, `Resize to ${targetW} × ${targetH}`);

  assert.equal(history.canUndo(), true);
  assert.equal(history.undoStack.length, 2);
  assert.equal(history.getCurrentStep().action, 'Resize to 600 × 400');

  // Step 3: Rotate 90 degrees right (CW)
  const rot90Dims = calculateRotatedBoundingBox(currentCanvas.width, currentCanvas.height, 90);
  assert.equal(rot90Dims.width, 400);
  assert.equal(rot90Dims.height, 600);

  currentCanvas = { width: rot90Dims.width, height: rot90Dims.height };
  history.push(currentCanvas, 'Rotate 90° Right');
  assert.equal(history.undoStack.length, 3);

  // Step 4: Custom angle 45 degrees with anti-clipping bounding box
  const rot45Dims = calculateRotatedBoundingBox(currentCanvas.width, currentCanvas.height, 45);
  assert.equal(rot45Dims.width, 707);
  assert.equal(rot45Dims.height, 707);

  currentCanvas = { width: rot45Dims.width, height: rot45Dims.height };
  history.push(currentCanvas, 'Rotate 45°');
  assert.equal(history.undoStack.length, 4);

  // Step 5: Crop sub-matrix (400 × 400 square crop)
  const cropBox = { x: 50, y: 50, width: 400, height: 400 };
  assert.ok(cropBox.x + cropBox.width <= currentCanvas.width);
  assert.ok(cropBox.y + cropBox.height <= currentCanvas.height);

  currentCanvas = { width: cropBox.width, height: cropBox.height };
  history.push(currentCanvas, 'Crop to 400 × 400');
  assert.equal(history.undoStack.length, 5);
  assert.equal(currentCanvas.width, 400);
  assert.equal(currentCanvas.height, 400);

  // Step 6: Test Undo
  const undoCrop = history.undo();
  assert.equal(undoCrop.width, 707);
  assert.equal(history.canRedo(), true);

  const undoRot45 = history.undo();
  assert.equal(undoRot45.width, 400);
  assert.equal(undoRot45.height, 600);

  // Step 7: Test Redo
  const redoRot45 = history.redo();
  assert.equal(redoRot45.width, 707);
  assert.equal(redoRot45.height, 707);

  // Step 8: Reset to original
  currentCanvas = { width: originalWidth, height: originalHeight };
  history.reset(currentCanvas, 'Reset to Original');
  assert.equal(history.canUndo(), false);
  assert.equal(history.undoStack.length, 1);
  assert.equal(currentCanvas.width, 1200);
  assert.equal(currentCanvas.height, 800);
});

test('Consecutive Orthogonal Rotations Cycle Correctly', () => {
  let w = 800;
  let h = 600;

  // 4 consecutive 90 degree rotations must return to original dimensions
  for (let i = 1; i <= 4; i++) {
    const next = calculateRotatedBoundingBox(w, h, 90);
    w = next.width;
    h = next.height;
    if (i % 2 === 1) {
      assert.equal(w, 600);
      assert.equal(h, 800);
    } else {
      assert.equal(w, 800);
      assert.equal(h, 600);
    }
  }
});

test('Crop Bounds Clamping prevents out-of-bounds selection', () => {
  const canvasW = 500;
  const canvasH = 300;

  // Test crop that overflows right edge
  const rawX = 400;
  const rawY = 100;
  const rawW = 200;
  const rawH = 150;

  const clampedX = Math.max(0, Math.min(rawX, canvasW - 1));
  const clampedY = Math.max(0, Math.min(rawY, canvasH - 1));
  const clampedW = Math.max(1, Math.min(rawW, canvasW - clampedX));
  const clampedH = Math.max(1, Math.min(rawH, canvasH - clampedY));

  assert.equal(clampedX, 400);
  assert.equal(clampedY, 100);
  assert.equal(clampedW, 100); // 500 - 400 = 100 max
  assert.equal(clampedH, 150);
  assert.ok(clampedX + clampedW <= canvasW);
  assert.ok(clampedY + clampedH <= canvasH);
});

test('History Redo is cleared when new edit is made after Undo', () => {
  const history = new HistoryManager(10);
  history.cloneCanvas = (c) => ({ width: c.width, height: c.height });

  const c1 = { width: 100, height: 100 };
  history.reset(c1, 'Upload');

  // Edit A
  history.push({ width: 200, height: 200 }, 'Edit A');
  // Edit B
  history.push({ width: 300, height: 300 }, 'Edit B');

  assert.equal(history.undoStack.length, 3);
  assert.equal(history.canUndo(), true);

  // Undo Edit B
  history.undo();
  assert.equal(history.undoStack.length, 2);
  assert.equal(history.redoStack.length, 1);
  assert.equal(history.canRedo(), true);

  // Now make new Edit C
  history.push({ width: 400, height: 400 }, 'Edit C');

  // Redo stack must be purged
  assert.equal(history.redoStack.length, 0);
  assert.equal(history.canRedo(), false);
  assert.equal(history.undoStack.length, 3);
  assert.equal(history.getCurrentStep().action, 'Edit C');
});

test('Export Filename resolution ensures valid extensions', () => {
  const resolveFilename = (input, ext) => {
    let fname = (input && input.trim()) || `img-in-export.${ext}`;
    if (!fname.toLowerCase().endsWith('.' + ext)) {
      fname = `${fname.replace(/\.[^/.]+$/, '')}.${ext}`;
    }
    return fname;
  };

  assert.equal(resolveFilename('vacation', 'jpg'), 'vacation.jpg');
  assert.equal(resolveFilename('photo.png', 'jpg'), 'photo.jpg');
  assert.equal(resolveFilename('', 'webp'), 'img-in-export.webp');
  assert.equal(resolveFilename('my-art.webp', 'webp'), 'my-art.webp');
  assert.equal(resolveFilename('  spaces  ', 'png'), 'spaces.png');
});

test('Compare Slider coordinate mapping scales correctly', () => {
  // Container width: 1000px, Slider at 50% (x=500px)
  const contWidth = 1000;
  const sliderPosition = 0.5;
  const screenX = contWidth * sliderPosition; // 500

  // Case 1: Canvas centered, unscaled (panX = 200, zoom = 1, width = 600)
  const panX = 200;
  const zoom = 1.0;
  const canvasW = 600;
  const canvasScreenW = canvasW * zoom;

  const canvasPercent = Math.max(0, Math.min(100, ((screenX - panX) / canvasScreenW) * 100));
  assert.equal(canvasPercent, 50);

  // Case 2: Canvas zoomed 2x (panX = 100, zoom = 2, width = 600)
  const panX2 = 100;
  const zoom2 = 2.0;
  const canvasScreenW2 = canvasW * zoom2; // 1200
  // screenX = 500 -> (500 - 100) / 1200 = 400 / 1200 = 33.333%
  const canvasPercent2 = Math.max(0, Math.min(100, ((screenX - panX2) / canvasScreenW2) * 100));
  assert.ok(Math.abs(canvasPercent2 - 33.333) < 0.01);
});

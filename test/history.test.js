import test from 'node:test';
import assert from 'node:assert/strict';
import { HistoryManager } from '../src/modules/history.js';

// Mock canvas element for Node environment test
function createMockCanvas(width, height) {
  return {
    width,
    height,
    getContext: () => ({
      drawImage: () => {},
      clearRect: () => {}
    })
  };
}

test('HistoryManager manages undo, redo and snapshots', () => {
  const history = new HistoryManager(10);
  // Monkey-patch cloneCanvas for Node environment
  history.cloneCanvas = (source) => ({
    width: source.width,
    height: source.height
  });

  const c1 = createMockCanvas(100, 100);
  history.reset(c1, 'Upload');

  assert.equal(history.canUndo(), false);
  assert.equal(history.canRedo(), false);
  assert.equal(history.undoStack.length, 1);

  // Push resize
  const c2 = createMockCanvas(200, 200);
  history.push(c2, 'Resize 200x200');

  assert.equal(history.canUndo(), true);
  assert.equal(history.canRedo(), false);
  assert.equal(history.undoStack.length, 2);

  // Push rotate
  const c3 = createMockCanvas(200, 200);
  history.push(c3, 'Rotate 90deg');
  assert.equal(history.undoStack.length, 3);

  // Undo rotate
  const restored1 = history.undo();
  assert.equal(restored1.width, 200);
  assert.equal(history.canRedo(), true);
  assert.equal(history.redoStack.length, 1);

  // Undo resize
  const restored2 = history.undo();
  assert.equal(restored2.width, 100);
  assert.equal(history.canUndo(), false);

  // Redo resize
  const restoredRedo = history.redo();
  assert.equal(restoredRedo.width, 200);
  assert.equal(history.canUndo(), true);

  // JumpTo test
  history.jumpTo(0);
  assert.equal(history.undoStack.length, 1);
  assert.equal(history.redoStack.length, 2);
});


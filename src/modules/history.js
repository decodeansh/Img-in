/**
 * History Manager - Undo / Redo System
 */

export class HistoryManager {
  constructor(maxStates = 25) {
    this.maxStates = maxStates;
    this.undoStack = [];
    this.redoStack = [];
    this.listeners = new Set();
  }

  /**
   * Subscribe to history state changes
   * @param {Function} callback
   */
  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notify() {
    const state = {
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
      undoCount: this.undoStack.length,
      redoCount: this.redoStack.length,
      currentStep: this.getCurrentStep(),
      historyList: this.getFullHistory()
    };
    for (const listener of this.listeners) {
      try {
        listener(state);
      } catch (err) {
        console.error('History listener error:', err);
      }
    }
  }

  /**
   * Clone a canvas element to freeze the state snapshot
   */
  cloneCanvas(sourceCanvas) {
    const clone = document.createElement('canvas');
    clone.width = sourceCanvas.width;
    clone.height = sourceCanvas.height;
    const ctx = clone.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(sourceCanvas, 0, 0);
    return clone;
  }

  /**
   * Clear all history and set initial state
   */
  reset(sourceCanvas, actionName = 'Original Image') {
    this.undoStack = [];
    this.redoStack = [];

    if (sourceCanvas) {
      this.undoStack.push({
        id: 'hist-' + Date.now(),
        action: actionName,
        timestamp: new Date(),
        canvas: this.cloneCanvas(sourceCanvas),
        width: sourceCanvas.width,
        height: sourceCanvas.height
      });
    }

    this.notify();
  }

  /**
   * Push a new state into the history stack
   */
  push(sourceCanvas, actionName) {
    if (!sourceCanvas) return;

    // Clearing redo stack upon new mutation
    this.redoStack = [];

    const snapshot = {
      id: 'hist-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      action: actionName,
      timestamp: new Date(),
      canvas: this.cloneCanvas(sourceCanvas),
      width: sourceCanvas.width,
      height: sourceCanvas.height
    };

    this.undoStack.push(snapshot);

    // Enforce history limit to preserve memory
    if (this.undoStack.length > this.maxStates) {
      this.undoStack.shift();
    }

    this.notify();
  }

  canUndo() {
    return this.undoStack.length > 1;
  }

  canRedo() {
    return this.redoStack.length > 0;
  }

  getCurrentStep() {
    return this.undoStack[this.undoStack.length - 1] || null;
  }

  /**
   * Undo the previous action
   * @returns {HTMLCanvasElement|null} the restored canvas
   */
  undo() {
    if (!this.canUndo()) return null;

    const current = this.undoStack.pop();
    this.redoStack.push(current);

    const previous = this.undoStack[this.undoStack.length - 1];
    this.notify();
    return previous.canvas;
  }

  /**
   * Redo an undone action
   * @returns {HTMLCanvasElement|null} the restored canvas
   */
  redo() {
    if (!this.canRedo()) return null;

    const next = this.redoStack.pop();
    this.undoStack.push(next);

    this.notify();
    return next.canvas;
  }

  /**
   * Jump to a specific step in undo stack
   */
  jumpTo(index) {
    if (index < 0 || index >= this.undoStack.length) return null;
    
    // Pop states after index into redo stack
    while (this.undoStack.length - 1 > index) {
      this.redoStack.push(this.undoStack.pop());
    }

    const target = this.undoStack[this.undoStack.length - 1];
    this.notify();
    return target.canvas;
  }

  /**
   * Return full history entries for rendering history panel
   */
  getFullHistory() {
    return this.undoStack.map((item, index) => ({
      index,
      id: item.id,
      action: item.action,
      time: item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      dimensions: `${item.width} × ${item.height}`,
      isCurrent: index === this.undoStack.length - 1
    }));
  }
}


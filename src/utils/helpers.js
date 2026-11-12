/**
 * Utility helper functions for Img-in
 */

/**
 * Format bytes into human-readable string (e.g. 1.24 MB)
 */
export function formatBytes(bytes, decimals = 2) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/**
 * Calculate greatest common divisor for aspect ratio display
 */
export function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

/**
 * Format aspect ratio string (e.g. 16:9, 4:3, 1:1)
 */
export function formatAspectRatio(width, height) {
  if (!width || !height) return '-';
  const divisor = gcd(Math.round(width), Math.round(height));
  const wRatio = Math.round(width) / divisor;
  const hRatio = Math.round(height) / divisor;
  
  if (wRatio > 50 || hRatio > 50) {
    const floatRatio = width / height;
    if (Math.abs(floatRatio - 16 / 9) < 0.05) return '16:9';
    if (Math.abs(floatRatio - 4 / 3) < 0.05) return '4:3';
    if (Math.abs(floatRatio - 1) < 0.05) return '1:1';
    if (Math.abs(floatRatio - 3 / 2) < 0.05) return '3:2';
    if (Math.abs(floatRatio - 21 / 9) < 0.05) return '21:9';
    return `${floatRatio.toFixed(2)}:1`;
  }
  return `${wRatio}:${hRatio}`;
}

/**
 * Clamp a number between min and max
 */
export function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

/**
 * Convert degrees to radians
 */
export function degToRad(degrees) {
  return (degrees * Math.PI) / 180;
}

/**
 * Convert radians to degrees
 */
export function radToDeg(radians) {
  return (radians * 180) / Math.PI;
}

/**
 * Calculate new canvas dimensions when an image is rotated by an angle (in degrees)
 * so that no corners are clipped.
 */
export function calculateRotatedBoundingBox(width, height, angleDegrees) {
  const rad = degToRad(angleDegrees);
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));

  const newWidth = Math.round(width * cos + height * sin);
  const newHeight = Math.round(width * sin + height * cos);

  return { width: Math.max(1, newWidth), height: Math.max(1, newHeight) };
}

/**
 * Debounce utility
 */
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Download a Blob or Canvas as a file
 */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

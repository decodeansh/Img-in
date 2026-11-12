import test from 'node:test';
import assert from 'node:assert/strict';

import {
  formatBytes,
  gcd,
  formatAspectRatio,
  clamp,
  calculateRotatedBoundingBox,
  degToRad
} from '../src/utils/helpers.js';

test('formatBytes formats bytes into human-readable strings', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(null), '0 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(1024), '1 KB');
  assert.equal(formatBytes(1024 * 1024 * 2.5), '2.5 MB');
  assert.equal(formatBytes(1024 * 1024 * 1024 * 1.5), '1.5 GB');
});

test('gcd calculates greatest common divisor', () => {
  assert.equal(gcd(1920, 1080), 120);
  assert.equal(gcd(800, 600), 200);
  assert.equal(gcd(1000, 1000), 1000);
  assert.equal(gcd(17, 19), 1);
});

test('formatAspectRatio correctly formats aspect ratios', () => {
  assert.equal(formatAspectRatio(1920, 1080), '16:9');
  assert.equal(formatAspectRatio(800, 600), '4:3');
  assert.equal(formatAspectRatio(1000, 1000), '1:1');
  assert.equal(formatAspectRatio(1280, 720), '16:9');
  assert.equal(formatAspectRatio(1080, 1350), '4:5');
  assert.equal(formatAspectRatio(0, 0), '-');
});

test('clamp restricts numbers within bounds', () => {
  assert.equal(clamp(5, 10, 20), 10);
  assert.equal(clamp(25, 10, 20), 20);
  assert.equal(clamp(15, 10, 20), 15);
  assert.equal(clamp(-10, 0, 100), 0);
  assert.equal(clamp(150, 0, 100), 100);
});

test('degToRad converts degrees to radians', () => {
  assert.equal(degToRad(180), Math.PI);
  assert.equal(degToRad(90), Math.PI / 2);
  assert.equal(degToRad(0), 0);
  assert.equal(degToRad(360), 2 * Math.PI);
});

test('calculateRotatedBoundingBox computes correct dimensions without clipping', () => {
  // 0 degrees: same dimensions
  const b0 = calculateRotatedBoundingBox(100, 200, 0);
  assert.equal(b0.width, 100);
  assert.equal(b0.height, 200);

  // 90 degrees: width and height swap
  const b90 = calculateRotatedBoundingBox(100, 200, 90);
  assert.equal(b90.width, 200);
  assert.equal(b90.height, 100);

  // 180 degrees: same dimensions
  const b180 = calculateRotatedBoundingBox(100, 200, 180);
  assert.equal(b180.width, 100);
  assert.equal(b180.height, 200);

  // 270 degrees: width and height swap
  const b270 = calculateRotatedBoundingBox(100, 200, 270);
  assert.equal(b270.width, 200);
  assert.equal(b270.height, 100);

  // 360 degrees: same dimensions
  const b360 = calculateRotatedBoundingBox(100, 200, 360);
  assert.equal(b360.width, 100);
  assert.equal(b360.height, 200);

  // 45 degrees: |w*cos(45)| + |h*sin(45)|
  // For 100x100 square: 100 * sqrt(2) ≈ 141.42 => 141
  const b45 = calculateRotatedBoundingBox(100, 100, 45);
  assert.equal(b45.width, 141);
  assert.equal(b45.height, 141);
});

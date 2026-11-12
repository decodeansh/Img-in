import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('DOM Element ID Integrity: Every element referenced in main.js and modules exists in index.html', () => {
  const html = fs.readFileSync('index.html', 'utf-8');

  // Extract all getElementById calls
  const jsFiles = [
    'src/main.js',
    'src/modules/imageManager.js',
    'src/modules/resize.js',
    'src/modules/rotate.js',
    'src/modules/crop.js',
    'src/modules/compare.js',
    'src/modules/export.js',
    'src/modules/toast.js'
  ];

  const referencedIds = new Set();
  const idRegex = /getElementById\(['"]([^'"]+)['"]\)/g;

  for (const file of jsFiles) {
    if (fs.existsSync(file)) {
      const content = fs.readFileSync(file, 'utf-8');
      let match;
      while ((match = idRegex.exec(content)) !== null) {
        referencedIds.add(match[1]);
      }
    }
  }

  // Verify that each referenced ID is present in index.html
  for (const id of referencedIds) {
    const idAttr1 = `id="${id}"`;
    const idAttr2 = `id='${id}'`;
    const exists = html.includes(idAttr1) || html.includes(idAttr2);
    assert.ok(exists, `Expected index.html to contain element with id="${id}"`);
  }
});

test('Clean Static Assets: Check dist directory contains valid files and index.html references', () => {
  assert.ok(fs.existsSync('dist/index.html'));
  assert.ok(fs.existsSync('dist/logo.png'));

  const distHtml = fs.readFileSync('dist/index.html', 'utf-8');
  assert.ok(distHtml.includes('logo.png'), 'dist/index.html must reference logo.png');
  assert.ok(distHtml.includes('Simple Image Editor'), 'dist/index.html must contain brand title');
});


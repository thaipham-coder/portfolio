import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildR2Key } from './upload-r2.ts';

test('buildR2Key nests the file under blog/<slug>', () => {
  assert.equal(buildR2Key('hello-world', 'cover.png'), 'blog/hello-world/cover.png');
});

test('buildR2Key sanitizes traversal slugs before building the key', () => {
  const key = buildR2Key('../../etc/passwd', 'cover.png');

  assert.equal(key, 'blog/etc-passwd/cover.png');
  assert.ok(!key.includes('..'));
});

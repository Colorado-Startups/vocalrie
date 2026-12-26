// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  runGameConformance,
  runMcpConformance,
  runSkeletonConformance,
} from '@colorado-startups/character-kit/conformance';
import { assertStrictCspHtml, buildMinimalGlb, validateGlbBuffer } from '@colorado-startups/character-kit/game';
import { createWorkerHandler } from '../worker/src/index.mjs';

const WEIGHT_EXTS = [
  '.safetensors', '.ckpt', '.pt', '.pth', '.bin',
  '.gguf', '.onnx', '.engine', '.trt', '.sft',
  '.pkl', '.h5', '.tflite', '.mlmodel', '.mlpackage',
];

test('vocalrie passes MCP, skeleton, game, strict CSP, and GLB conformance', async () => {
  const handler = createWorkerHandler();
  const mcp = await runMcpConformance(handler, { mcpPath: '/mcp', authMode: 'none' });
  assert.ok(mcp.checks.length > 0);

  const skeleton = await runSkeletonConformance({ appId: "vocalrie" });
  assert.ok(skeleton.checks.length > 0);

  const html = readFileSync(new URL('../game/public/index.html', import.meta.url), 'utf8');
  const csp = assertStrictCspHtml(html);
  assert.equal(csp.ok, true, csp.errors.join('; '));

  const glb = readFileSync(new URL('../game/public/vocalrie.glb', import.meta.url));
  const glbReport = validateGlbBuffer(glb);
  assert.equal(glbReport.ok, true, glbReport.errors.join('; '));

  const game = await runGameConformance({
    handler,
    mcpPath: '/mcp',
    serverCardPath: '/mcp/server-card',
    expectServerCard: true,
    authMode: 'none',
    html,
    glbBytes: glb,
  });
  assert.equal(game.passed, true);
  assert.ok(buildMinimalGlb({ name: "Vocalrie" }).byteLength > 20);
});

test('vocalrie enforces Brand v5.10.0 light-only, 15 weight extensions, licences.json, and OSS purity', () => {
  const css = readFileSync(new URL('../game/public/styles.css', import.meta.url), 'utf8');
  assert.ok(css.includes('color-scheme: only light'));
  assert.equal(css.includes('data-theme="dark"'), false);
  assert.equal(css.includes('#0f172a'), false);
  assert.equal(css.includes('#000000'), false);

  const gitignore = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8');
  for (const ext of WEIGHT_EXTS) {
    assert.ok(gitignore.includes('*' + ext), 'missing .gitignore rule for ' + ext);
  }

  const lic = JSON.parse(readFileSync(new URL('../licences.json', import.meta.url), 'utf8'));
  assert.equal(lic.schema, 'licences/1');
  assert.equal(lic.package, "vocalrie");
  assert.equal(lic.licences.length, 1);

  for (const rel of ['README.md', 'game/public/index.html', 'game/public/styles.css', 'game/public/app.mjs', 'licences.json']) {
    const text = readFileSync(new URL('../' + rel, import.meta.url), 'utf8');
    assert.equal(text.includes('\u2014'), false, rel + ' contains em dash');
    assert.equal(text.includes(' \u2013 '), false, rel + ' contains spaced en dash');
    assert.equal(/\$[1-9]\d+\.\d{2}|\$99\b|\$499\b/.test(text), false, rel + ' contains Store pricing');
    assert.equal(/Colorado-Startups\/[a-z0-9-]+-app/i.test(text), false, rel + ' references private -app repo');
  }
});

import assert from "node:assert/strict";
import test from "node:test";

import { diffImages, type RgbImage } from "../scripts/visual-diff.ts";

function solid(width: number, height: number, rgb: [number, number, number]): RgbImage {
  const data = new Uint8Array(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    data[i * 3] = rgb[0];
    data[i * 3 + 1] = rgb[1];
    data[i * 3 + 2] = rgb[2];
  }
  return { width, height, data };
}

function paintRect(
  img: RgbImage,
  x0: number,
  y0: number,
  w: number,
  h: number,
  rgb: [number, number, number],
): void {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const o = (y * img.width + x) * 3;
      img.data[o] = rgb[0];
      img.data[o + 1] = rgb[1];
      img.data[o + 2] = rgb[2];
    }
  }
}

test("identical images pass with zero error", () => {
  const a = solid(64, 64, [22, 22, 22]);
  paintRect(a, 16, 16, 20, 12, [253, 206, 69]);
  const res = diffImages(a, { ...a, data: new Uint8Array(a.data) });
  assert.equal(res.pass, true);
  assert.equal(res.err1Pixels, 0);
  assert.equal(res.err3Pixels, 0);
});

test("1px shift stays within tolerance", () => {
  const a = solid(64, 64, [22, 22, 22]);
  const b = solid(64, 64, [22, 22, 22]);
  paintRect(a, 16, 16, 20, 2, [237, 237, 237]);
  paintRect(b, 17, 16, 20, 2, [237, 237, 237]);
  const res = diffImages(a, b);
  assert.equal(res.pass, true);
  assert.equal(res.err1Pixels, 0);
  assert.equal(res.err3Pixels, 0);
});

test("JPEG 4:2:0 yellow-on-dark edge chroma halo does not trigger false positives", () => {
  const a = solid(64, 64, [35, 35, 35]);
  const b = solid(64, 64, [35, 35, 35]);
  paintRect(a, 16, 16, 32, 16, [253, 206, 69]);
  paintRect(b, 16, 16, 32, 16, [253, 206, 69]);
  for (let x = 16; x < 48; x++) {
    const topDark = (15 * 64 + x) * 3;
    const topYellow = (16 * 64 + x) * 3;
    b.data[topDark] = 48;
    b.data[topDark + 1] = 35;
    b.data[topDark + 2] = 0;
    b.data[topYellow] = 235;
    b.data[topYellow + 1] = 205;
    b.data[topYellow + 2] = 119;
  }
  const res = diffImages(a, b);
  assert.equal(res.pass, true);
  assert.equal(res.err3Pixels, 0);
});

test("localized missing icon on a large canvas fails tile hotspot gate", () => {
  const a = solid(256, 256, [22, 22, 22]);
  const b = solid(256, 256, [22, 22, 22]);
  paintRect(a, 100, 100, 16, 16, [240, 240, 240]);
  const res = diffImages(a, b);
  assert.equal(res.pass, false);
  assert.ok(res.maxTile3Pct >= 20);
  assert.ok(res.hotspots.length > 0);
});

test("element shifted more than 3px fails", () => {
  const a = solid(96, 96, [22, 22, 22]);
  const b = solid(96, 96, [22, 22, 22]);
  paintRect(a, 20, 20, 24, 10, [253, 206, 69]);
  paintRect(b, 20, 28, 24, 10, [253, 206, 69]);
  const res = diffImages(a, b);
  assert.equal(res.pass, false);
  assert.ok(res.err3Pixels > 0);
  assert.ok(res.maxTile3Pct > 6);
});

test("dimmed 1px divider fails luma check", () => {
  const a = solid(64, 64, [22, 22, 22]);
  const b = solid(64, 64, [22, 22, 22]);
  paintRect(a, 8, 32, 48, 1, [68, 68, 68]);
  paintRect(b, 8, 32, 48, 1, [34, 34, 34]);
  const res = diffImages(a, b);
  assert.equal(res.pass, false);
  assert.ok(res.err3Pixels >= 48);
});

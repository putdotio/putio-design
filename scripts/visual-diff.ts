export type RgbImage = {
  width: number;
  height: number;
  data: Uint8Array;
};

export type HotspotTile = {
  x: number;
  y: number;
  width: number;
  height: number;
  errPct: number;
};

export type VisualDiffOptions = {
  lumaThreshold?: number;
  chromaThreshold?: number;
  tileSize?: number;
  borderIgnore?: number;
  maxErr3Pct?: number;
  maxTile3Pct?: number;
};

export type VisualDiffResult = {
  width: number;
  height: number;
  err1Pixels: number;
  err1Pct: number;
  err3Pixels: number;
  err3Pct: number;
  maxTile1Pct: number;
  maxTile3Pct: number;
  hotspots: HotspotTile[];
  pass: boolean;
};

function rgbToChromaMatchedYCbCr(image: RgbImage): Int16Array {
  const { width, height, data } = image;
  const total = width * height;
  if (data.length !== total * 3) {
    throw new Error(`Expected ${total * 3} RGB bytes, got ${data.length}`);
  }
  const yPlane = new Float32Array(total);
  const cbPlane = new Float32Array(total);
  const crPlane = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    const o = i * 3;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    yPlane[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    cbPlane[i] = -0.168736 * r - 0.331264 * g + 0.5 * b + 128;
    crPlane[i] = 0.5 * r - 0.418688 * g - 0.081312 * b + 128;
  }

  const out = new Int16Array(total * 3);
  const h2 = Math.floor(height / 2) * 2;
  const w2 = Math.floor(width / 2) * 2;

  for (let y = 0; y < h2; y += 2) {
    for (let x = 0; x < w2; x += 2) {
      const i00 = y * width + x;
      const i01 = i00 + 1;
      const i10 = i00 + width;
      const i11 = i10 + 1;
      const cb = Math.round((cbPlane[i00] + cbPlane[i01] + cbPlane[i10] + cbPlane[i11]) * 0.25);
      const cr = Math.round((crPlane[i00] + crPlane[i01] + crPlane[i10] + crPlane[i11]) * 0.25);
      for (const idx of [i00, i01, i10, i11]) {
        const o = idx * 3;
        out[o] = Math.round(yPlane[idx]);
        out[o + 1] = cb;
        out[o + 2] = cr;
      }
    }
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (y < h2 && x < w2) continue;
      const idx = y * width + x;
      const o = idx * 3;
      const srcY = y < h2 ? y : Math.max(0, h2 - 1);
      const srcX = x < w2 ? x : Math.max(0, w2 - 1);
      const srcO = (srcY * width + srcX) * 3;
      out[o] = Math.round(yPlane[idx]);
      out[o + 1] = h2 >= 2 && w2 >= 2 ? out[srcO + 1] : Math.round(cbPlane[idx]);
      out[o + 2] = h2 >= 2 && w2 >= 2 ? out[srcO + 2] : Math.round(crPlane[idx]);
    }
  }

  return out;
}

function normalizedDistance(
  p: Int16Array,
  po: number,
  q: Int16Array,
  qo: number,
  lumaThreshold: number,
  chromaThreshold: number,
): number {
  const dy = Math.abs(p[po] - q[qo]);
  const dcb = Math.abs(p[po + 1] - q[qo + 1]);
  const dcr = Math.abs(p[po + 2] - q[qo + 2]);
  const dc = dcb > dcr ? dcb : dcr;
  const sy = Math.trunc((dy * 100) / lumaThreshold);
  const sc = Math.trunc((dc * 100) / chromaThreshold);
  return sy > sc ? sy : sc;
}

function computeTileHotspots(mask: Uint8Array, width: number, height: number, tileSize: number): {
  maxPct: number;
  hotspots: HotspotTile[];
} {
  const tilesX = Math.ceil(width / tileSize);
  const tilesY = Math.ceil(height / tileSize);
  const tiles: HotspotTile[] = [];
  let maxPct = 0;

  for (let ty = 0; ty < tilesY; ty++) {
    const y0 = ty * tileSize;
    const th = Math.min(tileSize, height - y0);
    for (let tx = 0; tx < tilesX; tx++) {
      const x0 = tx * tileSize;
      const tw = Math.min(tileSize, width - x0);
      let count = 0;
      for (let y = y0; y < y0 + th; y++) {
        const row = y * width;
        for (let x = x0; x < x0 + tw; x++) {
          count += mask[row + x];
        }
      }
      const pct = Math.round((count / (tw * th)) * 1000) / 10;
      if (pct > maxPct) maxPct = pct;
      if (pct >= 1) {
        tiles.push({ x: x0, y: y0, width: tw, height: th, errPct: pct });
      }
    }
  }

  tiles.sort((a, b) => b.errPct - a.errPct);
  return { maxPct, hotspots: tiles.slice(0, 6) };
}

export function diffImages(source: RgbImage, candidate: RgbImage, options: VisualDiffOptions = {}): VisualDiffResult {
  if (source.width !== candidate.width || source.height !== candidate.height) {
    throw new Error(
      `Dimension mismatch: source is ${source.width}x${source.height}, candidate is ${candidate.width}x${candidate.height}`,
    );
  }
  const width = source.width;
  const height = source.height;
  const lumaThreshold = options.lumaThreshold ?? 26;
  const chromaThreshold = options.chromaThreshold ?? 24;
  const tileSize = options.tileSize ?? 32;
  const borderIgnore = options.borderIgnore ?? 2;
  const maxErr3Pct = options.maxErr3Pct ?? 0.05;
  const maxTile3Pct = options.maxTile3Pct ?? 6;

  const a = rgbToChromaMatchedYCbCr(source);
  const b = rgbToChromaMatchedYCbCr(candidate);
  const total = width * height;
  const mask1 = new Uint8Array(total);
  const mask3 = new Uint8Array(total);
  let err1Pixels = 0;
  let err3Pixels = 0;

  const yMin = height > borderIgnore * 2 ? borderIgnore : 0;
  const yMax = height > borderIgnore * 2 ? height - borderIgnore : height;
  const xMin = width > borderIgnore * 2 ? borderIgnore : 0;
  const xMax = width > borderIgnore * 2 ? width - borderIgnore : width;

  for (let y = yMin; y < yMax; y++) {
    for (let x = xMin; x < xMax; x++) {
      const idx = y * width + x;
      const o = idx * 3;
      const exact = normalizedDistance(a, o, b, o, lumaThreshold, chromaThreshold);
      if (exact < 100) continue;

      let bestAB = exact;
      let bestBA = exact;

      for (let dy = -1; dy <= 1; dy++) {
        const ny = Math.max(0, Math.min(height - 1, y + dy));
        for (let dx = -1; dx <= 1; dx++) {
          if (dy === 0 && dx === 0) continue;
          const nx = Math.max(0, Math.min(width - 1, x + dx));
          const no = (ny * width + nx) * 3;
          const dab = normalizedDistance(a, o, b, no, lumaThreshold, chromaThreshold);
          if (dab < bestAB) bestAB = dab;
          const dba = normalizedDistance(b, o, a, no, lumaThreshold, chromaThreshold);
          if (dba < bestBA) bestBA = dba;
        }
      }

      if (bestAB < 100 && bestBA < 100) continue;
      mask1[idx] = 1;
      err1Pixels++;

      for (let dy = -3; dy <= 3; dy++) {
        const ny = Math.max(0, Math.min(height - 1, y + dy));
        for (let dx = -3; dx <= 3; dx++) {
          if (dy >= -1 && dy <= 1 && dx >= -1 && dx <= 1) continue;
          const nx = Math.max(0, Math.min(width - 1, x + dx));
          const no = (ny * width + nx) * 3;
          const dab = normalizedDistance(a, o, b, no, lumaThreshold, chromaThreshold);
          if (dab < bestAB) bestAB = dab;
          const dba = normalizedDistance(b, o, a, no, lumaThreshold, chromaThreshold);
          if (dba < bestBA) bestBA = dba;
        }
      }

      if (bestAB >= 100 || bestBA >= 100) {
        mask3[idx] = 1;
        err3Pixels++;
      }
    }
  }

  const err1Pct = Math.round((err1Pixels / total) * 100000) / 1000;
  const err3Pct = Math.round((err3Pixels / total) * 100000) / 1000;
  const t1 = computeTileHotspots(mask1, width, height, tileSize);
  const t3 = computeTileHotspots(mask3, width, height, tileSize);

  return {
    width,
    height,
    err1Pixels,
    err1Pct,
    err3Pixels,
    err3Pct,
    maxTile1Pct: t1.maxPct,
    maxTile3Pct: t3.maxPct,
    hotspots: t3.hotspots.length > 0 ? t3.hotspots : t1.hotspots,
    pass: err3Pct <= maxErr3Pct && t3.maxPct <= maxTile3Pct,
  };
}

/**
 * Lightweight, zero-dependency ISO/IEC 18004 QR Code matrix generator (Byte mode, ECC Level L, Versions 1–6).
 * Produces a 2D boolean matrix (`true` = dark module) suitable for crisp SVG or PDF vector rendering.
 */

// Version 1..8 capacities & Reed-Solomon block layouts for Error Correction Level H (30% recovery for bold center emblem)
const VERSION_SPEC_H = {
  1: { size: 21, dataBytes: 9, eccPerBlock: 17, blocks: [9] },
  2: { size: 25, dataBytes: 16, eccPerBlock: 28, blocks: [16] },
  3: { size: 29, dataBytes: 26, eccPerBlock: 22, blocks: [13, 13] },
  4: { size: 33, dataBytes: 36, eccPerBlock: 16, blocks: [9, 9, 9, 9] },
  5: { size: 37, dataBytes: 46, eccPerBlock: 22, blocks: [11, 11, 12, 12] },
  6: { size: 41, dataBytes: 60, eccPerBlock: 28, blocks: [15, 15, 15, 15] },
  7: { size: 45, dataBytes: 66, eccPerBlock: 26, blocks: [13, 13, 13, 13, 14] },
  8: { size: 49, dataBytes: 86, eccPerBlock: 26, blocks: [14, 14, 14, 14, 15, 15] },
  9: { size: 53, dataBytes: 98, eccPerBlock: 24, blocks: [12, 12, 12, 12, 13, 13, 13, 13] },
};

const ALIGNMENT_CENTERS = {
  1: [],
  2: [18],
  3: [22],
  4: [26],
  5: [30],
  6: [34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
};

// GF(256) exp/log tables with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i += 1) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, eccCount) {
  const gen = rsGeneratorPoly(eccCount);
  const res = new Array(data.length + eccCount).fill(0);
  for (let i = 0; i < data.length; i += 1) res[i] = data[i];
  for (let i = 0; i < data.length; i += 1) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j += 1) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

function encodeDataBytes(text) {
  const utf8 = new TextEncoder().encode(String(text || ''));
  let version = 1;
  while (version <= 8 && utf8.length + 2 > VERSION_SPEC_H[version].dataBytes) {
    version += 1;
  }
  if (version > 8) {
    throw new Error('QR payload too long for Versions 1–8');
  }

  const spec = VERSION_SPEC_H[version];
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i -= 1) bits.push((val >> i) & 1);
  };

  // Mode 0100 (Byte), 8-bit character count (versions 1..9)
  pushBits(0b0100, 4);
  pushBits(utf8.length, 8);
  for (const b of utf8) pushBits(b, 8);

  // Terminator (up to 4 zero bits)
  const capBits = spec.dataBytes * 8;
  const termLen = Math.min(4, capBits - bits.length);
  pushBits(0, termLen);

  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);

  // Convert to bytes and pad with 0xEC, 0x11
  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j += 1) byte = (byte << 1) | bits[i + j];
    data.push(byte);
  }
  const padBytes = [0xec, 0x11];
  let p = 0;
  while (data.length < spec.dataBytes) {
    data.push(padBytes[p % 2]);
    p += 1;
  }

  // Split into RS blocks & interleave
  const dataBlocks = [];
  const eccBlocks = [];
  let offset = 0;
  for (const bLen of spec.blocks) {
    const slice = data.slice(offset, offset + bLen);
    offset += bLen;
    dataBlocks.push(slice);
    eccBlocks.push(rsRemainder(slice, spec.eccPerBlock));
  }

  const codewords = [];
  const maxDataLen = Math.max(...spec.blocks);
  for (let i = 0; i < maxDataLen; i += 1) {
    for (const blk of dataBlocks) {
      if (i < blk.length) codewords.push(blk[i]);
    }
  }
  for (let i = 0; i < spec.eccPerBlock; i += 1) {
    for (const ecc of eccBlocks) {
      codewords.push(ecc[i]);
    }
  }

  return { version, size: spec.size, codewords };
}

function buildFunctionGrid(version, size) {
  const modules = Array.from({ length: size }, () => Array(size).fill(false));
  const isFunc = Array.from({ length: size }, () => Array(size).fill(false));

  const setModule = (r, c, dark) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      modules[r][c] = Boolean(dark);
      isFunc[r][c] = true;
    }
  };

  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inBorder = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark =
          inBorder &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setModule(r, c, dark);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    setModule(6, i, i % 2 === 0);
    setModule(i, 6, i % 2 === 0);
  }

  // Alignment patterns (skipping finder corners)
  const centers = ALIGNMENT_CENTERS[version] || [];
  for (const cr of centers) {
    for (const cc of centers) {
      if ((cr <= 8 && cc <= 8) || (cr <= 8 && cc >= size - 9) || (cr >= size - 9 && cc <= 8)) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setModule(cr + dr, cc + dc, dark);
        }
      }
    }
  }

  // Reserve format info & dark module
  for (let i = 0; i < 9; i += 1) {
    if (i !== 6) {
      setModule(8, i, false);
      setModule(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i += 1) {
    setModule(8, size - 1 - i, false);
    setModule(size - 1 - i, 8, false);
  }
  setModule(size - 8, 8, true);

  return { modules, isFunc };
}

function drawFormatInfo(modules, size, maskId) {
  // Format bits for ECC Level H (10) + maskId (0..7), BCH(15,5) + mask 0x5412
  const data = (0b10 << 3) | maskId;
  let rem = data << 10;
  for (let i = 14; i >= 10; i -= 1) {
    if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
  }
  const bits = ((data << 10) | rem) ^ 0x5412;

  for (let k = 0; k <= 14; k += 1) {
    const dark = ((bits >> (14 - k)) & 1) === 1;
    // Copy 1 (around top-left finder)
    if (k <= 5) modules[8][k] = dark;
    else if (k === 6) modules[8][7] = dark;
    else if (k === 7) modules[8][8] = dark;
    else if (k === 8) modules[7][8] = dark;
    else modules[14 - k][8] = dark;

    // Copy 2 (bottom-left & top-right finders)
    if (k <= 6) modules[size - 1 - k][8] = dark;
    else modules[8][size - 15 + k] = dark;
  }
}

export function generateQrMatrix(text, { centerCutout = true } = {}) {
  const { version, size, codewords } = encodeDataBytes(text);
  const { modules, isFunc } = buildFunctionGrid(version, size);

  // Place data bits in zig-zag columns
  const bitStream = [];
  for (const cw of codewords) {
    for (let i = 7; i >= 0; i -= 1) bitStream.push((cw >> i) & 1);
  }

  let bitIdx = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step += 1) {
      const r = upward ? size - 1 - step : step;
      for (const dc of [0, -1]) {
        const c = right + dc;
        if (!isFunc[r][c]) {
          const bit = bitIdx < bitStream.length ? bitStream[bitIdx] : 0;
          bitIdx += 1;
          // Apply mask 0: (r + c) % 2 === 0
          const masked = (r + c) % 2 === 0 ? bit ^ 1 : bit;
          modules[r][c] = masked === 1;
        }
      }
    }
    upward = !upward;
  }

  drawFormatInfo(modules, size, 0);

  if (centerCutout) {
    // Clear a clean center cutout sized for the bold National Emblem
    const half = Math.floor(size / 2);
    const pad = Math.max(3, Math.floor(size * 0.13));
    for (let r = half - pad; r <= half + pad; r += 1) {
      for (let c = half - pad; c <= half + pad; c += 1) {
        modules[r][c] = false;
      }
    }
  }

  return modules;
}

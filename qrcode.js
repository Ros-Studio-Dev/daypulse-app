(() => {
  'use strict';

  /**
   * Zero-dependency ISO/IEC 18004 QR Code SVG/Canvas generator (Byte Mode, ECC Level M, Versions 1..10).
   * Handles WeChat Pay (`weixin://wxpay/...`) and Alipay (`https://qr.alipay.com/...`) QR strings offline.
   */

  // GF(256) with primitive polynomial 0x11D
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11D;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecCount) {
    const gen = rsGenerator(ecCount);
    const res = new Uint8Array(data.length + ecCount);
    res.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  // Level M tables for Versions 1..10: [dataCodewords, ecPerBlock, [[count, dataPerBlock], ...]]
  const VERSION_SPECS_M = {
    1:  { cap: 16,  ec: 10, blocks: [[1, 16]], align: [] },
    2:  { cap: 28,  ec: 16, blocks: [[1, 28]], align: [6, 18] },
    3:  { cap: 44,  ec: 26, blocks: [[1, 44]], align: [6, 22] },
    4:  { cap: 64,  ec: 18, blocks: [[2, 32]], align: [6, 26] },
    5:  { cap: 86,  ec: 24, blocks: [[2, 43]], align: [6, 30] },
    6:  { cap: 108, ec: 16, blocks: [[4, 27]], align: [6, 34] },
    7:  { cap: 124, ec: 18, blocks: [[4, 31]], align: [6, 22, 38] },
    8:  { cap: 154, ec: 22, blocks: [[2, 38], [2, 39]], align: [6, 24, 42] },
    9:  { cap: 182, ec: 22, blocks: [[3, 36], [2, 37]], align: [6, 26, 46] },
    10: { cap: 216, ec: 26, blocks: [[4, 43], [1, 44]], align: [6, 28, 50] }
  };

  function bchFormat(formatBits) {
    let d = formatBits << 10;
    const poly = 0x537;
    for (let i = 14; i >= 10; i--) {
      if ((d >> i) & 1) d ^= poly << (i - 10);
    }
    return ((formatBits << 10) | d) ^ 0x5412;
  }

  function bchVersion(ver) {
    let d = ver << 12;
    const poly = 0x1F25;
    for (let i = 17; i >= 12; i--) {
      if ((d >> i) & 1) d ^= poly << (i - 12);
    }
    return (ver << 12) | d;
  }

  function pickVersion(byteLen) {
    for (let v = 1; v <= 10; v++) {
      const hdrBits = 4 + (v <= 9 ? 8 : 16);
      const maxBytes = Math.floor((VERSION_SPECS_M[v].cap * 8 - hdrBits) / 8);
      if (byteLen <= maxBytes) return v;
    }
    throw new Error('QR payload too long');
  }

  function encodeData(bytes, version) {
    const spec = VERSION_SPECS_M[version];
    const bits = [];
    const push = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };

    push(0b0100, 4); // Byte mode
    push(bytes.length, version <= 9 ? 8 : 16);
    for (const b of bytes) push(b, 8);

    const totalBits = spec.cap * 8;
    const term = Math.min(4, totalBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const data = new Uint8Array(spec.cap);
    for (let i = 0; i < bits.length / 8; i++) {
      let byte = 0;
      for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i * 8 + b];
      data[i] = byte;
    }
    const padBytes = [0xEC, 0x11];
    for (let i = bits.length / 8, p = 0; i < spec.cap; i++, p++) {
      data[i] = padBytes[p & 1];
    }

    // Split into blocks & compute Reed-Solomon EC codewords
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (const [count, len] of spec.blocks) {
      for (let c = 0; c < count; c++) {
        const blk = data.slice(offset, offset + len);
        offset += len;
        dataBlocks.push(blk);
        ecBlocks.push(rsEncode(blk, spec.ec));
      }
    }

    // Interleave
    const out = [];
    const maxDataLen = Math.max(...dataBlocks.map(b => b.length));
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) if (i < blk.length) out.push(blk[i]);
    }
    for (let i = 0; i < spec.ec; i++) {
      for (const blk of ecBlocks) out.push(blk[i]);
    }
    return new Uint8Array(out);
  }

  function makeMatrix(text) {
    const bytes = new TextEncoder().encode(String(text));
    const version = pickVersion(bytes.length);
    const spec = VERSION_SPECS_M[version];
    const size = version * 4 + 17;
    const mat = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
    const reserved = Array.from({ length: size }, () => new Uint8Array(size));

    const set = (r, c, val, isFunc = true) => {
      mat[r][c] = val ? 1 : 0;
      if (isFunc) reserved[r][c] = 1;
    };

    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr, c = c0 + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark = inBox && (
            dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
          );
          set(r, c, dark);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    const pos = spec.align;
    for (const r of pos) {
      for (const c of pos) {
        if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            set(r + dr, c + dc, dark);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      if (!reserved[6][i]) set(6, i, i % 2 === 0);
      if (!reserved[i][6]) set(i, 6, i % 2 === 0);
    }

    // Dark module & reserve format info areas
    set(size - 8, 8, 1);
    for (let i = 0; i < 9; i++) {
      if (!reserved[8][i]) { mat[8][i] = 0; reserved[8][i] = 1; }
      if (!reserved[i][8]) { mat[i][8] = 0; reserved[i][8] = 1; }
    }
    for (let i = 0; i < 8; i++) {
      if (!reserved[8][size - 1 - i]) { mat[8][size - 1 - i] = 0; reserved[8][size - 1 - i] = 1; }
      if (!reserved[size - 1 - i][8]) { mat[size - 1 - i][8] = 0; reserved[size - 1 - i][8] = 1; }
    }

    // Version info (>= 7)
    if (version >= 7) {
      const vb = bchVersion(version);
      for (let i = 0; i < 18; i++) {
        const bit = (vb >> i) & 1;
        const r = Math.floor(i / 3);
        const c = size - 11 + (i % 3);
        set(r, c, bit);
        set(c, r, bit);
      }
    }

    // Place data bits in zig-zag order
    const codewords = encodeData(bytes, version);
    const bitStream = [];
    for (const cw of codewords) {
      for (let i = 7; i >= 0; i--) bitStream.push((cw >> i) & 1);
    }

    let bitIdx = 0;
    let upward = true;
    for (let c = size - 1; c > 0; c -= 2) {
      if (c === 6) c--;
      for (let step = 0; step < size; step++) {
        const r = upward ? size - 1 - step : step;
        for (let dc = 0; dc < 2; dc++) {
          const cc = c - dc;
          if (!reserved[r][cc]) {
            mat[r][cc] = bitIdx < bitStream.length ? bitStream[bitIdx++] : 0;
          }
        }
      }
      upward = !upward;
    }

    // Pick mask 0..7 minimizing simple penalty
    const maskFn = (mask, r, c) => {
      switch (mask) {
        case 0: return (r + c) % 2 === 0;
        case 1: return r % 2 === 0;
        case 2: return c % 3 === 0;
        case 3: return (r + c) % 3 === 0;
        case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
        case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
        case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
        default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      }
    };

    const writeFormat = (m, maskId) => {
      // ISO/IEC 18004 ECC Level M = 0b00; bit 14 is MSB placed at (8,0) and (size-1,8).
      const bits = bchFormat((0b00 << 3) | maskId);
      // Copy 1 (around top-left finder): bits 14..0
      for (let i = 0; i < 6; i++) m[8][i] = (bits >> (14 - i)) & 1;
      m[8][7] = (bits >> 8) & 1;
      m[8][8] = (bits >> 7) & 1;
      m[7][8] = (bits >> 6) & 1;
      for (let i = 0; i < 6; i++) m[5 - i][8] = (bits >> (5 - i)) & 1;

      // Copy 2 (bottom-left bits 14..8, top-right bits 7..0)
      for (let i = 0; i < 7; i++) m[size - 1 - i][8] = (bits >> (14 - i)) & 1;
      for (let i = 0; i < 8; i++) m[8][size - 8 + i] = (bits >> (7 - i)) & 1;
    };

    const penalty = (m) => {
      let score = 0;
      for (let r = 0; r < size; r++) {
        let run = 1;
        for (let c = 1; c < size; c++) {
          if (m[r][c] === m[r][c - 1]) { run++; if (run === 5) score += 3; else if (run > 5) score += 1; }
          else run = 1;
        }
      }
      for (let c = 0; c < size; c++) {
        let run = 1;
        for (let r = 1; r < size; r++) {
          if (m[r][c] === m[r - 1][c]) { run++; if (run === 5) score += 3; else if (run > 5) score += 1; }
          else run = 1;
        }
      }
      return score;
    };

    let bestMask = 0;
    let bestScore = Infinity;
    let bestMat = null;
    for (let mask = 0; mask < 8; mask++) {
      const candidate = mat.map(row => Int8Array.from(row));
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!reserved[r][c] && maskFn(mask, r, c)) candidate[r][c] ^= 1;
        }
      }
      writeFormat(candidate, mask);
      const sc = penalty(candidate);
      if (sc < bestScore) { bestScore = sc; bestMask = mask; bestMat = candidate; }
    }
    return { size, modules: bestMat, version, mask: bestMask };
  }

  function toSVG(text, opts = {}) {
    const { size, modules } = makeMatrix(text);
    const margin = opts.margin ?? 4;
    const pixel = opts.size ?? 220;
    const full = size + margin * 2;
    const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${full}" width="${pixel}" height="${pixel}" shape-rendering="crispEdges">`,
      `<rect width="${full}" height="${full}" fill="#FFFFFF"/>`,
      '<path d="'];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (modules[r][c] === 1) {
          parts.push(`M${c + margin},${r + margin}h1v1h-1z`);
        }
      }
    }
    parts.push('" fill="#111827"/></svg>');
    return parts.join('');
  }

  const api = { makeMatrix, toSVG };
  if (typeof window !== 'undefined') window.DayPulseQR = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();

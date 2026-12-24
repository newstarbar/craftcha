import { deflateSync, inflateSync } from 'fflate';

export interface RgbaImage {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;
}

const PNG_SIG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length, false);
  chunk[4] = type.charCodeAt(0);
  chunk[5] = type.charCodeAt(1);
  chunk[6] = type.charCodeAt(2);
  chunk[7] = type.charCodeAt(3);
  chunk.set(data, 8);
  view.setUint32(8 + data.length, crc32(chunk.subarray(4, 8 + data.length)), false);
  return chunk;
}

function adler32(data: Uint8Array): number {
  let a = 1, b = 0;
  for (let i = 0; i < data.length; i++) {
    a = (a + data[i]!) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

function wrapZlib(uncompressed: Uint8Array, rawDeflate: Uint8Array): Uint8Array {
  const out = new Uint8Array(2 + rawDeflate.length + 4);
  out[0] = 0x78;
  out[1] = 0x9c;
  out.set(rawDeflate, 2);
  new DataView(out.buffer).setUint32(2 + rawDeflate.length, adler32(uncompressed), false);
  return out;
}

export function encodePng(img: RgbaImage): Uint8Array {
  const { width, height, data } = img;
  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 8;
  ihdr[9] = 6;

  const stride = width * 4;
  const raw = new Uint8Array(height * (1 + stride));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + stride);
    raw[rowStart] = 0;
    raw.set(data.subarray(y * stride, (y + 1) * stride), rowStart + 1);
  }

  const compressed = deflateSync(raw, { level: 6 });
  const zlibStream = wrapZlib(raw, compressed);
  const chunks = [PNG_SIG, makeChunk('IHDR', ihdr), makeChunk('IDAT', zlibStream), makeChunk('IEND', new Uint8Array(0))];
  const out = new Uint8Array(chunks.reduce((s, c) => s + c.length, 0));
  let offset = 0;
  for (const c of chunks) { out.set(c, offset); offset += c.length; }
  return out;
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

export function decodePng(bytes: Uint8Array): RgbaImage {
  if (bytes.length < 24) throw new Error('Invalid PNG: too short');
  for (let i = 0; i < 8; i++) if (bytes[i] !== PNG_SIG[i]) throw new Error('Invalid PNG signature');

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 8, width = 0, height = 0, bitDepth = 8, colorType = 6;
  let palette: Uint8Array | null = null;
  let trns: Uint8Array | null = null;
  const idatParts: Uint8Array[] = [];

  while (offset + 8 <= bytes.length) {
    const length = view.getUint32(offset, false);
    const type = String.fromCharCode(bytes[offset + 4]!, bytes[offset + 5]!, bytes[offset + 6]!, bytes[offset + 7]!);
    const dataStart = offset + 8;
    const chunkData = bytes.subarray(dataStart, dataStart + length);
    if (type === 'IHDR') {
      width = view.getUint32(dataStart, false);
      height = view.getUint32(dataStart + 4, false);
      bitDepth = bytes[dataStart + 8]!;
      colorType = bytes[dataStart + 9]!;
    } else if (type === 'PLTE') palette = chunkData;
    else if (type === 'tRNS') trns = chunkData;
    else if (type === 'IDAT') idatParts.push(chunkData);
    else if (type === 'IEND') break;
    offset = dataStart + length + 4;
  }

  if (width <= 0 || height <= 0) throw new Error('Invalid PNG dimensions');
  const zlibData = new Uint8Array(idatParts.reduce((s, p) => s + p.length, 0));
  let pos = 0;
  for (const part of idatParts) { zlibData.set(part, pos); pos += part.length; }

  const hdrLen = ((zlibData[1] ?? 0) & 0x20) ? 6 : 2;
  const inflated = inflateSync(zlibData.subarray(hdrLen, zlibData.length - 4));

  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 4 ? 2 : 1;
  const bpp = Math.max(1, Math.ceil((channels * bitDepth) / 8));
  const rowBytes = Math.ceil((width * channels * bitDepth) / 8);
  const reconstructed = new Uint8Array(height * rowBytes);

  for (let y = 0; y < height; y++) {
    const filter = inflated[y * (rowBytes + 1)]!;
    const srcRow = y * (rowBytes + 1) + 1;
    const dstRow = y * rowBytes;
    for (let x = 0; x < rowBytes; x++) {
      const rawByte = inflated[srcRow + x]!;
      const a = x >= bpp ? reconstructed[dstRow + x - bpp]! : 0;
      const b = y > 0 ? reconstructed[dstRow - rowBytes + x]! : 0;
      const c = (x >= bpp && y > 0) ? reconstructed[dstRow - rowBytes + x - bpp]! : 0;
      let val = rawByte;
      if (filter === 1) val = (rawByte + a) & 0xff;
      else if (filter === 2) val = (rawByte + b) & 0xff;
      else if (filter === 3) val = (rawByte + ((a + b) >>> 1)) & 0xff;
      else if (filter === 4) val = (rawByte + paethPredictor(a, b, c)) & 0xff;
      reconstructed[dstRow + x] = val;
    }
  }

  const trnsGray = colorType === 0 && trns && trns.length >= 2 ? ((trns[0]! << 8) | trns[1]!) : -1;
  const trnsR = colorType === 2 && trns && trns.length >= 6 ? ((trns[0]! << 8) | trns[1]!) : -1;
  const trnsG = colorType === 2 && trns && trns.length >= 6 ? ((trns[2]! << 8) | trns[3]!) : -1;
  const trnsB = colorType === 2 && trns && trns.length >= 6 ? ((trns[4]! << 8) | trns[5]!) : -1;

  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const rowStart = y * rowBytes;
    for (let x = 0; x < width; x++) {
      const outIdx = (y * width + x) * 4;
      if (colorType === 6 && bitDepth === 8) {
        const i = rowStart + x * 4;
        rgba[outIdx] = reconstructed[i]!; rgba[outIdx + 1] = reconstructed[i + 1]!;
        rgba[outIdx + 2] = reconstructed[i + 2]!; rgba[outIdx + 3] = reconstructed[i + 3]!;
      } else if (colorType === 6 && bitDepth === 16) {
        const i = rowStart + x * 8;
        rgba[outIdx] = reconstructed[i]!; rgba[outIdx + 1] = reconstructed[i + 2]!;
        rgba[outIdx + 2] = reconstructed[i + 4]!; rgba[outIdx + 3] = reconstructed[i + 6]!;
      } else if (colorType === 2 && bitDepth === 8) {
        const i = rowStart + x * 3;
        const r = reconstructed[i]!, g = reconstructed[i + 1]!, b = reconstructed[i + 2]!;
        const isTransparent = trnsR >= 0 && r === trnsR && g === trnsG && b === trnsB;
        rgba[outIdx] = r; rgba[outIdx + 1] = g; rgba[outIdx + 2] = b; rgba[outIdx + 3] = isTransparent ? 0 : 255;
      } else if (colorType === 2 && bitDepth === 16) {
        const i = rowStart + x * 6;
        const r16 = (reconstructed[i]! << 8) | reconstructed[i + 1]!;
        const g16 = (reconstructed[i + 2]! << 8) | reconstructed[i + 3]!;
        const b16 = (reconstructed[i + 4]! << 8) | reconstructed[i + 5]!;
        const isTransparent = trnsR >= 0 && r16 === trnsR && g16 === trnsG && b16 === trnsB;
        rgba[outIdx] = reconstructed[i]!; rgba[outIdx + 1] = reconstructed[i + 2]!;
        rgba[outIdx + 2] = reconstructed[i + 4]!; rgba[outIdx + 3] = isTransparent ? 0 : 255;
      } else if (colorType === 4 && bitDepth === 8) {
        const i = rowStart + x * 2;
        const g = reconstructed[i]!;
        rgba[outIdx] = g; rgba[outIdx + 1] = g; rgba[outIdx + 2] = g; rgba[outIdx + 3] = reconstructed[i + 1]!;
      } else if (colorType === 4 && bitDepth === 16) {
        const i = rowStart + x * 4;
        const g = reconstructed[i]!;
        rgba[outIdx] = g; rgba[outIdx + 1] = g; rgba[outIdx + 2] = g; rgba[outIdx + 3] = reconstructed[i + 2]!;
      } else if (colorType === 0 && bitDepth === 8) {
        const g = reconstructed[rowStart + x]!;
        const isTransparent = trnsGray >= 0 && g === trnsGray;
        rgba[outIdx] = g; rgba[outIdx + 1] = g; rgba[outIdx + 2] = g; rgba[outIdx + 3] = isTransparent ? 0 : 255;
      } else if (colorType === 0 && bitDepth === 16) {
        const i = rowStart + x * 2;
        const g16 = (reconstructed[i]! << 8) | reconstructed[i + 1]!;
        const isTransparent = trnsGray >= 0 && g16 === trnsGray;
        const g = reconstructed[i]!;
        rgba[outIdx] = g; rgba[outIdx + 1] = g; rgba[outIdx + 2] = g; rgba[outIdx + 3] = isTransparent ? 0 : 255;
      } else if (colorType === 0 && bitDepth < 8) {
        const perByte = 8 / bitDepth;
        const maxVal = (1 << bitDepth) - 1;
        const sample = (reconstructed[rowStart + Math.floor(x / perByte)]! >>> (8 - bitDepth * ((x % perByte) + 1))) & maxVal;
        const isTransparent = trnsGray >= 0 && sample === trnsGray;
        const g = Math.round((sample * 255) / maxVal);
        rgba[outIdx] = g; rgba[outIdx + 1] = g; rgba[outIdx + 2] = g; rgba[outIdx + 3] = isTransparent ? 0 : 255;
      } else if (colorType === 3 && palette) {
        const idx = bitDepth === 8
          ? reconstructed[rowStart + x]!
          : ((reconstructed[rowStart + Math.floor(x / (8 / bitDepth))]! >>> (8 - bitDepth * ((x % (8 / bitDepth)) + 1))) & ((1 << bitDepth) - 1));
        rgba[outIdx] = palette[idx * 3] ?? 0;
        rgba[outIdx + 1] = palette[idx * 3 + 1] ?? 0;
        rgba[outIdx + 2] = palette[idx * 3 + 2] ?? 0;
        rgba[outIdx + 3] = trns && idx < trns.length ? trns[idx]! : 255;
      } else {
        rgba[outIdx + 3] = 255;
      }
    }
  }
  return { width, height, data: rgba };
}

export function resizeNearestNeighbor(src: RgbaImage, targetSize: number): RgbaImage {
  const srcSquare = Math.min(src.width, src.height);
  const out = new Uint8Array(targetSize * targetSize * 4);
  for (let y = 0; y < targetSize; y++) {
    const sy = Math.floor((y * srcSquare) / targetSize);
    for (let x = 0; x < targetSize; x++) {
      const sx = Math.floor((x * srcSquare) / targetSize);
      const si = (sy * src.width + sx) * 4;
      const di = (y * targetSize + x) * 4;
      out[di] = src.data[si]!; out[di + 1] = src.data[si + 1]!;
      out[di + 2] = src.data[si + 2]!; out[di + 3] = src.data[si + 3]!;
    }
  }
  return { width: targetSize, height: targetSize, data: out };
}

export function uint8ToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export function base64ToUint8(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

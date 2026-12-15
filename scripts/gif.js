// Minimal animated GIF encoder for scripts/emailArt.html. 63 colors plus one
// "unchanged" index, so later frames only store the pixels that moved.

const BG = [23, 23, 23];
const HUES = [[245, 158, 11], [252, 211, 77], [251, 191, 36], [190, 18, 60]];
// fixed palette: the background blended toward each gradient stop
const PALETTE = [BG];
for (const hue of HUES) {
  for (let i = 1; i <= 15; i++) {
    PALETTE.push(BG.map((c, k) => Math.round(c + (hue[k] - c) * i / 15)));
  }
}
const SAME = 63;

const cache = new Map();
function nearest(r, g, b) {
  const key = (r << 16) | (g << 8) | b;
  let best = cache.get(key);
  if (best === undefined) {
    let min = Infinity;
    PALETTE.forEach(([pr, pg, pb], i) => {
      const d = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
      if (d < min) min = d, best = i;
    });
    cache.set(key, best);
  }
  return best;
}

// GIF-flavored LZW, packed into <=255 byte sub-blocks
function lzw(pixels, out) {
  const CLEAR = 64, END = 65;
  const bytes = [];
  let bits = 0, n = 0, size = 7, next = END + 1, table = new Map();
  const emit = (code) => {
    bits |= code << n;
    for (n += size; n >= 8; n -= 8, bits >>>= 8) bytes.push(bits & 255);
  };
  emit(CLEAR);
  let prefix = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const key = (prefix << 8) | pixels[i], code = table.get(key);
    if (code !== undefined) {
      prefix = code;
      continue;
    }
    emit(prefix);
    if (next === 4096) {
      emit(CLEAR);
      table = new Map(), size = 7, next = END + 1;
    } else {
      if (next === 1 << size) size++;
      table.set(key, next++);
    }
    prefix = pixels[i];
  }
  emit(prefix);
  emit(END);
  if (n) bytes.push(bits & 255);
  out.push(6); // minimum code size
  for (let i = 0; i < bytes.length; i += 255) {
    const block = bytes.slice(i, i + 255);
    out.push(block.length, ...block);
  }
  out.push(0);
}

// frames: ImageData.data arrays. delay is in hundredths of a second.
// deno-lint-ignore no-unused-vars -- called from emailArt.html
function encodeGif(frames, width, height, delay) {
  const out = [];
  const word = (v) => out.push(v & 255, v >> 8);
  const text = (s) => out.push(...[...s].map((c) => c.charCodeAt(0)));
  text("GIF89a");
  word(width), word(height);
  out.push(0xf5, 0, 0); // global color table of 64
  for (let i = 0; i < 64; i++) out.push(...(PALETTE[i] ?? BG));
  out.push(0x21, 0xff, 11);
  text("NETSCAPE2.0");
  out.push(3, 1, 0, 0, 0); // loop forever
  let prev;
  frames.forEach((data) => {
    const index = new Uint8Array(width * height);
    for (let p = 0; p < index.length; p++) {
      index[p] = nearest(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]);
    }
    out.push(0x21, 0xf9, 4, prev ? 5 : 4); // keep canvas, maybe transparent
    word(delay);
    out.push(SAME, 0, 0x2c);
    word(0), word(0), word(width), word(height);
    out.push(0);
    lzw(prev ? index.map((c, i) => c === prev[i] ? SAME : c) : index, out);
    prev = index;
  });
  out.push(0x3b);
  return Uint8Array.from(out);
}

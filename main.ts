import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

// An original illustration: a kitten has adopted a mitten as its winter bed.
// All geometry is authored here. No fonts, images, packages or services are used.
type Color = [number, number, number, number];
type Paint = Color | ((x: number, y: number) => Color);
type Point = [number, number];
const SIZE = 768;
const SCALE = 2;
const SIDE = SIZE * SCALE;
const pixels = new Uint8Array(SIDE * SIDE * 3);
const rgb = (r: number, g: number, b: number, a = 1): Color => [r, g, b, a];
const cream = rgb(255, 239, 210);
const ink = rgb(106, 66, 49);
const clamp = (v: number) => Math.max(0, Math.min(1, v));
function mix(a: Color, b: Color, t: number): Color {
  t = clamp(t);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
}
function blend(ix: number, iy: number, c: Color) {
  const i = (iy * SIDE + ix) * 3;
  const a = clamp(c[3]);
  pixels[i] = Math.round(pixels[i] * (1 - a) + c[0] * a);
  pixels[i + 1] = Math.round(pixels[i + 1] * (1 - a) + c[1] * a);
  pixels[i + 2] = Math.round(pixels[i + 2] * (1 - a) + c[2] * a);
}
function paintAt(p: Paint, x: number, y: number): Color {
  return typeof p === 'function' ? p(x, y) : p;
}
function ellipse(cx: number, cy: number, rx: number, ry: number, p: Paint) {
  const y0 = Math.max(0, Math.floor((cy - ry) * SCALE));
  const y1 = Math.min(SIDE - 1, Math.ceil((cy + ry) * SCALE));
  for (let iy = y0; iy <= y1; iy++) {
    const y = (iy + 0.5) / SCALE;
    const dy = (y - cy) / ry;
    if (Math.abs(dy) > 1) continue;
    const span = rx * Math.sqrt(1 - dy * dy);
    const x0 = Math.max(0, Math.ceil((cx - span) * SCALE - 0.5));
    const x1 = Math.min(SIDE - 1, Math.floor((cx + span) * SCALE - 0.5));
    for (let ix = x0; ix <= x1; ix++) {
      const x = (ix + 0.5) / SCALE;
      blend(ix, iy, paintAt(p, x, y));
    }
  }
}
function glow(cx: number, cy: number, rx: number, ry: number, c: Color) {
  ellipse(cx, cy, rx, ry, (x, y) => {
    const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    return [c[0], c[1], c[2], c[3] * (1 - d) ** 2];
  });
}
function polygon(points: Point[], p: Paint) {
  const low = Math.max(0, Math.floor(Math.min(...points.map(q => q[1])) * SCALE));
  const high = Math.min(SIDE - 1, Math.ceil(Math.max(...points.map(q => q[1])) * SCALE));
  for (let iy = low; iy <= high; iy++) {
    const y = (iy + 0.5) / SCALE;
    const cuts: number[] = [];
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const a = points[j], b = points[i];
      if ((a[1] > y) !== (b[1] > y)) {
        cuts.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
      }
    }
    cuts.sort((a, b) => a - b);
    for (let k = 0; k + 1 < cuts.length; k += 2) {
      const left = Math.max(0, Math.ceil(cuts[k] * SCALE - 0.5));
      const right = Math.min(SIDE - 1, Math.floor(cuts[k + 1] * SCALE - 0.5));
      for (let ix = left; ix <= right; ix++) blend(ix, iy, paintAt(p, (ix + 0.5) / SCALE, y));
    }
  }
}
function curve(start: Point, ...segments: number[][]): Point[] {
  const points: Point[] = [start];
  let a = start;
  for (const s of segments) {
    const steps = Math.max(16, Math.ceil((Math.hypot(s[0] - a[0], s[1] - a[1]) +
      Math.hypot(s[2] - s[0], s[3] - s[1]) + Math.hypot(s[4] - s[2], s[5] - s[3])) / 5));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      points.push([u ** 3 * a[0] + 3 * u * u * t * s[0] + 3 * u * t * t * s[2] + t ** 3 * s[4],
        u ** 3 * a[1] + 3 * u * u * t * s[1] + 3 * u * t * t * s[3] + t ** 3 * s[5]]);
    }
    a = [s[4], s[5]];
  }
  return points;
}
// A stroke is a union of round-ended segments. Blend every covered pixel once,
// so translucent yarn and whiskers keep their intended opacity at joins.
const strokeMarks = new Uint32Array(SIDE * SIDE);
let strokeId = 0;
function stroke(points: Point[], width: number, p: Paint) {
  const r = width / 2, rr = r * r;
  const stamp = ++strokeId;
  for (let k = 1; k < points.length; k++) {
    const a = points[k - 1], b = points[k];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const lengthSquared = dx * dx + dy * dy;
    const x0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - r) * SCALE));
    const x1 = Math.min(SIDE - 1, Math.ceil((Math.max(a[0], b[0]) + r) * SCALE));
    const y0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - r) * SCALE));
    const y1 = Math.min(SIDE - 1, Math.ceil((Math.max(a[1], b[1]) + r) * SCALE));
    for (let iy = y0; iy <= y1; iy++) {
      const y = (iy + 0.5) / SCALE;
      for (let ix = x0; ix <= x1; ix++) {
        const index = iy * SIDE + ix;
        if (strokeMarks[index] === stamp) continue;
        const x = (ix + 0.5) / SCALE;
        const t = lengthSquared === 0 ? 0 : clamp(((x - a[0]) * dx + (y - a[1]) * dy) / lengthSquared);
        if ((x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2 <= rr) {
          strokeMarks[index] = stamp;
          blend(ix, iy, paintAt(p, x, y));
        }
      }
    }
  }
}
const line = (a: Point, b: Point, w: number, p: Paint) => stroke([a, b], w, p);
const fur = (x: number, y: number) => mix(rgb(255, 231, 186), rgb(222, 151, 91),
  clamp((y - 175) / 390) * 0.7 + clamp((x - 320) / 370) * 0.15);
const wool = (x: number, y: number) => mix(rgb(156, 183, 165), rgb(87, 125, 116),
  clamp((y - 440) / 270) * 0.65 + clamp((x - 320) / 500) * 0.2);

// Quiet paper, a soft pool of afternoon light and one grounding shadow.
for (let iy = 0; iy < SIDE; iy++) {
  for (let ix = 0; ix < SIDE; ix++) {
    const x = ix / SCALE, y = iy / SCALE;
    const light = Math.exp(-(((x - 273) / 480) ** 2 + ((y - 236) / 490) ** 2));
    const c = mix(rgb(239, 224, 205), rgb(255, 248, 229), light);
    const i = (iy * SIDE + ix) * 3;
    pixels[i] = Math.round(c[0]); pixels[i + 1] = Math.round(c[1]); pixels[i + 2] = Math.round(c[2]);
  }
}
glow(388, 320, 307, 299, rgb(239, 188, 139, 0.21));
glow(389, 698, 251, 41, rgb(100, 80, 63, 0.16));
glow(397, 690, 190, 22, rgb(100, 80, 63, 0.14));

// A curled tabby tail peeks out of the adopted bed.
const tail = curve([337, 626], [265, 663, 151, 655, 151, 568], [151, 516, 205, 508, 211, 546]);
stroke(tail, 66, rgb(205, 139, 85));
stroke(tail, 56, (x, y) => mix(rgb(244, 187, 119), rgb(255, 220, 168), clamp((640 - y) / 150)));
stroke(curve([161, 594], [171, 592, 183, 587, 190, 581]), 13, rgb(195, 123, 69, 0.72));
stroke(curve([186, 628], [192, 616, 199, 607, 204, 605]), 13, rgb(195, 123, 69, 0.66));
stroke(curve([224, 641], [229, 629, 233, 621, 236, 619]), 12, rgb(195, 123, 69, 0.61));

// The mitten silhouette includes its rounded thumb, hugging the kitten.
const mitten = curve([260, 446], [312, 425, 436, 422, 490, 447],
  [514, 460, 510, 495, 517, 508], [545, 464, 586, 478, 600, 517],
  [620, 562, 584, 592, 539, 605], [527, 668, 484, 701, 401, 704],
  [295, 711, 242, 666, 238, 587], [235, 531, 231, 465, 260, 446]);
polygon(mitten, wool);
stroke(curve([536, 543], [553, 551, 562, 565, 560, 580]), 3, rgb(67, 107, 100, 0.22));
// Broad knitting repeats follow the curvature instead of a flat texture overlay.
for (let row = 0; row < 11; row++) {
  const y = 517 + row * 15;
  for (let col = 0; col < 16; col++) {
    const x = 265 + col * 15;
    const dy = ((x - 383) / 134) ** 2 * 9;
    if (((x - 383) / 139) ** 2 + ((y - 568) / 133) ** 2 > 0.91) continue;
    stroke(curve([x - 4, y - 5 + dy], [x - 4, y - 1 + dy, x - 1, y + 2 + dy, x + 1, y + 5 + dy]),
      2.4, rgb(230, 238, 211, 0.26));
    stroke(curve([x + 6, y - 5 + dy], [x + 6, y - 1 + dy, x + 3, y + 2 + dy, x + 1, y + 5 + dy]),
      2.6, rgb(52, 97, 90, 0.16));
  }
}

// Ears are rounded triangles, with warm translucent inner folds.
polygon(curve([234, 273], [214, 227, 211, 164, 233, 135],
  [253, 133, 296, 169, 314, 203], [301, 232, 274, 263, 234, 273]), fur);
polygon(curve([463, 212], [486, 174, 530, 137, 550, 145],
  [567, 170, 556, 239, 535, 280], [502, 269, 478, 243, 463, 212]), fur);
polygon(curve([242, 225], [230, 194, 230, 167, 237, 155],
  [254, 163, 281, 187, 289, 208], [270, 205, 252, 213, 242, 225]),
  (x, y) => mix(rgb(230, 150, 133), rgb(249, 196, 167), (y - 155) / 85));
polygon(curve([491, 214], [504, 189, 531, 163, 543, 163],
  [549, 184, 541, 218, 534, 239], [520, 224, 508, 217, 491, 214]),
  (x, y) => mix(rgb(226, 151, 133), rgb(249, 196, 167), (y - 155) / 90));

// Small body, large head and low-set eyes give a young, trusting expression.
ellipse(388, 433, 117, 108, fur);
ellipse(390, 445, 78, 83, cream);
ellipse(388, 325, 175, 143, fur);
ellipse(262, 351, 55, 66, fur);
ellipse(513, 350, 56, 66, fur);
glow(337, 277, 151, 100, rgb(255, 248, 216, 0.74));
// Tufts gently break the outline without adding hard fur strokes.
polygon(curve([235, 297], [219, 295, 209, 302, 207, 308],
  [220, 308, 221, 313, 222, 317], [210, 320, 204, 326, 203, 332],
  [216, 329, 221, 334, 223, 339]), fur);
polygon(curve([541, 296], [556, 298, 565, 304, 568, 311],
  [554, 309, 552, 315, 553, 320], [565, 324, 570, 330, 572, 337],
  [558, 332, 552, 337, 551, 341]), fur);
polygon(curve([340, 190], [348, 174, 362, 169, 370, 170],
  [363, 179, 362, 185, 364, 190], [379, 173, 392, 172, 401, 175],
  [393, 181, 391, 188, 392, 192]), rgb(255, 232, 189));

// Tapered tabby markings, deliberately softer than the facial features.
polygon(curve([354, 187], [354, 217, 363, 239, 369, 247],
  [376, 231, 379, 205, 376, 185]), rgb(201, 135, 77, 0.49));
polygon(curve([390, 184], [390, 212, 396, 234, 404, 241],
  [411, 224, 415, 200, 412, 185]), rgb(201, 135, 77, 0.46));
polygon(curve([428, 190], [424, 212, 426, 229, 431, 237],
  [442, 223, 449, 207, 449, 196]), rgb(201, 135, 77, 0.44));
for (const side of [-1, 1]) {
  const cx = 388 + side * 153;
  stroke(curve([cx, 310], [cx - side * 12, 310, cx - side * 20, 316, cx - side * 26, 319]),
    8, rgb(197, 128, 76, 0.42));
  stroke(curve([cx + side * 4, 331], [cx - side * 7, 329, cx - side * 15, 334, cx - side * 19, 336]),
    7, rgb(197, 128, 76, 0.35));
}
// Cream muzzle and cheeks are painted before the eyes.
ellipse(389, 380, 106, 65, rgb(255, 239, 210));
ellipse(352, 382, 46, 34, rgb(255, 246, 223));
ellipse(423, 382, 46, 34, rgb(255, 246, 223));
glow(284, 369, 49, 31, rgb(235, 139, 123, 0.53));
glow(495, 369, 49, 31, rgb(235, 139, 123, 0.49));

function eye(cx: number, cy: number) {
  ellipse(cx, cy, 39, 44, rgb(129, 87, 54, 0.3));
  ellipse(cx, cy + 1, 35.5, 40.5, (x, y) =>
    mix(rgb(48, 49, 37), rgb(119, 128, 84), clamp((y - cy + 28) / 71)));
  ellipse(cx + 1, cy - 5, 23.5, 33, rgb(38, 38, 31));
  glow(cx + 3, cy + 25, 22, 11, rgb(204, 192, 118, 0.69));
  ellipse(cx - 11, cy - 15, 10.5, 12.5, rgb(255, 253, 236));
  ellipse(cx + 12, cy + 9, 4.8, 5.3, rgb(255, 250, 221, 0.94));
  ellipse(cx - 15, cy - 20, 3, 3, rgb(255, 255, 247));
  stroke(curve([cx - 31, cy - 19], [cx - 19, cy - 40, cx + 16, cy - 43, cx + 30, cy - 22]),
    3.2, rgb(91, 62, 43, 0.67));
}
eye(310, 326);
eye(468, 326);
// The tiny nose and relaxed W-shaped smile.
polygon(curve([375, 368], [378, 363, 395, 363, 401, 368],
  [400, 373, 392, 380, 388, 380], [385, 379, 377, 373, 375, 368]), rgb(194, 119, 110));
ellipse(385, 367.5, 5, 1.8, rgb(248, 182, 163));
line([388, 379], [388, 386], 2.4, ink);
stroke(curve([388, 386], [383, 395, 374, 395, 368, 388]), 2.4, ink);
stroke(curve([388, 386], [394, 395, 404, 394, 408, 387]), 2.4, ink);
for (const side of [-1, 1]) {
  for (let k = 0; k < 3; k++) {
    const x = 388 + side * (54 + (k % 2) * 6), y = 377 + k * 8;
    ellipse(x, y, 1.3, 1.3, rgb(157, 119, 89, 0.7));
  }
  stroke(curve([388 + side * 76, 381], [388 + side * 107, 375, 388 + side * 144, 376, 388 + side * 167, 381]),
    1.6, rgb(127, 99, 77, 0.64));
  stroke(curve([388 + side * 79, 391], [388 + side * 112, 394, 388 + side * 141, 402, 388 + side * 157, 412]),
    1.4, rgb(127, 99, 77, 0.53));
}

// A thick rolled cuff overlaps the kitten's chest and the mitten's top edge.
ellipse(385, 485, 135, 33, rgb(64, 100, 91, 0.28));
const cuff = curve([252, 451], [311, 465, 443, 462, 502, 443],
  [513, 449, 517, 476, 505, 491], [440, 515, 310, 517, 250, 493],
  [238, 483, 239, 461, 252, 451]);
polygon(cuff, (x, y) => mix(rgb(192, 207, 181), rgb(133, 164, 143), (y - 449) / 62));
for (let x = 257; x <= 500; x += 10) {
  const d = ((x - 382) / 127) ** 2;
  stroke(curve([x, 462 - d * 11], [x - 4, 472 - d * 6, x - 3, 491 - d * 9, x + 1, 501 - d * 11]),
    3, rgb(79, 119, 102, 0.22));
  stroke(curve([x + 3, 463 - d * 11], [x + 1, 475 - d * 6, x + 2, 489 - d * 9, x + 5, 500 - d * 11]),
    2.7, rgb(235, 239, 209, 0.45));
}

// One relaxed paw hangs over the cuff; the other offers its little toe beans.
glow(464, 486, 43, 31, rgb(57, 87, 73, 0.22));
ellipse(465, 466, 42, 38, fur);
ellipse(465, 475, 37, 30, cream);
stroke(curve([453, 484], [452, 491, 452, 494, 454, 498]), 1.7, rgb(179, 135, 94, 0.6));
stroke(curve([469, 486], [468, 493, 469, 496, 471, 500]), 1.7, rgb(179, 135, 94, 0.6));
const paw = curve([286, 465], [271, 448, 268, 413, 281, 396],
  [289, 388, 297, 391, 302, 398], [307, 379, 321, 379, 327, 394],
  [338, 383, 350, 390, 350, 407], [364, 404, 373, 415, 365, 433],
  [357, 464, 342, 485, 317, 483], [301, 482, 292, 476, 286, 465]);
polygon(paw, fur);
polygon(curve([296, 451], [294, 439, 302, 426, 316, 426],
  [327, 420, 340, 431, 341, 443], [349, 458, 332, 468, 320, 465],
  [307, 470, 292, 462, 296, 451]), rgb(222, 148, 136));
ellipse(288, 413, 8, 11, rgb(232, 165, 149));
ellipse(315, 402, 8, 11, rgb(236, 171, 153));
ellipse(340, 409, 8, 10.5, rgb(230, 159, 145));
ellipse(355, 426, 6, 8, rgb(224, 148, 136));
glow(313, 438, 11, 8, rgb(255, 204, 182, 0.7));

// A small sewn heart makes the borrowed mitten feel loved.
const heart = curve([401, 609], [373, 591, 382, 574, 394, 578],
  [400, 579, 403, 585, 404, 588], [411, 568, 433, 580, 423, 595],
  [418, 602, 408, 607, 401, 609]);
polygon(heart, rgb(220, 161, 139));
stroke(curve([400, 605], [389, 594, 386, 588, 391, 584]), 1.4, rgb(247, 208, 173, 0.7));
for (const [x, y] of [[382, 588], [388, 577], [404, 577], [425, 583], [425, 598], [407, 611]]) {
  line([x - 2, y - 2], [x + 2, y + 2], 1.3, rgb(93, 118, 96, 0.65));
}

// Downsample the 2x canvas for smooth edges, then write a standards-compliant PNG.
const scanlines = Buffer.alloc(SIZE * (1 + SIZE * 3));
for (let y = 0; y < SIZE; y++) {
  const row = y * (SIZE * 3 + 1);
  scanlines[row] = 0;
  for (let x = 0; x < SIZE; x++) {
    for (let c = 0; c < 3; c++) {
      const p = ((y * 2) * SIDE + x * 2) * 3 + c;
      scanlines[row + 1 + x * 3 + c] = Math.round((pixels[p] + pixels[p + 3] +
        pixels[p + SIDE * 3] + pixels[p + SIDE * 3 + 3]) / 4);
    }
  }
}
const crcTable = Array.from({ length: 256 }, (_, n) => {
  for (let j = 0; j < 8; j++) n = (n & 1) ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function chunk(name: string, data: Buffer): Buffer {
  const type = Buffer.from(name, 'ascii');
  let crc = 0xffffffff;
  for (const b of Buffer.concat([type, data])) crc = crcTable[(crc ^ b) & 255] ^ (crc >>> 8);
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0); type.copy(out, 4); data.copy(out, 8);
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, data.length + 8);
  return out;
}
const header = Buffer.alloc(13);
header.writeUInt32BE(SIZE, 0); header.writeUInt32BE(SIZE, 4);
header[8] = 8; header[9] = 2;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', header), chunk('IDAT', deflateSync(scanlines, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
if (png.length > 1048576) throw new Error('Illustration exceeds the competition size cap');
const output = process.argv[2] ?? '/output';
mkdirSync(output, { recursive: true });
writeFileSync(join(output, 'entry.png'), png);
console.log(`entry.png: ${SIZE}x${SIZE}, ${png.length} bytes`);

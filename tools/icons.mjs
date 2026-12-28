// Custom minimalist emblem for Saudi OT 150% & Leave Pay (emerald #1d513f & warm cream #f5f3ec).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay;
  const wx = px - ax, wy = py - ay;
  const len2 = vx * vx + vy * vy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const cx = n * 0.5, cy = n * 0.5;
  const outerR = n * 0.34, stroke = n * 0.055;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const px = x + 0.5, py = y + 0.5;
      const r = Math.hypot(px - cx, py - cy);
      // Clean clock ring with 12-o'clock + 3-o'clock hands & subtle bottom balance bar
      const onRing = Math.abs(r - outerR) < stroke * 0.55 && !(px > cx + n * 0.08 && py < cy - n * 0.08);
      const onVHand = distToSegment(px, py, cx, cy, cx, cy - n * 0.19) < stroke * 0.5;
      const onHHand = distToSegment(px, py, cx, cy, cx + n * 0.16, cy) < stroke * 0.5;
      const onPlusH = distToSegment(px, py, cx + n * 0.15, cy - n * 0.22, cx + n * 0.29, cy - n * 0.22) < stroke * 0.42;
      const onPlusV = distToSegment(px, py, cx + n * 0.22, cy - n * 0.29, cx + n * 0.22, cy - n * 0.15) < stroke * 0.42;
      const ink = onRing || onVHand || onHHand || onPlusH || onPlusV;
      data.writeUIntBE(ink ? 0xf5f3ec : 0x1d513f, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}

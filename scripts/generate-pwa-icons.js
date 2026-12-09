/**
 * Generates every raster icon asset from the Moneyly mark (M "sobra", ver .specs/design/10-style-guide.md, seção 5).
 * Single source of truth: the SVG below mirrors public/logo-moneyly.svg
 * (lime #C6F432 square, black M, radius 17.2%, glyph ~54% of the icon).
 *
 * - rounded master  -> src/app/icon.png, public/logo-moneyly.png
 * - full-bleed mask  -> public/icon-192x192.png, public/icon-512x512.png
 *   (manifest purpose "maskable any": no radius, glyph inside the 80% safe zone)
 * - favicon.ico      -> src/app/favicon.ico (16/32/48, PNG-in-ICO frames;
 *   stroke gets thicker as the icon gets smaller so the 16 px frame does not thin out)
 *
 * ICO is hand-encoded (PNG payload) so no extra dependency is needed —
 * modern browsers accept PNG-compressed ICO entries.
 */
/* eslint-disable @typescript-eslint/no-require-imports */
const sharp = require('sharp');
const path = require('path');

const LIME = '#C6F432';
const INK = '#0B0B0B';

// 17 unidades de largura com o ponto incluído; 278.4 px = 54% de 512.
const glyph = (strokeWidth, dotRadius) => `
  <svg x="116.8" y="116.8" width="278.4" height="278.4" viewBox="3.65 4 17 17" overflow="visible" fill="none" stroke="${INK}"
       stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 19V6l7 8 7-8v7"/>
    <circle cx="19" cy="18" r="${dotRadius}" fill="${INK}" stroke="none"/>
  </svg>`;

const wrap = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">${body}</svg>`;

const roundedWith = (strokeWidth, dotRadius) =>
  wrap(
    `<rect width="512" height="512" rx="88" ry="88" fill="${LIME}"/>${glyph(strokeWidth, dotRadius)}`
  );

const rounded = roundedWith(2.8, 1.7);
const maskable = wrap(`<rect width="512" height="512" fill="${LIME}"/>${glyph(2.8, 1.7)}`);
const favicon48 = rounded;
const favicon32 = roundedWith(3.4, 2.1);
const favicon16 = roundedWith(3.9, 2.1);

const targets = [
  { svg: rounded, size: 512, out: '../src/app/icon.png' },
  { svg: rounded, size: 120, out: '../public/logo-moneyly.png' },
  { svg: maskable, size: 192, out: '../public/icon-192x192.png' },
  { svg: maskable, size: 512, out: '../public/icon-512x512.png' },
];

/** Assemble a multi-size .ico from PNG buffers (PNG-in-ICO). */
function buildIco(images) {
  const count = images.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(count, 4);

  const dir = Buffer.alloc(count * 16);
  let offset = 6 + count * 16;
  const ordered = [];

  images.forEach((img, i) => {
    const e = i * 16;
    dir.writeUInt8(img.size >= 256 ? 0 : img.size, e + 0);
    dir.writeUInt8(img.size >= 256 ? 0 : img.size, e + 1);
    dir.writeUInt8(0, e + 2); // palette
    dir.writeUInt8(0, e + 3); // reserved
    dir.writeUInt16LE(1, e + 4); // color planes
    dir.writeUInt16LE(32, e + 6); // bits per pixel
    dir.writeUInt32LE(img.data.length, e + 8);
    dir.writeUInt32LE(offset, e + 12);
    offset += img.data.length;
    ordered.push(img.data);
  });

  return Buffer.concat([header, dir, ...ordered]);
}

async function run() {
  for (const { svg, size, out } of targets) {
    const outputPath = path.join(__dirname, out);
    await sharp(Buffer.from(svg)).resize(size, size).png().toFile(outputPath);
    console.log(`✅ ${out} (${size}x${size})`);
  }

  const icoSizes = [
    { size: 16, svg: favicon16 },
    { size: 32, svg: favicon32 },
    { size: 48, svg: favicon48 },
  ];
  const frames = [];
  for (const { size, svg } of icoSizes) {
    const data = await sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();
    frames.push({ size, data });
  }
  const icoPath = path.join(__dirname, '../src/app/favicon.ico');
  require('fs').writeFileSync(icoPath, buildIco(frames));
  console.log('✅ ../src/app/favicon.ico (16/32/48)');

  console.log('🎉 Icon assets generated from design-system mark');
}

run().catch((e) => {
  console.error('❌', e);
  process.exit(1);
});

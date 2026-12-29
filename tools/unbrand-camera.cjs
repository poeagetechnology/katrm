/*
 * Removes the maker's name from the Poly Haven "Camera_01" textures (CC0) and puts KATRM in
 * its place. Reads the untouched originals from asset-sources/camera.
 *
 *   npm install --no-save sharp && node tools/unbrand-camera.cjs
 */
const path = require('node:path');
const sharp = require(process.env.SHARP || 'sharp');

const root = path.join(__dirname, '..');
const from = (name) => path.join(root, 'asset-sources/camera', `Camera_01_${name}_2k.jpg`);
const to = (name) => path.join(root, 'public/assets/models/Camera_01/textures', `Camera_01_${name}_2k.jpg`);

/** A flat patch [left, top, width, height] in the colour of the pixel at `at` (or a given one). */
async function patch(file, [left, top, width, height], at) {
  let background = at;
  if (Array.isArray(at)) {
    const { data } = await sharp(file).extract({ left: at[0], top: at[1], width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
    background = { r: data[0], g: data[1], b: data[2] };
  }
  return { input: { create: { width, height, channels: 3, background } }, left, top };
}

const lettering = (width, height, body) => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" fill="#e9e6df" font-family="Arial, sans-serif" font-weight="700">${body}</svg>`,
);

/**
 * The original is heavily "brassed": black paint worn to bright yellow metal on every edge,
 * which reads as a glowing outline. Keep only a trace of that wear, in a duller brass.
 */
async function quietBrass(image) {
  const { data, info } = await image.removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    if (r < 70 || r < b * 1.55 || g < b * 1.18) continue;
    const yellow = Math.min(1, (r / Math.max(1, b) - 1.55) * 1.4);
    const grey = 0.3 * r + 0.59 * g + 0.11 * b;
    // Mostly black paint again, with the brass that is left far less saturated.
    const brass = [r, g, b].map((v) => (v * 0.45 + grey * 0.55) * 0.34 + 14);
    [r, g, b].forEach((v, c) => { data[i + c] = Math.round(v + (brass[c] - v) * yellow); });
  }
  return sharp(data, { raw: info });
}

async function edit(name, patches, extra = []) {
  const layers = await Promise.all(patches.map(([box, at]) => patch(from(name), box, at)));
  let image = sharp(from(name)).composite([...layers, ...extra]);
  if (name.endsWith('diff')) image = await quietBrass(image);
  await image.jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toFile(to(name));
  console.log('wrote', path.relative(root, to(name)));
}

(async () => {
  const flat = { r: 128, g: 128, b: 255 };
  // Lens ring: "LEICA SUMMILUX-M ..." and its serial number.
  const ring = [40, 429, 1150, 30];
  await edit('lens_body_diff', [[ring, [1300, 443]]], [{
    input: lettering(1150, 30, '<text x="34" y="23" font-size="24" letter-spacing="6">KATRM</text><text x="220" y="23" font-size="24" letter-spacing="3">1:1.4/50</text>'),
    left: 40,
    top: 429,
  }]);
  await edit('lens_body_nor_gl', [[ring, flat]]);
  // The ARM maps are half the size of the others.
  const half = (box) => box.map((v) => Math.round(v / 2));
  await edit('lens_body_arm', [[half(ring), half([1300, 443])]]);

  // Bottom plate: the maker's name, town and serial number (printed upside down in this map).
  const maker = [1505, 1170, 240, 122];
  const serial = [1270, 1308, 190, 40];
  const plate = await sharp(lettering(240, 122, '<text x="120" y="62" font-size="42" letter-spacing="8" text-anchor="middle">KATRM</text><text x="120" y="96" font-size="18" letter-spacing="6" text-anchor="middle">ERODE</text>'))
    .rotate(180).png().toBuffer();
  await edit('body_diff', [[maker, [1480, 1230]], [serial, [1480, 1330]]], [{ input: plate, left: maker[0], top: maker[1] }]);
  await edit('body_nor_gl', [[maker, flat], [serial, flat]]);
  await edit('body_arm', [[half(maker), half([1480, 1230])], [half(serial), half([1480, 1330])]]);
})();

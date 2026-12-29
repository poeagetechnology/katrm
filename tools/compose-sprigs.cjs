/**
 * Builds public/assets/textures/leaf/sprigs.webp: two dense banyan twigs made from the
 * scanned leaf beside it (ambientCG LeafSet022, CC0).
 * Usage: node tools/compose-sprigs.cjs   (SHARP=<path to sharp> if it is not installed here.)
 */
const path = require('path');
const sharp = require(process.env.SHARP || 'sharp');

const dir = path.join(__dirname, '..', 'public', 'assets', 'textures', 'leaf');
const SIZE = 512;

let seed = 11;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** Older leaves deeper inside are darker and bluer than the new ones on top. */
async function shade(brightness, saturation, hue) {
  const png = await sharp(path.join(dir, 'leaf.webp')).modulate({ brightness, saturation, hue }).png().toBuffer();
  return `data:image/png;base64,${png.toString('base64')}`;
}

function twig(leaves, offset) {
  const mid = offset + SIZE / 2;
  const bend = (random() - 0.5) * 50;
  // Points along the twig, from the base of the card to near its top.
  const along = (t) => [mid + bend * Math.sin(t * Math.PI), SIZE - 4 - t * SIZE * 0.72];
  const parts = [`<path d="M${mid} ${SIZE} Q${mid + bend * 1.8} ${SIZE * 0.62} ${along(1)[0]} ${along(1)[1]}" stroke="#5d5236" stroke-width="7" fill="none"/>`];
  const count = 34;
  for (let i = 0; i < count; i += 1) {
    const t = Math.min(1, 0.08 + (i / (count - 1)) * 0.92 + (random() - 0.5) * 0.14);
    const [x, y] = along(t);
    const side = random() < 0.5 ? 1 : -1;
    const top = i > count - 5;
    // Leaves turn every way, and crowd into a rosette at the end of the twig.
    const angle = top ? (random() - 0.5) * 90 : side * (8 + random() * 118);
    const layer = i < count * 0.35 ? 0 : i < count * 0.72 ? 1 : 2;
    const length = (100 + random() * 66) * (top ? 0.92 : 1);
    const width = length * (0.52 + random() * 0.12);
    const stalk = 8 + random() * 58;
    const tip = [x + Math.sin((angle * Math.PI) / 180) * stalk, y - Math.cos((angle * Math.PI) / 180) * stalk];
    parts.push(`<path d="M${x} ${y} L${tip[0]} ${tip[1]}" stroke="#6a6438" stroke-width="3"/>`);
    const image = leaves[layer][Math.floor(random() * leaves[layer].length)];
    // A soft shadow separates each leaf from the ones below it.
    parts.push(`<g transform="translate(${tip[0]} ${tip[1]}) rotate(${angle}) scale(${random() < 0.5 ? -1 : 1} 1)">
      <ellipse cx="3" cy="${-length * 0.46}" rx="${width * 0.47}" ry="${length * 0.47}" fill="#0b1605" opacity=".2"/>
      <image href="${image}" x="${-width / 2}" y="${-length}" width="${width}" height="${length}" preserveAspectRatio="none"/></g>`);
  }
  return parts.join('');
}

(async () => {
  const leaves = [
    [await shade(0.6, 0.72, 10), await shade(0.68, 0.7, 2)],
    [await shade(0.78, 0.74, 4), await shade(0.84, 0.72, -2)],
    [await shade(0.95, 0.76, 0), await shade(1.08, 0.72, -4), await shade(0.9, 0.8, 6)],
  ];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${SIZE * 2}" height="${SIZE}">${twig(leaves, 0)}${twig(leaves, SIZE)}</svg>`;
  const { data, info } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

  // Give the empty pixels the colour of the nearest leaf, so smaller mip levels get no pale fringe.
  const { width, height } = info;
  let filled = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i += 1) {
    filled[i] = data[i * 4 + 3] > 120 ? 1 : 0;
    if (!filled[i]) data.fill(0, i * 4, i * 4 + 3);
  }
  for (let pass = 0; pass < 24; pass += 1) {
    const next = filled.slice();
    for (let y = 1; y < height - 1; y += 1) {
      for (let x = 1; x < width - 1; x += 1) {
        const i = y * width + x;
        if (filled[i]) continue;
        const from = [i - 1, i + 1, i - width, i + width].find((j) => filled[j]);
        if (from === undefined) continue;
        data.copy(data, i * 4, from * 4, from * 4 + 3);
        next[i] = 1;
      }
    }
    filled = next;
  }
  for (let i = 0; i < width * height; i += 1) {
    if (filled[i]) continue;
    data.set([52, 76, 30], i * 4);
  }
  await sharp(data, { raw: info }).webp({ quality: 88, alphaQuality: 100, exact: true }).toFile(path.join(dir, 'sprigs.webp'));
  console.log('wrote sprigs.webp', width, height);
})();

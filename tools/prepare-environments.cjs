/**
 * Prepares the photographic surroundings from Poly Haven (CC0):
 *   public/assets/environments/<name>.jpg        4096 x 2048 photograph seen behind the scene
 *   public/assets/environments/<name>-small.jpg  2048 x 1024 for small screens
 *   public/assets/environments/<name>.hdr        512 x 256 light for materials, sun removed
 *   src/three/suns.json                          where that sun was, and how strong
 *
 * Usage: node tools/prepare-environments.cjs <download folder>
 * (SHARP=<path to the sharp package> if it is not installed here.) Missing sources are downloaded.
 */
const fs = require('fs');
const path = require('path');
const sharp = require(process.env.SHARP || 'sharp');

const OUT = path.join(__dirname, '..', 'public', 'assets', 'environments');
const SUNS = path.join(__dirname, '..', 'src', 'three', 'suns.json');
const cache = process.argv[2];
if (!cache) throw new Error('Give a folder for the downloaded originals.');

// `photo: false` means only the light is needed (the studio).
const LIST = [
  { name: 'pretoria_gardens', photo: true },
  { name: 'dry_orchard_meadow', photo: true },
  { name: 'champagne_castle_1', photo: true },
  { name: 'hilly_terrain_01', photo: true },
  { name: 'umhlanga_sunrise', photo: true },
  { name: 'studio_small_09', photo: false },
];

async function fetchTo(url, file) {
  if (fs.existsSync(file)) return;
  const response = await fetch(url, { headers: { 'User-Agent': 'asset-fetch' } });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  fs.writeFileSync(file, Buffer.from(await response.arrayBuffer()));
}

/** Radiance .hdr to linear floats. */
function readHdr(file) {
  const data = fs.readFileSync(file);
  let at = 0;
  const line = () => {
    const end = data.indexOf(10, at);
    const text = data.toString('ascii', at, end);
    at = end + 1;
    return text;
  };
  while (line() !== '');
  const [, height, width] = line().match(/-Y (\d+) \+X (\d+)/).map(Number);
  const out = new Float32Array(width * height * 3);
  const row = Buffer.alloc(width * 4);
  for (let y = 0; y < height; y += 1) {
    if (data[at] !== 2 || data[at + 1] !== 2) throw new Error('Unsupported HDR encoding');
    at += 4;
    for (let channel = 0; channel < 4; channel += 1) {
      for (let x = 0; x < width;) {
        let count = data[at++];
        const run = count > 128;
        if (run) count -= 128;
        for (let i = 0; i < count; i += 1, x += 1) row[x * 4 + channel] = run ? data[at] : data[at++];
        if (run) at += 1;
      }
    }
    for (let x = 0; x < width; x += 1) {
      const e = row[x * 4 + 3];
      const scale = e ? 2 ** (e - 136) : 0;
      for (let c = 0; c < 3; c += 1) out[(y * width + x) * 3 + c] = row[x * 4 + c] * scale;
    }
  }
  return { width, height, data: out };
}

function writeHdr(file, { width, height, data }) {
  const parts = [Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${height} +X ${width}\n`, 'ascii')];
  const row = Buffer.alloc(width * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = data.subarray((y * width + x) * 3, (y * width + x) * 3 + 3);
      const peak = Math.max(r, g, b);
      if (peak < 1e-9) {
        row.fill(0, x * 4, x * 4 + 4);
        continue;
      }
      let e = Math.ceil(Math.log2(peak));
      if (peak / 2 ** e >= 1) e += 1;
      const scale = 256 / 2 ** e;
      row.set([Math.min(255, r * scale), Math.min(255, g * scale), Math.min(255, b * scale), e + 128], x * 4);
    }
    const bytes = [2, 2, width >> 8, width & 255];
    for (let channel = 0; channel < 4; channel += 1) {
      for (let x = 0; x < width; x += 128) {
        const count = Math.min(128, width - x);
        bytes.push(count);
        for (let i = 0; i < count; i += 1) bytes.push(row[(x + i) * 4 + channel]);
      }
    }
    parts.push(Buffer.from(bytes));
  }
  fs.writeFileSync(file, Buffer.concat(parts));
}

function halve({ width, height, data }) {
  const out = { width: width / 2, height: height / 2, data: new Float32Array((width / 2) * (height / 2) * 3) };
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const to = (Math.floor(y / 2) * out.width + Math.floor(x / 2)) * 3;
      for (let c = 0; c < 3; c += 1) out.data[to + c] += data[(y * width + x) * 3 + c] / 4;
    }
  }
  return out;
}

/**
 * Takes everything brighter than `limit` out of the sky and returns it as one sun, so that a
 * directional light can cast its shadows without counting it twice.
 */
function takeSun(image, limit = 12) {
  const { width, height, data } = image;
  const direction = [0, 0, 0];
  const energy = [0, 0, 0];
  let brightest = 0;
  let brightAt = [0, 1, 0];
  for (let y = 0; y < height; y += 1) {
    const lat = (0.5 - (y + 0.5) / height) * Math.PI;
    const solid = ((2 * Math.PI) / width) * (Math.PI / height) * Math.cos(lat);
    for (let x = 0; x < width; x += 1) {
      const phi = ((x + 0.5) / width - 0.5) * Math.PI * 2;
      const toward = [Math.cos(lat) * Math.cos(phi), Math.sin(lat), Math.cos(lat) * Math.sin(phi)];
      const at = (y * width + x) * 3;
      const luminance = 0.2126 * data[at] + 0.7152 * data[at + 1] + 0.0722 * data[at + 2];
      if (lat > 0 && luminance > brightest) {
        brightest = luminance;
        brightAt = toward;
      }
      if (luminance <= limit) continue;
      const keep = limit / luminance;
      const excess = luminance - limit;
      for (let c = 0; c < 3; c += 1) {
        energy[c] += data[at + c] * (1 - keep) * solid;
        data[at + c] *= keep;
        direction[c] += toward[c] * excess * solid;
      }
    }
  }
  const length = Math.hypot(...direction);
  const sun = length > 0.05 ? direction.map((v) => v / length) : brightAt;
  const peak = Math.max(...energy);
  return {
    direction: sun.map((v) => +v.toFixed(4)),
    color: (peak > 0.05 ? energy.map((v) => v / peak) : [1, 0.93, 0.82]).map((v) => +v.toFixed(3)),
    irradiance: +peak.toFixed(2),
  };
}

(async () => {
  fs.mkdirSync(cache, { recursive: true });
  fs.mkdirSync(OUT, { recursive: true });
  const suns = {};
  for (const { name, photo } of LIST) {
    const hdr = path.join(cache, `${name}_1k.hdr`);
    await fetchTo(`https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/${name}_1k.hdr`, hdr);
    const light = halve(readHdr(hdr));
    suns[name] = takeSun(light);
    writeHdr(path.join(OUT, `${name}.hdr`), light);
    if (photo) {
      const original = path.join(cache, `${name}.jpg`);
      await fetchTo(`https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/${name}.jpg`, original);
      for (const [suffix, width, quality] of [['', 4096, 80], ['-small', 2048, 78]]) {
        await sharp(original, { limitInputPixels: false })
          .resize(width, width / 2, { kernel: 'lanczos3' })
          .sharpen({ sigma: 0.6, m1: 0.4, m2: 0.6 })
          .jpeg({ quality, mozjpeg: true })
          .toFile(path.join(OUT, `${name}${suffix}.jpg`));
      }
    }
    console.log(name, JSON.stringify(suns[name]));
  }
  fs.writeFileSync(SUNS, `${JSON.stringify(suns, null, 2)}\n`);
})();

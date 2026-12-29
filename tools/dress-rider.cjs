/*
 * Dresses the generic CC0 character in asset-sources/rider/ for cycling and writes the
 * files the site loads. Run once after changing anything here:
 *
 *   npm install --no-save sharp && node tools/dress-rider.cjs
 *
 * It repaints the texture by where each texel sits on the body (jersey, bib shorts,
 * gloves, socks, shoes) and reshapes the bare feet into cycling shoes. The skeleton,
 * skinning weights and the KATRM_Pedal animation are left exactly as they were.
 */
const fs = require('fs');
const path = require('path');
const sharp = require(process.env.SHARP || 'sharp');

const ROOT = path.join(__dirname, '..');
const JOBS = [
  { from: 'KATRM-rider.glb', to: 'rider.glb', size: 2048, detail: 1024 },
  { from: 'KATRM-rider-mobile.glb', to: 'rider-mobile.glb', size: 1024, detail: 512 },
];

const TYPES = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const PARTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

function read(file) {
  const data = fs.readFileSync(file);
  const jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.slice(20, 20 + jsonLength).toString());
  const start = 20 + jsonLength + 8;
  const bin = Buffer.from(data.slice(start, start + data.readUInt32LE(20 + jsonLength)));
  return { json, bin };
}

/** Reads an accessor into a plain array; `write` puts floats back where they came from. */
function accessor({ json, bin }, index) {
  const a = json.accessors[index];
  const view = json.bufferViews[a.bufferView];
  const Type = TYPES[a.componentType];
  const parts = PARTS[a.type];
  const stride = view.byteStride || parts * Type.BYTES_PER_ELEMENT;
  const start = (view.byteOffset || 0) + (a.byteOffset || 0);
  const out = new Float64Array(a.count * parts);
  const scale = a.normalized ? (a.componentType === 5121 ? 255 : 65535) : 1;
  const get = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  for (let i = 0; i < a.count; i += 1) {
    for (let c = 0; c < parts; c += 1) out[i * parts + c] = bin[get](start + i * stride + c * Type.BYTES_PER_ELEMENT) / scale;
  }
  return {
    data: out,
    write() {
      for (let i = 0; i < a.count; i += 1) {
        for (let c = 0; c < parts; c += 1) bin.writeFloatLE(out[i * parts + c], start + i * stride + c * 4);
      }
      if (a.min) {
        a.min = Array.from({ length: parts }, (_, c) => Math.min(...out.filter((_, i) => i % parts === c)));
        a.max = Array.from({ length: parts }, (_, c) => Math.max(...out.filter((_, i) => i % parts === c)));
      }
    },
  };
}

/** Writes the GLB again, with `images` (by image index) replaced. */
function write(file, { json, bin }, images) {
  const chunks = [];
  let offset = 0;
  json.bufferViews.forEach((view, i) => {
    const imageIndex = json.images.findIndex((image) => image.bufferView === i);
    const bytes = images[imageIndex] ?? bin.slice(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    view.byteOffset = offset;
    view.byteLength = bytes.length;
    const padded = Buffer.alloc(Math.ceil(bytes.length / 4) * 4);
    bytes.copy(padded);
    chunks.push(padded);
    offset += padded.length;
  });
  const body = Buffer.concat(chunks);
  json.buffers = [{ byteLength: body.length }];
  json.asset.copyright = 'Man Base Character - Grab3D, CC0 1.0. Cycling pose, loop, LODs, kit and shoes created for KATRM.';
  let text = JSON.stringify(json);
  text += ' '.repeat((4 - (Buffer.byteLength(text) % 4)) % 4);
  const head = Buffer.alloc(12);
  const jsonHead = Buffer.alloc(8);
  const binHead = Buffer.alloc(8);
  head.write('glTF');
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(12 + 8 + Buffer.byteLength(text) + 8 + body.length, 8);
  jsonHead.writeUInt32LE(Buffer.byteLength(text), 0);
  jsonHead.write('JSON', 4);
  binHead.writeUInt32LE(body.length, 0);
  binHead.write('BIN\0', 4);
  fs.writeFileSync(file, Buffer.concat([head, jsonHead, Buffer.from(text), binHead, body]));
}

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/**
 * Turns each bare foot into a shoe: every vertex is pushed out to a smooth shell
 * fitted around the foot slice by slice, which closes the gaps between the toes.
 */
function shoeFeet(position, footWeight) {
  const count = position.length / 3;
  [1, -1].forEach((side) => {
    const members = [];
    for (let v = 0; v < count; v += 1) {
      if (position[v * 3] * side > 0 && position[v * 3 + 1] < 0.14 && footWeight[v] > 0.05) members.push(v);
    }
    // The foot's own axis, from heel to toe, in the ground plane.
    const low = members.filter((v) => position[v * 3 + 1] < 0.06);
    const mean = (list, c) => list.reduce((sum, v) => sum + position[v * 3 + c], 0) / list.length;
    const cx = mean(low, 0);
    const cz = mean(low, 2);
    const front = low.filter((v) => position[v * 3 + 2] > cz + 0.04);
    const back = low.filter((v) => position[v * 3 + 2] < cz - 0.04);
    let ax = mean(front, 0) - mean(back, 0);
    let az = mean(front, 2) - mean(back, 2);
    const length = Math.hypot(ax, az);
    ax /= length;
    az /= length;
    const local = (v) => {
      const x = position[v * 3] - cx;
      const z = position[v * 3 + 2] - cz;
      return [x * az - z * ax, position[v * 3 + 1], x * ax + z * az]; // lateral, up, along
    };
    const along = low.map((v) => local(v)[2]);
    const heel = Math.min(...along);
    const toe = Math.max(...along);
    const SLICES = 14;
    const slices = Array.from({ length: SLICES }, () => ({ min: 9, max: -9, top: 0 }));
    const sliceOf = (s) => clamp((s - heel) / (toe - heel)) * (SLICES - 1);
    low.forEach((v) => {
      const [x, y, s] = local(v);
      const slice = slices[Math.round(sliceOf(s))];
      slice.min = Math.min(slice.min, x);
      slice.max = Math.max(slice.max, x);
      slice.top = Math.max(slice.top, y);
    });
    // Smooth the outline so that no single toe shows through.
    for (let pass = 0; pass < 3; pass += 1) {
      const copy = slices.map((slice) => ({ ...slice }));
      for (let i = 1; i < SLICES - 1; i += 1) {
        ['min', 'max', 'top'].forEach((key) => { slices[i][key] = (copy[i - 1][key] + copy[i][key] * 2 + copy[i + 1][key]) / 4; });
      }
    }
    const shape = (s) => {
      const f = sliceOf(s);
      const i = Math.min(SLICES - 2, Math.floor(f));
      const t = f - i;
      const mix = (key) => slices[i][key] * (1 - t) + slices[i + 1][key] * t;
      const t01 = f / (SLICES - 1);
      // Rounded heel and toe.
      const round = Math.sqrt(clamp(1 - (Math.max(0, Math.abs(t01 - 0.5) - 0.36) / 0.155) ** 2, 0.12, 1));
      return { mid: (mix('min') + mix('max')) / 2, half: ((mix('max') - mix('min')) / 2 + 0.006) * round, top: clamp(mix('top') + 0.006, 0.042, 0.105) };
    };
    members.forEach((v) => {
      const [x, y, s] = local(v);
      const { mid, half, top } = shape(s);
      const qx = (x - mid) / half;
      const qy = (y - top * 0.42) / (top * (y < top * 0.42 ? 0.42 : 0.58));
      const r = (Math.abs(qx) ** 3 + Math.abs(qy) ** 3) ** (1 / 3) || 1;
      const keep = step(0.065, 0.105, y); // blend back into the ankle
      const nx = x + (mid + (x - mid) / r - x) * (1 - keep);
      const ny = y + (top * 0.42 + (y - top * 0.42) / r - y) * (1 - keep);
      const ns = s + (clamp(s, heel - 0.004, toe + 0.006) - s);
      position[v * 3] = cx + nx * az + ns * ax;
      position[v * 3 + 1] = Math.max(0, ny);
      position[v * 3 + 2] = cz - nx * ax + ns * az;
    });
  });
}

/** Recomputes normals for the reshaped vertices, treating seam duplicates as one. */
function renormalise(position, normal, index, changed) {
  const key = (v) => `${position[v * 3].toFixed(4)},${position[v * 3 + 1].toFixed(4)},${position[v * 3 + 2].toFixed(4)}`;
  const sums = new Map();
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
    const u = [0, 1, 2].map((k) => position[b * 3 + k] - position[a * 3 + k]);
    const w = [0, 1, 2].map((k) => position[c * 3 + k] - position[a * 3 + k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    [a, b, c].forEach((v) => {
      if (!changed[v]) return;
      const id = key(v);
      const sum = sums.get(id) ?? [0, 0, 0];
      n.forEach((value, k) => { sum[k] += value; });
      sums.set(id, sum);
    });
  }
  for (let v = 0; v < changed.length; v += 1) {
    if (!changed[v]) continue;
    const sum = sums.get(key(v));
    if (!sum) continue;
    const length = Math.hypot(...sum) || 1;
    sum.forEach((value, k) => { normal[v * 3 + k] = value / length; });
  }
}

async function lettering(text, width, height, size) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#000"/>
    <text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="800" font-size="${size}" letter-spacing="${size * 0.04}" fill="#fff">${text}</text></svg>`;
  const data = await sharp(Buffer.from(svg)).greyscale().raw().toBuffer();
  return (u, v) => (u < 0 || u >= 1 || v < 0 || v >= 1 ? 0 : data[Math.floor(v * height) * width + Math.floor(u * width)] / 255);
}

/** Which way a palm faces, where its knuckles are, and the centre the fingers curl round. */
function gripOf({ side, wrist, axis, length }) {
  const inward = [-side, 0, 0];
  const lean = inward.reduce((sum, value, c) => sum + value * axis[c], 0);
  const palm = inward.map((value, c) => value - axis[c] * lean);
  const size = Math.hypot(...palm);
  palm.forEach((value, c) => { palm[c] = value / size; });
  const knuckle = length * 0.46;
  const bend = 3.0 / (length - knuckle); // radians per metre along the fingers
  return { palm, knuckle, bend, centre: wrist.map((value, c) => value + axis[c] * knuckle + palm[c] / bend) };
}

/**
 * Bends each hand from its knuckles towards the palm, so that the fingers wrap the bar.
 * In the rest pose the arms hang down and the palms face the body.
 */
function curlFingers(position, weight, hands) {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const hand of hands) {
    const { side, wrist, axis } = hand;
    const { palm, knuckle, bend } = gripOf(hand);
    for (let v = 0; v < position.length / 3; v += 1) {
      if (position[v * 3] * side <= 0 || weight[v] < 0.5) continue;
      const from = [0, 1, 2].map((c) => position[v * 3 + c] - wrist[c]);
      const along = dot(from, axis);
      if (along <= knuckle) continue;
      const depth = dot(from, palm);
      const across = from.map((value, c) => value - axis[c] * along - palm[c] * depth);
      const angle = Math.min(3.3, (along - knuckle) * bend);
      // The middle of the finger follows an arc; its thickness turns with it.
      const radius = 1 / bend;
      const out = Math.sin(angle) * radius - depth * Math.sin(angle);
      const down = (1 - Math.cos(angle)) * radius + depth * Math.cos(angle);
      for (let c = 0; c < 3; c += 1) {
        const bent = wrist[c] + axis[c] * (knuckle + out) + palm[c] * down + across[c];
        position[v * 3 + c] += (bent - position[v * 3 + c]) * Math.min(1, (weight[v] - 0.5) * 3);
      }
    }
  }
}

const COLOUR = {
  forest: [23, 61, 49], ivory: [242, 240, 232], sage: [131, 153, 128], gold: [179, 147, 88], black: [23, 25, 27], shoe: [236, 234, 227], sole: [28, 30, 32],
};

async function dress({ from, to, size, detail }) {
  const model = read(path.join(ROOT, 'asset-sources', 'rider', from));
  const { json, bin } = model;
  const primitive = json.meshes[0].primitives[0];
  const position = accessor(model, primitive.attributes.POSITION);
  const normal = accessor(model, primitive.attributes.NORMAL);
  const uv = accessor(model, primitive.attributes.TEXCOORD_0).data;
  const joints = accessor(model, primitive.attributes.JOINTS_0).data;
  const weights = accessor(model, primitive.attributes.WEIGHTS_0).data;
  const index = accessor(model, primitive.indices).data;
  const names = json.skins[0].joints.map((i) => json.nodes[i].name);
  const count = position.data.length / 3;

  const weightOn = (pattern) => {
    const out = new Float32Array(count);
    for (let v = 0; v < count; v += 1) {
      for (let c = 0; c < 4; c += 1) if (pattern.test(names[joints[v * 4 + c]])) out[v] += weights[v * 4 + c];
    }
    return out;
  };
  const hand = weightOn(/Hand$/);
  const fore = weightOn(/ForeArm$/);
  const head = weightOn(/^(Head|head_end|headfront)$/);
  const foot = weightOn(/(Foot|ToeBase)$/);

  // Where the wrists are, and which way the fingers point, from the hand mesh itself.
  const hands = [1, -1].map((side) => {
    const points = [];
    for (let v = 0; v < count; v += 1) if (position.data[v * 3] * side > 0 && hand[v] > 0.6) points.push(v);
    const top = Math.max(...points.map((v) => position.data[v * 3 + 1]));
    const bottom = Math.min(...points.map((v) => position.data[v * 3 + 1]));
    const centre = (lo, hi) => {
      const list = points.filter((v) => position.data[v * 3 + 1] >= lo && position.data[v * 3 + 1] <= hi);
      return [0, 1, 2].map((c) => list.reduce((sum, v) => sum + position.data[v * 3 + c], 0) / list.length);
    };
    const wrist = centre(top - 0.03, top);
    const tip = centre(bottom, bottom + 0.03);
    const axis = tip.map((value, c) => value - wrist[c]);
    const length = Math.hypot(...axis);
    return { side, wrist, axis: axis.map((value) => value / length), length };
  });

  // ---- Shoes: change the shape before painting, so the paint follows it ----
  const before = Float64Array.from(position.data);
  shoeFeet(position.data, foot);
  const changed = new Uint8Array(count);
  for (let v = 0; v < count; v += 1) {
    if (Math.abs(position.data[v * 3] - before[v * 3]) + Math.abs(position.data[v * 3 + 1] - before[v * 3 + 1]) + Math.abs(position.data[v * 3 + 2] - before[v * 3 + 2]) > 1e-5) changed[v] = 1;
  }
  renormalise(position.data, normal.data, index, changed);
  position.write();
  normal.write();

  // ---- What each vertex wears: the shirt (light grey), the shorts (dark grey) or bare skin ----
  const material = json.materials[0];
  const imageOf = (texture) => json.textures[texture.index].source;
  const bytes = (i) => {
    const view = json.bufferViews[json.images[i].bufferView];
    return bin.slice(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
  };
  const pixels = (i) => sharp(bytes(i)).resize(size, size).removeAlpha().raw().toBuffer();
  const colourImage = imageOf(material.pbrMetallicRoughness.baseColorTexture);
  const roughImage = imageOf(material.pbrMetallicRoughness.metallicRoughnessTexture);
  const normalImage = imageOf(material.normalTexture);
  const [colour, rough, bumps] = await Promise.all([pixels(colourImage), pixels(roughImage), pixels(normalImage)]);

  const sample = (u, v) => {
    const at = (clamp(Math.floor(v * size), 0, size - 1) * size + clamp(Math.floor(u * size), 0, size - 1)) * 3;
    return [colour[at], colour[at + 1], colour[at + 2]];
  };
  const votes = Array.from({ length: count }, () => [0, 0, 0]);
  const neighbours = Array.from({ length: count }, () => new Set());
  for (let i = 0; i < index.length; i += 3) {
    const v = [index[i], index[i + 1], index[i + 2]];
    const mid = [0, 1].map((c) => (uv[v[0] * 2 + c] + uv[v[1] * 2 + c] + uv[v[2] * 2 + c]) / 3);
    v.forEach((k) => {
      // Sample a little inside the triangle, clear of the gaps in the atlas.
      const [r, g, b] = sample(uv[k * 2] * 0.6 + mid[0] * 0.4, uv[k * 2 + 1] * 0.6 + mid[1] * 0.4);
      const light = 0.3 * r + 0.59 * g + 0.11 * b;
      const high = Math.max(r, g, b);
      const grey = (high - Math.min(r, g, b)) / (high || 1) < 0.18;
      votes[k][grey ? (light > 85 ? 0 : 1) : 2] += 1;
      v.forEach((other) => { if (other !== k) neighbours[k].add(other); });
    });
  }
  // Seam duplicates share one opinion, then neighbours smooth out stray stitches.
  const places = new Map();
  for (let v = 0; v < count; v += 1) {
    const id = `${position.data[v * 3].toFixed(4)},${position.data[v * 3 + 1].toFixed(4)},${position.data[v * 3 + 2].toFixed(4)}`;
    if (!places.has(id)) places.set(id, []);
    places.get(id).push(v);
  }
  let worn = votes.map((v) => v.map((n) => n / (v[0] + v[1] + v[2] || 1)));
  for (let pass = 0; pass < 4; pass += 1) {
    places.forEach((same) => {
      const sum = [0, 0, 0];
      same.forEach((v) => {
        worn[v].forEach((value, c) => { sum[c] += value; });
        neighbours[v].forEach((other) => worn[other].forEach((value, c) => { sum[c] += value * 0.35; }));
      });
      const total = sum[0] + sum[1] + sum[2] || 1;
      same.forEach((v) => { worn[v] = sum.map((value) => value / total); });
    });
  }
  const shirt = Float32Array.from(worn, (w) => w[0]);
  const shorts = Float32Array.from(worn, (w) => w[1]);

  // ---- Paint ----
  const name = await lettering('KATRM', 1024, 256, 210);
  const town = await lettering('ERODE', 1024, 192, 120);
  const covered = new Uint8Array(size * size);

  const paint = (at, rgb, shade) => { for (let c = 0; c < 3; c += 1) colour[at * 3 + c] = clamp(rgb[c] * shade, 0, 255); };
  const finish = (at, roughness) => { rough[at * 3 + 1] = roughness * 255; rough[at * 3 + 2] = 0; };

  const texel = (at, p, n, w) => {
    const [x, y, z] = p;
    const r = colour[at * 3];
    const g = colour[at * 3 + 1];
    const b = colour[at * 3 + 2];
    const light = 0.3 * r + 0.59 * g + 0.11 * b;
    const isShirt = w.shirt > 0.5 && y > 0.86;
    const isShorts = !isShirt && w.shirt + w.shorts > 0.5 && y > 0.4 && y < 1.15;
    covered[at] = 1;
    rough[at * 3 + 2] = 0;

    // Fingerless gloves: palm, back of the hand and the first finger joints.
    if (w.hand + w.fore > 0.5 && y < 1.08) {
      const h = hands[x > 0 ? 0 : 1];
      const t = h.axis.reduce((sum, value, c) => sum + value * (p[c] - h.wrist[c]), 0);
      if (t > -0.028 && t < h.length * 0.6) {
        const cuff = t < -0.006;
        const panel = !cuff && t > 0.01 && t < 0.055 && n[0] * h.side > 0.45;
        paint(at, cuff ? COLOUR.forest : panel ? COLOUR.sage : COLOUR.black, clamp(light / 190, 0.75, 1.2));
        finish(at, 0.62);
        return;
      }
    }
    if (w.head > 0.3 || y > 1.52) { finish(at, 0.6); return; }

    // Shoes: white uppers, a dark sole and heel, one forest strap.
    if (w.foot > 0.35 && y < 0.098) {
      const sole = y < 0.017;
      const strap = y > 0.05 && z > -0.02 && z < 0.012;
      const heel = z < -0.085;
      paint(at, sole || heel ? COLOUR.sole : strap ? COLOUR.forest : y < 0.024 ? COLOUR.gold : COLOUR.shoe, 0.97);
      finish(at, sole ? 0.75 : 0.34);
      bumps[at * 3] = 128;
      bumps[at * 3 + 1] = 128;
      bumps[at * 3 + 2] = 255;
      return;
    }
    // Socks
    if (y < 0.235) {
      paint(at, y > 0.2 && y < 0.214 ? COLOUR.forest : COLOUR.ivory, 0.93 + 0.05 * Math.sin(Math.atan2(n[2], n[0]) * 46));
      finish(at, 0.85);
      return;
    }
    // Jersey: the shirt is the light grey cloth.
    if (isShirt) {
      // Keep the folds of the source cloth, but gently.
      const shade = clamp(1 + (light / 148 - 1) * 0.55, 0.8, 1.14);
      const arm = Math.abs(x) > 0.19 && y < 1.43;
      let rgb = COLOUR.forest;
      if (y > 1.405) rgb = COLOUR.ivory;
      else if (y > 1.392) rgb = COLOUR.gold;
      else if (arm && y < 1.262) rgb = COLOUR.ivory;
      else if (!arm && Math.abs(x) > 0.128) rgb = COLOUR.sage;
      else if (y < 0.985) rgb = COLOUR.black;
      else if (Math.abs(n[2]) > 0.3) {
        // Lettering on the chest and the back. Seen from behind, left and right swap.
        const front = n[2] > 0;
        const u = 0.5 + (front ? x : -x) / (front ? 0.21 : 0.25);
        const ink = name(u, (1.362 - y) / 0.063);
        const small = front ? 0 : town(u, (1.292 - y) / 0.047);
        const mix = Math.max(ink, small);
        if (mix > 0) rgb = COLOUR.forest.map((value, c) => value + ((ink >= small ? COLOUR.ivory : COLOUR.gold)[c] - value) * mix);
      }
      paint(at, rgb, shade);
      finish(at, 0.74);
      return;
    }
    // Bib shorts
    if (isShorts) {
      paint(at, y < 0.505 ? COLOUR.forest : COLOUR.black, clamp(1 + (light / 62 - 1) * 0.3, 0.88, 1.18));
      finish(at, 0.58);
      return;
    }
    finish(at, 0.52); // skin and hair
  };

  for (let i = 0; i < index.length; i += 3) {
    const v = [index[i], index[i + 1], index[i + 2]];
    const q = v.map((k) => [uv[k * 2] * size, uv[k * 2 + 1] * size]);
    const area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]);
    if (!area) continue;
    const x0 = Math.max(0, Math.floor(Math.min(q[0][0], q[1][0], q[2][0])) - 1);
    const x1 = Math.min(size - 1, Math.ceil(Math.max(q[0][0], q[1][0], q[2][0])) + 1);
    const y0 = Math.max(0, Math.floor(Math.min(q[0][1], q[1][1], q[2][1])) - 1);
    const y1 = Math.min(size - 1, Math.ceil(Math.max(q[0][1], q[1][1], q[2][1])) + 1);
    for (let py = y0; py <= y1; py += 1) {
      for (let px = x0; px <= x1; px += 1) {
        const at = py * size + px;
        if (covered[at]) continue;
        const cx = px + 0.5;
        const cy = py + 0.5;
        const b1 = ((cx - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (cy - q[0][1])) / area;
        const b2 = ((q[1][0] - q[0][0]) * (cy - q[0][1]) - (cx - q[0][0]) * (q[1][1] - q[0][1])) / area;
        const b0 = 1 - b1 - b2;
        if (b0 < -0.02 || b1 < -0.02 || b2 < -0.02) continue;
        const mix = (array, size_, c) => array[v[0] * size_ + c] * b0 + array[v[1] * size_ + c] * b1 + array[v[2] * size_ + c] * b2;
        texel(
          at,
          [0, 1, 2].map((c) => mix(position.data, 3, c)),
          [0, 1, 2].map((c) => mix(normal.data, 3, c)),
          { hand: mix(hand, 1, 0), fore: mix(fore, 1, 0), head: mix(head, 1, 0), foot: mix(foot, 1, 0), shirt: mix(shirt, 1, 0), shorts: mix(shorts, 1, 0) },
        );
      }
    }
  }

  // Spread the edge colours into the gaps so that seams stay clean at a distance.
  for (let pass = 0; pass < 8; pass += 1) {
    const grown = [];
    for (let at = 0; at < size * size; at += 1) {
      if (covered[at]) continue;
      const near = [at - 1, at + 1, at - size, at + size].find((n) => n >= 0 && n < size * size && covered[n]);
      if (near === undefined) continue;
      [colour, rough, bumps].forEach((image) => { for (let c = 0; c < 3; c += 1) image[at * 3 + c] = image[near * 3 + c]; });
      grown.push(at);
    }
    grown.forEach((at) => { covered[at] = 1; });
  }

  // Close the fingers round the handlebar. There are no finger bones, so the rest shape is bent.
  const open = Float64Array.from(position.data);
  curlFingers(position.data, hand, hands);
  const curled = new Uint8Array(count);
  for (let v = 0; v < count; v += 1) {
    if (Math.abs(position.data[v * 3] - open[v * 3]) + Math.abs(position.data[v * 3 + 1] - open[v * 3 + 1]) + Math.abs(position.data[v * 3 + 2] - open[v * 3 + 2]) > 1e-5) curled[v] = 1;
  }
  renormalise(position.data, normal.data, index, curled);
  position.write();
  normal.write();
  // Where each closed hand holds: the site puts the handlebar there.
  json.asset.extras = { grips: Object.fromEntries(hands.map((h) => [h.side > 0 ? 'left' : 'right', gripOf(h).centre.map((v) => +v.toFixed(5))])) };

  const jpeg = (data, width, quality) => sharp(data, { raw: { width: size, height: size, channels: 3 } }).resize(width, width).jpeg({ quality, mozjpeg: true }).toBuffer();
  const images = [];
  images[colourImage] = await jpeg(colour, size, 86);
  images[roughImage] = await jpeg(rough, detail / 2, 80);
  images[normalImage] = await jpeg(bumps, detail, 88);
  fs.mkdirSync(path.join(ROOT, 'public', 'assets', 'models', 'rider'), { recursive: true });
  const out = path.join(ROOT, 'public', 'assets', 'models', 'rider', to);
  write(out, model, images);
  console.log(to, `${(fs.statSync(out).size / 1e6).toFixed(2)} MB, reshaped ${changed.reduce((a, b) => a + b, 0)} foot vertices`);
}

(async () => { for (const job of JOBS) await dress(job); })();

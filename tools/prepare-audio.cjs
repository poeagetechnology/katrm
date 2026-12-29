/*
 * Turns the two recordings in asset-sources/audio into the site's sound files:
 * a seamless leaf-rustle loop and separate sparrow calls. Decoding happens in a
 * headless browser, so no audio tools need to be installed.
 *
 *   npm install --no-save playwright-core && node tools/prepare-audio.cjs
 *
 * Credits and licences: public/assets/CREDITS.md
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');

const root = path.join(__dirname, '..');
const source = (name) => fs.readFileSync(path.join(root, 'asset-sources/audio', name)).toString('base64');
const out = path.join(root, 'public/assets/audio');
const RATE = 32000;

function wav(samples) {
  const data = Buffer.alloc(44 + samples.length * 2);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + samples.length * 2, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(RATE, 24);
  data.writeUInt32LE(RATE * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  return data;
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  const page = await browser.newPage();
  // Decode, mix to mono, resample and filter out rumble.
  const decode = (base64, highpass) => page.evaluate(async ({ base64, highpass, RATE }) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const audio = await new AudioContext().decodeAudioData(bytes.buffer);
    const offline = new OfflineAudioContext(1, Math.ceil(audio.duration * RATE), RATE);
    const node = offline.createBufferSource();
    node.buffer = audio;
    const filter = offline.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;
    node.connect(filter).connect(offline.destination);
    node.start();
    return Array.from((await offline.startRendering()).getChannelData(0));
  }, { base64, highpass, RATE });

  const peak = (s) => s.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-6);
  const rms = (s) => Math.sqrt(s.reduce((m, v) => m + v * v, 0) / s.length);
  fs.mkdirSync(out, { recursive: true });

  // ---- Leaves: overlap the tail onto the head so the loop has no seam ----
  const leaves = await decode(source('Rustling_leaves_(Gravity_Sound).wav'), 120);
  const fade = RATE * 2;
  const length = leaves.length - fade;
  const loop = leaves.slice(0, length);
  for (let i = 0; i < fade; i += 1) {
    const t = (i / fade) * (Math.PI / 2);
    loop[i] = leaves[i] * Math.sin(t) + leaves[length + i] * Math.cos(t);
  }
  const level = Math.min(0.07 / rms(loop), 0.95 / peak(loop));
  fs.writeFileSync(path.join(out, 'leaves.wav'), wav(loop.map((v) => v * level)));
  console.log('leaves.wav', (length / RATE).toFixed(1), 's');

  // ---- Sparrow: cut the recording into single calls ----
  const birds = await decode(source('House_Sparrow.ogg'), 1400);
  const step = RATE / 100;
  const loud = [];
  for (let i = 0; i < birds.length; i += step) loud.push(rms(birds.slice(i, i + step)));
  const floor = [...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.3)];
  const threshold = Math.max(floor * 3, Math.max(...loud) * 0.12);
  const calls = [];
  loud.forEach((value, i) => {
    if (value < threshold) return;
    const last = calls[calls.length - 1];
    if (last && i - last[1] < 25 && i - last[0] < 180) last[1] = i;
    else calls.push([i, i]);
  });
  const clips = calls
    .filter(([a, b]) => b - a >= 6)
    .map(([a, b]) => birds.slice(Math.max(0, (a - 4) * step), Math.min(birds.length, (b + 14) * step)))
    .sort((a, b) => peak(b) - peak(a))
    .slice(0, 6);
  clips.forEach((clip, n) => {
    const gain = 0.8 / peak(clip);
    const edge = RATE * 0.03;
    const shaped = clip.map((v, i) => v * gain * Math.min(1, i / edge, (clip.length - 1 - i) / edge));
    fs.writeFileSync(path.join(out, `sparrow-${n + 1}.wav`), wav(shaped));
    console.log(`sparrow-${n + 1}.wav`, (clip.length / RATE).toFixed(2), 's');
  });
  await browser.close();
})();

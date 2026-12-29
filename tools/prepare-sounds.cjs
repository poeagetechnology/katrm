/**
 * Cuts the recorded sound effects down to what the site plays.
 *
 *   node tools/prepare-sounds.cjs <source folder>
 *
 * <source folder> holds one folder per download (see SOURCES); nothing is fetched here.
 * Needs playwright-core (PLAYWRIGHT=<path> if it is not installed) and Microsoft Edge,
 * whose decoder reads Ogg and FLAC. Writes mono 22.05 kHz WAV to public/assets/audio/fx.
 * Credits and licences are in public/assets/CREDITS.md.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');

const RATE = 22050;
// from/to in seconds of the source; peak is the level after trimming; loop = crossfade seconds.
const SOURCES = [
  { out: 'soil', src: 'steps/files/mud02.ogg', from: 0, to: 0.24, peak: 0.6, lowpass: 2600 },
  { out: 'gravel', src: 'steps/files/gravel.ogg', from: 0, to: 0.66, peak: 0.5 },
  { out: 'clink', src: 'metalwood/files/metal_hit_03.ogg', from: 0, to: 0.4, peak: 0.45 },
  { out: 'stone-1', src: 'sfx2/files/sfx100v2_stones_01.ogg', from: 0, to: 0.45, peak: 0.55 },
  { out: 'stone-2', src: 'sfx2/files/sfx100v2_stones_02.ogg', from: 0, to: 0.5, peak: 0.55 },
  { out: 'wood-1', src: 'metalwood/files/wood_hammer_02.ogg', from: 0, to: 0.22, peak: 0.5 },
  { out: 'wood-2', src: 'metalwood/files/wood_hit_02.ogg', from: 0, to: 0.36, peak: 0.5 },
  { out: 'focus', src: 'sfx2/files/sfx100v2_switch_01.ogg', from: 0, to: 0.12, peak: 0.28, lowpass: 5000 },
  { out: 'tick', src: 'sfx2/files/sfx100v2_switch_02.ogg', from: 0, to: 0.12, peak: 0.25, lowpass: 4200 },
  { out: 'latch', src: 'metalwood/files/lock_open_01.ogg', from: 0.28, to: 0.62, peak: 0.4 },
  { out: 'hinge', src: 'metalwood/files/metal_spring_01.ogg', from: 0.02, to: 0.3, peak: 0.16, lowpass: 3800 },
  { out: 'shutter', src: 'shutter/shutter.ogg', from: 0.52, to: 0.7, peak: 0.7 },
  { out: 'paper-1', src: 'sfx1/files/paper_01.ogg', from: 0, to: 0.42, peak: 0.34 },
  { out: 'paper-2', src: 'sfx1/files/paper_02.ogg', from: 0, to: 0.55, peak: 0.34 },
  { out: 'bell', src: 'bell/bell.flac', from: 0, to: 1.6, peak: 0.55 },
  { out: 'freewheel', src: 'freewheel/freewheel.oga', from: 1, to: 6.3, peak: 0.6, loop: 0.3 },
  { out: 'drivetrain', src: 'bike/files/bicycle_spokes-1.wav', from: 0.05, to: 1.12, peak: 0.45, loop: 0.2, lowpass: 2400 },
  { out: 'sea', src: 'sea/sea.ogg', from: 8, to: 19.5, peak: 0.6, loop: 1.5 },
  // Road and wind noise: no tyre recording with a usable licence was found, so both are
  // shaped from the site's own recording of leaves.
  { out: 'tyre', src: '@public/assets/audio/leaves.wav', from: 0, to: 6, peak: 0.55, loop: 0.6, rate: 1.35, highpass: 500, lowpass: 2200 },
  { out: 'wind', src: '@public/assets/audio/leaves.wav', from: 1, to: 8, peak: 0.6, loop: 1, rate: 0.55, lowpass: 650 },
];

(async () => {
  const from = process.argv[2];
  if (!from) throw new Error('usage: node tools/prepare-sounds.cjs <source folder>');
  const out = path.join(__dirname, '..', 'public', 'assets', 'audio', 'fx');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge' });
  const page = await browser.newPage();
  for (const item of SOURCES) {
    const file = item.src.startsWith('@') ? path.join(__dirname, '..', item.src.slice(1)) : path.join(from, item.src);
    const samples = await page.evaluate(async ({ b64, item, RATE }) => {
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const source = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes.buffer);
      const speed = item.rate || 1;
      const seconds = Math.min(item.to, source.duration * 1) - item.from;
      const context = new OfflineAudioContext(1, Math.floor((seconds / speed) * RATE), RATE);
      const player = context.createBufferSource();
      player.buffer = source;
      player.playbackRate.value = speed;
      let node = player;
      ['highpass', 'lowpass'].forEach((type) => {
        if (!item[type]) return;
        const filter = context.createBiquadFilter();
        filter.type = type;
        filter.frequency.value = item[type];
        node = node.connect(filter);
      });
      node.connect(context.destination);
      player.start(0, item.from);
      let data = (await context.startRendering()).getChannelData(0);
      if (item.loop) {
        // Fold the tail over the head, so the loop point cannot be heard.
        const n = Math.floor(item.loop * RATE);
        const folded = data.slice(0, data.length - n);
        for (let i = 0; i < n; i += 1) {
          const t = i / n;
          folded[i] = data[i] * Math.sqrt(t) + data[data.length - n + i] * Math.sqrt(1 - t);
        }
        data = folded;
      } else {
        const fade = Math.floor(0.008 * RATE);
        for (let i = 0; i < fade; i += 1) {
          data[i] *= i / fade;
          data[data.length - 1 - i] *= i / fade;
        }
      }
      let max = 0;
      for (const v of data) max = Math.max(max, Math.abs(v));
      return Array.from(data, (v) => Math.round((v / (max || 1)) * item.peak * 32767));
    }, { b64: fs.readFileSync(file).toString('base64'), item, RATE });

    const wav = Buffer.alloc(44 + samples.length * 2);
    wav.write('RIFF', 0);
    wav.writeUInt32LE(36 + samples.length * 2, 4);
    wav.write('WAVEfmt ', 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20); // PCM
    wav.writeUInt16LE(1, 22); // mono
    wav.writeUInt32LE(RATE, 24);
    wav.writeUInt32LE(RATE * 2, 28);
    wav.writeUInt16LE(2, 32);
    wav.writeUInt16LE(16, 34);
    wav.write('data', 36);
    wav.writeUInt32LE(samples.length * 2, 40);
    samples.forEach((v, i) => wav.writeInt16LE(v, 44 + i * 2));
    fs.writeFileSync(path.join(out, `${item.out}.wav`), wav);
    console.log(item.out.padEnd(12), (samples.length / RATE).toFixed(2), 's', Math.round(wav.length / 1024), 'KB');
  }
  await browser.close();
})();

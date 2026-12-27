// Encode a recording at exactly 30 frames a second: the frame shown at each tick.
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const [work, output, speed = '1'] = process.argv.slice(2);
const items = [...fs.readFileSync(path.join(work, 'list.ffconcat'), 'utf8').matchAll(/file (\S+)\nduration (\S+)/g)].map((m) => [m[1], Number(m[2])]);
const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=1920:1080:out_color_matrix=bt709:out_range=tv,format=yuv420p',
  '-c:v', 'libopenh264', '-b:v', '5M', '-maxrate', '9M', '-g', '150', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', output], { stdio: ['pipe', 'inherit', 'inherit'] });
(async () => {
  let end = 0, n = 0;
  for (const [f, d] of items) {
    end += d / Number(speed);
    let data;
    for (; n / 30 < end; n++) { data ??= fs.readFileSync(path.join(work, f)); if (!ff.stdin.write(data)) await new Promise((r) => ff.stdin.once('drain', r)); }
  }
  ff.stdin.end();
  ff.on('close', (c) => { console.log(output, `expected ${end.toFixed(2)} s`); process.exitCode = c; });
})();

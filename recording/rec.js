const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const DIR = __dirname, REPO = path.resolve(DIR, '../../VariableExplorer');
const NAMES = ['arrays', 'tables', 'more_types', 'intro', 'debugging', 'sessions', 'layouts'];
const SPEEDS = { intro: 1.18 };   // played faster than recorded
// The Electron that the package uses, unless ELECTRON says otherwise.
const ELECTRON = process.env.ELECTRON || (() => {
  const dir = path.join(process.env.JULIA_DEPOT_PATH?.split(':')[0] || path.join(require('os').homedir(), '.julia'), 'artifacts');
  const found = fs.readdirSync(dir).map((d) => path.join(dir, d, 'electron')).filter((f) => fs.statSync(f, { throwIfNoEntry: false })?.isFile());
  if (!found.length) throw new Error(`There is no Electron in ${dir}`);
  return found.sort((a, b) => fs.statSync(b).ctimeMs - fs.statSync(a).ctimeMs)[0];
})();
const SPEED = process.argv.includes('--record') ? 1 : 0.2;   // a rehearsal is faster
const sleep = (ms) => new Promise((r) => setTimeout(r, ms * SPEED));
const strip = (s) => s.replace(/\x1b\[[0-9;?]*[ -\/]*[@-~]/g, '').replace(/\x1b[=>]/g, '').replace(/\r/g, '');

class Rec {
  constructor(name) { this.name = name; this.work = path.join(DIR, 'work', name); this.frames = []; this.skips = []; this.shots = []; this.x = 900; this.y = 500; this.recording = false; }
  async start(record) {
    this.record = record;
    fs.rmSync(this.work, { recursive: true, force: true });
    fs.mkdirSync(path.join(this.work, 'frames'), { recursive: true });
    fs.mkdirSync(path.join(this.work, 'files'));
    await this.startJulia(`include("${DIR}/data/${this.name}.jl")`);
    const port = 9340 + NAMES.indexOf(this.name);
    this.el = spawn(ELECTRON, ['--ozone-platform=headless', `--remote-debugging-port=${port}`, `--user-data-dir=${this.work}/profile`, DIR], { env: { ...process.env, DLDIR: path.join(this.work, 'files') }, stdio: 'ignore' });
    let page;
    await this.until(async () => { try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((p) => p.type === 'page'); return page; } catch { return false; } }, 60000, 'Electron');
    this.ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r, j) => { this.ws.onopen = r; this.ws.onerror = j; });
    this.id = 0; this.waiting = new Map(); this.dragData = null;
    this.ws.onmessage = (m) => {
      const d = JSON.parse(m.data);
      if (d.id) { const w = this.waiting.get(d.id); this.waiting.delete(d.id); d.error ? w[1](new Error(d.error.message)) : w[0](d.result); }
      else if (d.method === 'Page.screencastFrame') {
        this.cdp('Page.screencastFrameAck', { sessionId: d.params.sessionId }).catch(() => {});
        if (this.recording) { const f = `frames/${String(this.frames.length).padStart(6, '0')}.jpg`; fs.writeFileSync(path.join(this.work, f), Buffer.from(d.params.data, 'base64')); this.frames.push([Date.now(), f]); }
      } else if (d.method === 'Page.fileChooserOpened') this.chooser = d.params.backendNodeId;
      else if (d.method === 'Input.dragIntercepted') this.dragData = d.params.data;
    };
    await this.cdp('Page.enable'); await this.cdp('Runtime.enable');
    await this.cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 810, deviceScaleFactor: 4 / 3, mobile: false });
    await this.cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
    await this.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
    await this.openPage();
    await this.drag('document.getElementById("splitter")', [this.share * 1440, 400], { ms: 100 });
    this.x = 900; this.y = 480; await this.mouse('mouseMoved', 900, 480);
    await sleep(300);
  }
async startJulia(code) {
    const url = path.join(this.work, 'url');
    fs.rmSync(url, { force: true });
    // A real REPL, in a pseudoterminal. It leaves the user's startup file and history alone.
    const project = ['debugging', 'sessions'].includes(this.name) ? path.join(DIR, 'debugging_env') : `${REPO}/demo`;
    this.julia = spawn('python3', [path.join(DIR, 'pty_run.py'), 'julia', '+release', `--project=${project}`, '--startup-file=no', '--history-file=no', '--threads=4,2', '--color=no'],
      { cwd: path.join(this.work, 'files'), env: { ...process.env, URLFILE: url, TERM: 'xterm', GKSwstype: '100' }, stdio: ['pipe', 'pipe', 'inherit'] });
    this.out = '';
    this.julia.stdout.on('data', (d) => { this.out += d; });
    await this.until(() => strip(this.out).includes('julia> '), 60000, 'the prompt');
    const r = await this.eval(`${code}; include("${DIR}/start.jl")`, 100000);
    if (!fs.existsSync(url)) throw new Error('Julia failed: ' + r);
  }
  async openPage() {
    await this.cdp('Page.navigate', { url: fs.readFileSync(path.join(this.work, 'url'), 'utf8') });
    await this.until(() => this.js('typeof varApi !== "undefined" && !!varApi && document.getElementById("module").textContent.includes("Main")').catch(() => false), 30000, 'the page');
    const logo = fs.readFileSync(path.join(REPO, 'assets', 'logo.svg')).toString('base64');
    await this.js(fs.readFileSync(path.join(DIR, 'overlay.js'), 'utf8').replace('LOGO', logo));
  }
  // Quit Julia and start it again, behind a card. The wait is cut.
  async restart(title, text) {
    await this.js(`__o.card(${JSON.stringify(title)}, ${JSON.stringify(text)})`); await sleep(2300);
    const t0 = Date.now(), old = this.julia;
    old.stdin.write('\x04');
    await new Promise((r) => { old.on('close', r); setTimeout(r, 4000); });
    await this.startJulia('using VariableExplorer');
    await this.openPage();
    await this.js(`document.getElementById('ov-card').style.transition = 'none'; __o.card(${JSON.stringify(title)}, ${JSON.stringify(text)})`);
    await new Promise((r) => setTimeout(r, 400));
    this.skips.push([t0, Date.now()]);
    await this.js(`document.getElementById('ov-card').style.transition = ''`); await sleep(300);
    await this.js('__o.card(null)'); await sleep(800);
  }
  async choose(target, file) {
    await this.cdp('Page.setInterceptFileChooserDialog', { enabled: true }); this.chooser = null;
    await this.click(target);
    await this.until(() => this.chooser, 5000, 'the file chooser');
    await sleep(500);
    await this.cdp('DOM.setFileInputFiles', { files: [path.join(this.work, 'files', file)], backendNodeId: this.chooser });
  }
  cdp(method, params = {}) { return new Promise((r, j) => { const id = ++this.id; this.waiting.set(id, [r, j]); this.ws.send(JSON.stringify({ id, method, params })); }); }
  async js(expression) {
    const r = await this.cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`${r.exceptionDetails.exception?.description || r.exceptionDetails.text}\nin ${expression.slice(0, 200)}`);
    return r.result.value;
  }
  async until(f, timeout, what) { const t = Date.now(); while (!(await f())) { if (Date.now() - t > timeout) throw new Error(`Timed out waiting for ${what}`); await sleep(30); } }
  // Wait for the page. What is over 0.4 s of it is cut from the video.
  async wait(expr, timeout = 60000) {
    const t0 = Date.now();
    await this.until(() => this.js(`!!(${expr})`), timeout, expr);
    const t1 = Date.now();
    if (t1 - t0 > 400) this.skips.push([t0 + 400, t1]);
  }
  loaded() { return this.wait('(() => { const t = activeTab(); if (!t || t.loading || !t.desc) return false; if (t.gridApi && !t.gridApi.isDestroyed() && t.desc.nrows > 0 && !t.gridApi.getDisplayedRowAtIndex(0)?.data) return false; return true; })()'); }

  // -- The REPL
  async eval(code, timeout = 120000) {
    this.julia.stdin.write(`\x1b[200~${code}\x1b[201~`);
    await sleep(250);
    this.out = '';
    this.julia.stdin.write('\n');
    // The REPL turns bracketed paste off while a command runs.
    const ran = /\x1b\[\?2004l([\s\S]*?)\x1b\[\?2004h/;
    await this.until(() => ran.test(this.out), timeout, `the REPL after ${code}`);
    return strip(ran.exec(this.out)[1]).replace(/\s*((julia|infil)> *)+$/, '').trim();
  }
  async repl(code, { show = true, settle = 900 } = {}) {
    await this.js(`__o.prompt()`);
    for (let i = 0; i < code.length; i += 2) { await this.js(`__o.type(${JSON.stringify(code.slice(0, i + 2))})`); await sleep(38); }
    await sleep(350);
    const t0 = Date.now();
    const out = await this.eval(code);
    const t1 = Date.now();
    if (t1 - t0 > 500) this.skips.push([t0 + 500, t1]);
    if (/ERROR/.test(out)) throw new Error(`${code}: ${out}`);
    await this.js(`__o.output(${JSON.stringify(show ? out.replaceAll(path.join(this.work, 'files') + '/', '') : '')})`);
    await sleep(settle);
    return out;
  }

  // -- The mouse and keyboard. A target is a JS expression for an element, or [x, y].
  async point(target, dx = 0.5, dy = 0.5) {
    if (Array.isArray(target)) return target;
    await this.wait(`(() => { const e = ${target}; if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0; })()`, 15000);
    return this.js(`(() => { const r = (${target}).getBoundingClientRect(); return [r.left + r.width * ${dx}, r.top + r.height * ${dy}]; })()`);
  }
  mouse(type, x, y, o = {}) { return this.cdp('Input.dispatchMouseEvent', { type, x, y, ...o }); }
  async move(target, { ms, buttons = 0, dx, dy } = {}) {
    const [x, y] = await this.point(target, dx, dy), x0 = this.x, y0 = this.y, dist = Math.hypot(x - x0, y - y0);
    const dur = (ms ?? Math.min(850, 260 + dist * 0.7)) * SPEED, t0 = Date.now();
    for (;;) {
      const t = Math.min(1, (Date.now() - t0) / dur), e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      this.x = x0 + (x - x0) * e; this.y = y0 + (y - y0) * e;
      await this.mouse('mouseMoved', this.x, this.y, { buttons, button: buttons ? 'left' : 'none' });
      if (t >= 1) break;
      await sleep(12);
    }
  }
  async click(target, { button = 'left', count = 1, modifiers = 0, after = 450, ...o } = {}) {
    await this.move(target, o); await sleep(130);
    for (let c = 1; c <= count; c++) {
      await this.mouse('mousePressed', this.x, this.y, { button, clickCount: c, modifiers, buttons: button === 'left' ? 1 : 2 }); await sleep(45);
      await this.mouse('mouseReleased', this.x, this.y, { button, clickCount: c, modifiers }); await sleep(45);
    }
    await sleep(after);
  }
  dbl(t, o) { return this.click(t, { count: 2, ...o }); }
  right(t, o) { return this.click(t, { button: 'right', ...o }); }
  menu(text, o) { return this.click(`__f.menu(${JSON.stringify(text)})`, o); }
  btn(text, o) { return this.click(`__f.btn(${JSON.stringify(text)})`, o); }
  async drag(from, to, { ms = 900, hold = 250, ...o } = {}) {
    await this.move(from, o); await sleep(150);
    await this.mouse('mousePressed', this.x, this.y, { button: 'left', clickCount: 1, buttons: 1 }); await sleep(120);
    await this.move(to, { ms, buttons: 1 }); await sleep(hold);
    await this.mouse('mouseReleased', this.x, this.y, { button: 'left', clickCount: 1 }); await sleep(450);
  }
  // Drag and drop of HTML, which needs its own events.
  async dnd(from, to, label) {
    await this.move(from, { dx: 0.35 }); await sleep(150);
    await this.cdp('Input.setInterceptDrags', { enabled: true });
    this.dragData = null;
    await this.mouse('mousePressed', this.x, this.y, { button: 'left', clickCount: 1, buttons: 1 }); await sleep(80);
    for (let k = 1; k <= 6 && !this.dragData; k++) { await this.mouse('mouseMoved', this.x + 2 * k, this.y + 2 * k, { button: 'left', buttons: 1 }); await sleep(30); }
    await this.until(() => this.dragData, 5000, 'the drag');
    const data = this.dragData, [x, y] = await this.point(to), x0 = this.x, y0 = this.y, t0 = Date.now();
    await this.js(`__o.ghost(${JSON.stringify(label)})`);
    await this.cdp('Input.dispatchDragEvent', { type: 'dragEnter', x: x0, y: y0, data });
    for (;;) {
      const t = Math.min(1, (Date.now() - t0) / 800), e = t * t * (3 - 2 * t);
      this.x = x0 + (x - x0) * e; this.y = y0 + (y - y0) * e;
      await this.cdp('Input.dispatchDragEvent', { type: 'dragOver', x: this.x, y: this.y, data });
      await this.js(`__o.at(${this.x}, ${this.y})`);
      if (t >= 1) break;
      await sleep(12);
    }
    await sleep(200);
    await this.cdp('Input.dispatchDragEvent', { type: 'drop', x, y, data });
    await this.js('__o.ghost(null)');
    await this.cdp('Input.setInterceptDrags', { enabled: false });
    await this.mouse('mouseReleased', x, y, { button: 'left', clickCount: 1 });
    await sleep(300); await this.loaded(); await sleep(700);
  }
  async type(text) { for (const c of text) { await this.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: c, text: c, unmodifiedText: c }); await this.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: c }); await sleep(85); } }
  async key(key, { modifiers = 0, badge = null, after = 500 } = {}) {
    const code = { Enter: 13, Escape: 27, Tab: 9, z: 90, c: 67, a: 65, Backspace: 8, Delete: 46 }[key];
    if (badge) await this.js(`__o.badge(${JSON.stringify(badge)})`);
    await this.cdp('Input.dispatchKeyEvent', { type: key === 'Enter' ? 'keyDown' : 'rawKeyDown', key, modifiers, windowsVirtualKeyCode: code, code: key.length === 1 ? `Key${key.toUpperCase()}` : key, ...(key === 'Enter' ? { text: '\r' } : {}) });
    await this.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key, modifiers, windowsVirtualKeyCode: code });
    await sleep(after);
  }
  async scroll(target, dy, ms = 900, dx = 0) {
    await this.move(target);
    const n = Math.round(ms / 30);
    for (let k = 0; k < n; k++) { await this.mouse('mouseWheel', this.x, this.y, { deltaX: dx / n, deltaY: dy / n }); await sleep(26); }
    await sleep(350);
  }
// The last tabs stay until the next one shows, so that the window is never empty.
  async open(name) {
    const old = this.stale; this.stale = null;
    await this.dbl(`__f.variable(${JSON.stringify(name)})`, { dx: 0.12, after: 100 }); await this.loaded();
    if (old) await this.js(`closeTabs([...tabs.values()].filter((t) => ${JSON.stringify(old)}.includes(t.key) && t !== activeTab()))`);
    await sleep(900);
  }
  async closeAll() { this.stale = await this.js('[...tabs.keys()]'); await sleep(300); }

  // -- The narration
  async say(title, text = '', ms) { await this.js(`__o.say(${JSON.stringify(title)}, ${JSON.stringify(text)})`); await sleep(ms ?? 500 + 11 * (title.length + text.length)); }
  async card(title, text, ms = 3200) { await this.js(`__o.card(${JSON.stringify(title)}, ${JSON.stringify(text)})`); await sleep(ms); await this.js('__o.card(null)'); await sleep(700); }
  async shot(name) {
    const r = await this.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
    fs.writeFileSync(path.join(this.work, `${name}.jpg`), Buffer.from(r.data, 'base64'));
  }
  async film() { if (!this.record) return; this.recording = true; await this.cdp('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 }); await sleep(200); }
  async finish(output) {
    if (this.recording) {
      const end = Date.now(); this.recording = false;
      await this.cdp('Page.stopScreencast');
      const at = (t) => t - this.skips.reduce((s, [a, b]) => s + Math.max(0, Math.min(t, b) - a), 0);
      const lines = ['ffconcat version 1.0'];
      this.frames.forEach(([t, f], i) => {
        const d = (at(i + 1 < this.frames.length ? this.frames[i + 1][0] : end) - at(t)) / 1000;
        if (d > 0.001) lines.push(`file ${f}`, `duration ${d.toFixed(4)}`);
      });
      lines.push(`file ${this.frames.at(-1)[1]}`);
      fs.writeFileSync(path.join(this.work, 'list.ffconcat'), lines.join('\n'));
      execFileSync('node', [path.join(DIR, 'encode.js'), this.work, output, String(SPEEDS[this.name] || 1)], { stdio: 'inherit' });
      console.log(`${output}: ${this.frames.length} frames, ${(at(end) - this.frames[0][0]) / 1000} s, cut ${(this.skips.reduce((s, [a, b]) => s + b - a, 0) / 1000).toFixed(1)} s of waiting`);
    }
  }
  stop() { try { this.julia?.stdin.write('\x04'); } catch {} this.el?.kill(); setTimeout(() => this.julia?.kill(), 1500).unref(); }
}
async function main(n, scenario, share = 0.36) {
  const r = new Rec(n); r.share = share;
  const record = process.argv.includes('--record');
  try { await r.start(record); await scenario(r); await r.finish(path.join(DIR, '..', `${n}.mp4`)); }
  catch (e) { console.error('FAILED', e); try { await r.shot('failure'); } catch {} process.exitCode = 1; }
  r.stop(); await sleep(2000); process.exit();
}
module.exports = { main, sleep };

const $ = id => document.getElementById(id);
const TYPES = {
  router: 'Router', switch: 'Network switch', extender: 'WiFi extender', server: 'Server', pi: 'Raspberry Pi', nas: 'NAS',
  drive: 'USB drive', vm: 'Virtual machine', desktop: 'Desktop PC', laptop: 'Laptop', phone: 'Phone', tablet: 'Tablet', tv: 'TV',
  streamer: 'Streaming box', console: 'Games console', printer: 'Printer', miner: 'Bitaxe', other: 'Mystery box'
};
const SAYS = { up: 'Answering', slow: 'Missed a check', down: 'Not answering', unknown: 'Can’t be checked' };
const PROMPT = `Repaint the attached picture of my homelab rack in a richer synthwave cartoon style: thick dark outlines, glowing cyan and magenta neon edges, deep blue and purple shadows, a striped sunset behind, and a shiny floor that reflects the lights.

Keep every device exactly where it is, with the same number of devices on each shelf. Keep every label word for word and easy to read. Don't add any devices, labels, logos or other text.

You can add depth and detail to the background, the plant, the cables and the floor.`;
// The radar: a blip for each device as it answers, lit as the sweep goes past
const radar = {
  on: false, heard: 0,
  show() {
    if (this.on) return;
    this.on = true; this.heard = 0; drawn = '';
    const slices = Array.from({ length: 20 }, (_, i) => {
      const at = k => { const g = (-90 - k * 3) * Math.PI / 180; return `${(380 * Math.cos(g)).toFixed(1)} ${(380 * Math.sin(g)).toFixed(1)}`; };
      return `<path d="M0 0L${at(i)}A380 380 0 0 0 ${at(i + 1)}z" fill="#39ff6a" opacity="${(.42 * (1 - i / 20)).toFixed(3)}"/>`;
    }).join('');
    const grid = [-400, -300, -200, -100, 100, 200, 300, 400].map(n => `<path d="M${n} -460V460M-460 ${n}H460"/>`).join('');
    const corner = [0, 90, 180, 270].map(a => `<path d="M-440 -370V-420Q-440 -440 -420 -440H-370" transform="rotate(${a})"/>`).join('');
    $('stage').innerHTML = `<svg class="radar" viewBox="-520 -520 1040 1040" role="img" aria-label="Radar, looking for devices">
      <rect x="-512" y="-512" width="1024" height="1024" rx="60" fill="#07051a"/>
      <rect x="-496" y="-496" width="992" height="992" rx="46" fill="#0a0a33" stroke="#19e3ff" stroke-width="26" stroke-opacity=".16"/>
      <rect x="-496" y="-496" width="992" height="992" rx="46" fill="none" stroke="#19e3ff" stroke-width="8"/>
      <g stroke="#2b2a7a" stroke-width="2">${grid}</g>
      <g fill="none" stroke="#19e3ff" stroke-width="7" stroke-linecap="round">${corner}</g>
      <g fill="none" stroke="#19e3ff" stroke-width="5"><circle r="380"/><circle r="285" opacity=".8"/><circle r="190" opacity=".8"/><circle r="95" opacity=".8"/><path d="M0 -380V380M-380 0H380" stroke-width="3" opacity=".8"/></g>
      <g class="sweep">${slices}<path d="M0 0V-380" stroke="#b6ffc9" stroke-width="6" stroke-linecap="round"/></g>
      <g class="blips"></g><circle r="13" fill="#bff4ff"/></svg>`;
    this.start = performance.now();
  },
  hide() { this.on = false; },
  blips(ips) {
    if (wall) return;
    this.show();
    const g = $('stage').querySelector('.blips');
    for (; this.heard < ips.length; this.heard++) {
      // scattered, but always the same way, so they don't land on top of each other
      const i = this.heard, a = (i * 137.5 + 40) % 360, r = 115 + 230 * ((i * 0.1780 + .35) % 1);
      const x = r * Math.sin(a * Math.PI / 180), y = -r * Math.cos(a * Math.PI / 180), b = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      b.setAttribute('class', 'blip'); b.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      // start each one part way through, so it's brightest just as the sweep reaches it
      const late = (performance.now() - this.start) / 1000 % 4 - a / 90;
      b.innerHTML = `<g class="glow" style="animation-delay:${(-((late + 4) % 4)).toFixed(2)}s"><circle r="25" fill="#39ff6a" opacity=".25"/><circle r="12" fill="#7dff9e"/></g><text y="50"></text>`;
      b.querySelector('text').textContent = '.' + ips[i].split('.')[3];
      g.append(b);
    }
  }
};
const wall = location.pathname === '/wall';
document.body.classList.toggle('wall', wall);

let rack = { devices: [], options: {} }, lights = {}, busy = false, drawn = '', lastDone = 0, saving, unsaved = false;

async function api(url, method = 'GET', body) {
  const res = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}
function say(text, bad) { $('say').textContent = text; $('say').classList.toggle('bad', !!bad); }
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

function picture() { return drawRack(rack.devices, lights, { ips: rack.options.ips, credit: rack.options.credit !== false && !wall }); }
function draw() {
  if (busy && !wall) return radar.show();
  radar.hide();
  const { svg } = picture();
  if (svg !== drawn) { drawn = svg; $('stage').innerHTML = svg; }
}
function save() {
  unsaved = true; clearTimeout(saving);
  saving = setTimeout(async () => {
    try { await api('/api/rack', 'PUT', { devices: rack.devices, options: rack.options }); unsaved = false; } catch (e) { say(e.message, true); }
  }, 500);
}
function changed(relist) { draw(); if (relist) list(); save(); }

function list() {
  const ds = rack.devices, on = ds.filter(d => d.show).length;
  $('kit').hidden = $('share').hidden = !ds.length;
  $('summary').textContent = `${on} in the rack${ds.length > on ? `, ${ds.length - on} left out` : ''}. Types are best guesses, so change any that are wrong.`;
  const servers = ds.filter(d => d.type === 'server');
  $('list').replaceChildren(...ds.map((d, i) => {
    const li = el('li', d.show ? '' : 'off');
    const show = el('input'); show.type = 'checkbox'; show.checked = d.show; show.setAttribute('aria-label', `Show ${d.name} in the rack`);
    show.onchange = () => { d.show = show.checked; li.classList.toggle('off', !d.show); changed(); };
    const name = el('input'); name.value = d.name; name.maxLength = 40; name.setAttribute('aria-label', 'Name');
    name.oninput = () => { d.name = name.value || 'Device'; changed(); };
    const moves = el('span', 'moves');
    for (const [by, sign, word] of [[-1, '↑', 'up'], [1, '↓', 'down']]) {
      const b = el('button', '', sign); b.type = 'button'; b.setAttribute('aria-label', `Move ${d.name} ${word}`); b.disabled = !ds[i + by];
      b.onclick = () => { [ds[i], ds[i + by]] = [ds[i + by], ds[i]]; changed(true); $('list').children[i + by].querySelectorAll('.moves button')[by < 0 ? 0 : 1].focus(); };
      moves.append(b);
    }
    const full = el('div', 'full'), type = el('select'); type.setAttribute('aria-label', `Type of ${d.name}`);
    for (const [k, v] of Object.entries(TYPES)) type.add(new Option(v, k, false, k === d.type));
    type.onchange = () => { d.type = type.value; changed(true); };
    full.append(type);
    if (d.type === 'vm') {
      const inside = el('select'); inside.setAttribute('aria-label', `Which box ${d.name} runs on`);
      inside.add(new Option('On its own', 0)); for (const s of servers) inside.add(new Option('Inside ' + s.name, s.id, false, s.id === d.inside));
      inside.onchange = () => { d.inside = Number(inside.value); changed(); }; full.append(inside);
    }
    const gone = el('button', '', 'Remove'); gone.type = 'button'; gone.setAttribute('aria-label', `Remove ${d.name}`);
    gone.onclick = () => { ds.splice(i, 1); changed(true); }; full.append(gone);
    const info = el('div', 'info'), lamp = el('span', 'lamp'); lamp.dataset.id = d.id;
    const word = el('span'); word.dataset.word = d.id;
    info.append(lamp, word, [d.ip, d.vendor, d.why && 'guessed from ' + d.why].filter(Boolean).map(t => ' · ' + t).join(''));
    li.append(show, name, moves, full, info);
    return li;
  }));
  lamps();
}
function lamps() {
  for (const l of document.querySelectorAll('.lamp')) l.className = 'lamp ' + (lights[l.dataset.id] || 'unknown');
  for (const w of document.querySelectorAll('[data-word]')) w.textContent = SAYS[lights[w.dataset.word] || 'unknown'];
}

async function loadRack() {
  const data = await api('/api/rack');
  rack = { devices: data.devices, options: data.options || {} }; lights = data.lights;
  if (!$('target').value) $('target').value = data.target;
  $('ips').checked = rack.options.ips === true; $('credit').checked = rack.options.credit !== false;
  draw(); list(); return data;
}
async function tick() {
  let wait = 10000;
  try {
    const data = await api('/api/lights');
    lights = data.lights;
    if (data.scan.running) {
      busy = true; wait = 1000; radar.blips(data.scan.heard); say(data.scan.step + '. This usually takes a few minutes, and you can leave the page.');
    } else {
      const was = busy; busy = false;
      if (data.scan.done && data.scan.done !== lastDone) {
        const news = lastDone || was; lastDone = data.scan.done;
        if (!unsaved) await loadRack();
        if (data.scan.error) say(data.scan.error, true);
        else if (news) say(data.scan.added ? `Found ${data.scan.added} new ${data.scan.added === 1 ? 'device' : 'devices'}.` : 'Nothing new found.');
      }
    }
    draw(); lamps();
  } catch { say('Can’t reach SHH Rack Toon. The lights may be out of date.', true); }
  $('go').disabled = busy; $('go').textContent = busy ? 'Looking' : rack.devices.length ? 'Look again' : 'Find my kit';
  $('kit').inert = $('share').inert = busy; // no changes while it's looking
  clearTimeout(tick.t); tick.t = setTimeout(tick, wait);
}

$('find').onsubmit = async e => {
  e.preventDefault(); $('go').disabled = true;
  try { await api('/api/find', 'POST', { target: $('target').value }); busy = true; lastDone = lastDone || 1; $('stage').scrollIntoView({ block: 'nearest' }); tick(); } catch (err) { say(err.message, true); $('go').disabled = false; }
};
$('ips').onchange = () => { rack.options.ips = $('ips').checked; changed(); };
$('credit').onchange = () => { rack.options.credit = $('credit').checked; changed(); };
$('add').onclick = () => {
  rack.devices.push({ id: Math.max(0, ...rack.devices.map(d => d.id)) + 1, name: 'usb drive', type: 'drive', ip: '', mac: '', ports: [], why: '', vendor: '', show: true, inside: 0 });
  changed(true); const n = $('list').lastElementChild.querySelectorAll('input')[1]; n.focus(); n.select();
};
function download(blob, name) {
  const a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
$('svg').onclick = () => download(new Blob([picture().svg], { type: 'image/svg+xml' }), 'my-rack.svg');
$('png').onclick = async () => {
  const { svg, w, h } = picture(), img = new Image(), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    img.src = url; await img.decode();
    const k = Math.min(1.5, Math.sqrt(16e6 / (w * h))), c = el('canvas'); c.width = w * k; c.height = h * k;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    c.toBlob(b => (b ? download(b, 'my-rack.png') : say('This browser couldn’t make the picture. Try Save as SVG.', true)), 'image/png');
  } catch { say('This browser couldn’t make the picture. Try Save as SVG.', true); }
  URL.revokeObjectURL(url);
};
$('prompt').onclick = () => {
  // the modern clipboard needs https, which a LAN page doesn't have
  const t = el('textarea'); t.value = PROMPT; t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(t); t.select(); t.setSelectionRange(0, 9999);
  const ok = document.execCommand('copy'); t.remove();
  say(ok ? 'Copied. Paste it into an image AI with your saved picture, then check the names in what comes back.' : 'Couldn’t copy that.', !ok);
};
if (wall) $('stage').onclick = () => { location.href = '/'; };
loadRack().then(d => { lastDone = d.scan.done || 0; if (!d.devices.length && !wall) say('Finds what’s on your LAN and draws it. Only search a network that’s yours.'); }).catch(() => {}).finally(tick);

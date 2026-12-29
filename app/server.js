// SHH Rack Toon: finds the kit on your LAN, draws it as a cartoon rack, and keeps the lights live.
const express = require('express');
const { execFile } = require('child_process');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');
const finder = require('./devices');

const PORT = process.env.PORT || 8099;
const DATA = process.env.DATA_DIR || '/data';
const EVERY = 30; // seconds between checks
const TYPES = ['router', 'switch', 'extender', 'server', 'pi', 'nas', 'drive', 'vm', 'desktop', 'laptop', 'phone',
  'tablet', 'tv', 'streamer', 'console', 'printer', 'miner', 'other'];
// Found on the network, but not what you'd put in a rack. They're listed, unticked.
const NOT_IN_RACK = ['laptop', 'phone', 'tablet', 'tv', 'streamer', 'console', 'printer'];
const ORDER = ['router', 'switch', 'pi', 'server', 'vm', 'nas', 'desktop', 'drive', 'extender', 'miner', 'other'];

fs.mkdirSync(DATA, { recursive: true });
const file = name => path.join(DATA, name);
function load(name, fallback) {
  try { return JSON.parse(fs.readFileSync(file(name), 'utf8')); } catch { return fallback; }
}
function store(name, value) {
  fs.writeFileSync(file(name + '.tmp'), JSON.stringify(value, null, 1));
  fs.renameSync(file(name + '.tmp'), file(name));
}

let rack = load('rack.json', { devices: [], options: {}, target: '' });
let seen = load('seen.json', {}); // devices that have answered a check at least once

// ── Checking what comes in ───────────────────────────────────────────────────
function cleanTarget(input) {
  const target = typeof input === 'string' ? input.trim() : '';
  if (net.isIPv4(target)) return target;
  const cidr = /^([\d.]+)\/(\d{1,2})$/.exec(target);
  if (cidr && net.isIPv4(cidr[1]) && +cidr[2] >= 24 && +cidr[2] <= 32) return target;
  const range = /^([\d.]+\.(\d{1,3}))-(\d{1,3})$/.exec(target);
  if (range && net.isIPv4(range[1]) && +range[3] <= 255 && +range[3] >= +range[2]) return target;
  return null;
}
const text = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, max) : '');
function cleanRack(body) {
  if (!body || !Array.isArray(body.devices) || body.devices.length > 300) return null;
  const ids = new Set(), devices = [];
  for (const d of body.devices) {
    const id = Number(d?.id);
    if (!Number.isInteger(id) || id < 1 || ids.has(id)) return null;
    ids.add(id);
    devices.push({
      id, name: text(d.name, 40).trim() || 'Device', type: TYPES.includes(d.type) ? d.type : 'other',
      ip: net.isIPv4(d.ip) ? d.ip : '', mac: /^[0-9A-F:]{17}$/.test(d.mac) ? d.mac : '',
      ports: (Array.isArray(d.ports) ? d.ports : []).filter(p => Number.isInteger(p) && p > 0 && p < 65536).slice(0, 100),
      why: text(d.why, 80), vendor: text(d.vendor, 60), show: d.show === true, inside: Number(d.inside) || 0
    });
  }
  const o = body.options || {};
  return { devices, target: rack.target, options: { ips: o.ips === true, credit: o.credit !== false } };
}

// ── Finding devices ──────────────────────────────────────────────────────────
function thisNetwork() {
  const own = {};
  let gateway = '', iface = '';
  try {
    const route = fs.readFileSync('/proc/net/route', 'utf8').split('\n').map(l => l.split('\t')).find(c => c[1] === '00000000');
    if (route) {
      iface = route[0];
      gateway = route[2].match(/../g).reverse().map(h => parseInt(h, 16)).join('.');
    }
  } catch { /* not Linux */ }
  for (const list of Object.values(os.networkInterfaces()))
    for (const a of list) if (a.family === 'IPv4') own[a.address] = a.mac.toUpperCase();
  const mine = os.networkInterfaces()[iface]?.find(a => a.family === 'IPv4');
  return { gateway, own, suggested: mine ? mine.address.replace(/\d+$/, '0/24') : '' };
}
const nmap = args => new Promise((done, fail) =>
  execFile('nmap', args, { timeout: 20 * 60000, maxBuffer: 50e6 }, (err, out) =>
    err ? fail(new Error(err.code === 'ENOENT' ? 'nmap is not installed' : 'The scan did not finish')) : done(out)));

// Add what was found to the rack, leaving your names, types and order alone
function merge(found, own) {
  const devices = rack.devices.map(d => ({ ...d }));
  let next = Math.max(0, ...devices.map(d => d.id)) + 1, added = 0;
  const fresh = [];
  for (const f of found) {
    // the machine this runs on is a server, whatever its network card looks like
    if (own[f.ip] && !['pi', 'nas', 'server', 'router'].includes(f.type)) Object.assign(f, { type: 'server', why: 'running SHH Rack Toon' });
    const old = devices.find(d => (f.mac && d.mac === f.mac) || (!(f.mac && d.mac) && d.ip === f.ip));
    if (old) { Object.assign(old, { ip: f.ip, mac: f.mac, ports: f.ports, vendor: f.vendor }); continue; }
    fresh.push({
      id: next++, name: (own[f.ip] && os.hostname()) || f.name, type: f.type, ip: f.ip, mac: f.mac, ports: f.ports,
      why: f.why, vendor: f.vendor, show: !NOT_IN_RACK.includes(f.type), inside: 0
    });
    added++;
  }
  const place = t => (ORDER.includes(t) ? ORDER.indexOf(t) : ORDER.length);
  fresh.sort((a, b) => place(a.type) - place(b.type));
  const all = [...devices, ...fresh];
  // A scan can't tell which box a VM runs on. With only one server, it's a fair bet.
  const servers = all.filter(d => d.type === 'server');
  if (servers.length === 1) for (const d of fresh) if (d.type === 'vm') d.inside = servers[0].id;
  rack = { ...rack, devices: all };
  return added;
}

let scan = { running: false, error: '', added: 0, done: 0, heard: [] };
async function find(target) {
  scan = { running: true, error: '', added: 0, done: 0, heard: [], step: 'Knocking on every door' };
  try {
    const { gateway, own } = thisNetwork();
    const hosts = await finder.findHosts(target, own, ip => scan.heard.push(ip));
    const ips = Object.keys(hosts);
    if (!ips.length) throw new Error('Nothing answered. Check the address is right for your network.');
    scan.step = `Working out what ${ips.length === 1 ? '1 device is' : ips.length + ' devices are'}`;
    const found = await finder.readDevices(await nmap(finder.nmapArgs(ips)), { gateway, hosts });
    scan.added = merge(found, own);
    rack.target = target;
    store('rack.json', rack);
    checkAll();
  } catch (err) {
    scan.error = err.message;
  }
  scan.running = false;
  scan.done = Date.now();
}

// ── Live lights ──────────────────────────────────────────────────────────────
const ping = ip => new Promise(done => execFile('ping', ['-c', '1', '-W', '2', ip], { timeout: 5000 }, err => done(!err)));
const knock = (ip, port) => new Promise(done => {
  const s = net.connect({ host: ip, port, timeout: 2000 });
  const end = ok => { s.destroy(); done(ok); };
  s.on('connect', () => end(true)).on('timeout', () => end(false));
  s.on('error', e => end(e.code === 'ECONNREFUSED')); // it said no, so it's there
});
async function answers(d) {
  if (await ping(d.ip)) return true;
  for (const port of (d.ports || []).slice(0, 3)) if (await knock(d.ip, port)) return true;
  return false;
}
const misses = {};
let checking = false;
async function checkAll() {
  if (checking) return;
  checking = true;
  try {
    const list = rack.devices.filter(d => d.ip);
    let news = false;
    for (let i = 0; i < list.length; i += 16) {
      await Promise.all(list.slice(i, i + 16).map(async d => {
        if (await answers(d)) {
          misses[d.ip] = 0;
          if (!seen[d.ip]) { seen[d.ip] = 1; news = true; }
        } else misses[d.ip] = (misses[d.ip] || 0) + 1;
      }));
    }
    if (news) store('seen.json', seen);
  } catch (err) { console.error('Check failed:', err.message); }
  checking = false;
}
// up, slow (missed one to three checks), down, or unknown (it has never answered, so silence means nothing)
function lights() {
  const out = {};
  for (const d of rack.devices) {
    const m = misses[d.ip];
    out[d.id] = !d.ip || !seen[d.ip] || m === undefined ? 'unknown' : m === 0 ? 'up' : m < 4 ? 'slow' : 'down';
  }
  return out;
}

// ── Web page ─────────────────────────────────────────────────────────────────
const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'",
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer'
  });
  // Another website can't send JSON here without the browser asking first, and we never say yes
  if (req.method !== 'GET' && req.method !== 'HEAD' && !req.is('application/json')) return res.status(415).json({ error: 'JSON only' });
  next();
});
app.use(express.json({ limit: '500kb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.get('/wall', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.get('/api/rack', (req, res) => res.json({ ...rack, target: rack.target || thisNetwork().suggested, lights: lights(), scan }));
app.get('/api/lights', (req, res) => res.json({ lights: lights(), scan }));
app.put('/api/rack', (req, res) => {
  const next = cleanRack(req.body);
  if (!next) return res.status(400).json({ error: 'That rack could not be saved.' });
  if (scan.running) return res.status(409).json({ error: 'Wait for the search to finish, then make changes.' });
  rack = next;
  store('rack.json', rack);
  if (rack.devices.some(d => d.ip && misses[d.ip] === undefined)) checkAll();
  res.json({ ok: true });
});
app.post('/api/find', (req, res) => {
  const target = cleanTarget(req.body?.target);
  if (!target) return res.status(400).json({ error: 'Enter a network of /24 or smaller (192.168.1.0/24), a range (192.168.1.10-50) or one address.' });
  if (scan.running) return res.status(409).json({ error: 'Already looking. Give it a minute.' });
  find(target);
  res.status(202).json({ ok: true });
});
app.use((err, req, res, next) => res.status(400).json({ error: 'That could not be read.' }));

if (require.main === module) {
  checkAll();
  setInterval(checkAll, EVERY * 1000);
  app.listen(PORT, () => console.log(`SHH Rack Toon is on port ${PORT}`));
}
module.exports = { cleanRack, cleanTarget };

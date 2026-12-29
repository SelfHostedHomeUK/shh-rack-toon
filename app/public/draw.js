// Draws the rack as one SVG string. No filters, so it stays quick on phones and tablets.
(function (root) {
  const C = '#19e3ff', M = '#ff2bd0', O = '#ff9a3c', G = '#5dff8f', V = '#8b5cff', Y = '#ffd84a', INK = '#07051a';
  const LAMP = { up: '#39ff6a', slow: '#ffb938', down: '#ff3b4e', unknown: '#8d86b8' };
  const W = 1200, CX = 600, L = 255, R = 945, T = 300, ROOM = 584, GAP = 14;
  let o, rnd;
  const seed = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const a = s => o.push(s);
  const f1 = n => Math.round(n * 10) / 10;
  const rect = (x, y, w, h, r = 8, f = '#1a1445', s = INK, sw = 5, e = '') => a(`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${r}" fill="${f}" stroke="${s}" stroke-width="${sw}" ${e}/>`);
  const circ = (x, y, r, f, s = 'none', sw = 0, e = '') => a(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${sw}" ${e}/>`);
  const path = (d, f = 'none', s = INK, sw = 5, e = '') => a(`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`);
  const neon = (d, c, sw = 6) => {
    for (const [k, op] of [[7, .07], [5, .1], [3.4, .16], [2.1, .3]]) path(d, 'none', c, f1(sw * k), `opacity="${op}"`);
    path(d, 'none', c, sw); path(d, 'none', '#fff', f1(sw * .28), 'opacity=".75"');
  };
  const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 -${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1 -${r} -${r}v-${h - 2 * r}a${r} ${r} 0 0 1 ${r} -${r}z`;
  const led = (x, y, c, w = 16, h = 12, blink) => {
    rect(x - 7, y - 7, w + 14, h + 14, 9, c, 'none', 0, 'opacity=".14"'); rect(x - 3, y - 3, w + 6, h + 6, 6, c, 'none', 0, 'opacity=".3"');
    rect(x, y, w, h, 3, c, INK, 2, blink ? `class="blink" style="animation-delay:-${f1(rnd() * 4)}s"` : '');
  };
  const pick = () => [C, M, O, G, Y, V][Math.floor(rnd() * 6)];
  const leds = (x, y, n, rows = 1, blink) => { for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) led(x + i * 26, y + r * 24, pick(), 16, 12, blink); };
  const shine = (x, y, w) => path(`M${f1(x)} ${f1(y)}h${f1(w)}`, 'none', '#8f7dff', 4);
  const box = (x, y, w, h, r = 12) => { rect(x, y, w, h, r, 'url(#case)'); shine(x + 16, y + 11, w - 32); };
  const vents = (x, y, n, w, gap = 15) => { for (let i = 0; i < n; i++) path(`M${f1(x)} ${f1(y + i * gap)}h${w}`, 'none', '#0a0726', 6); };
  const text = (x, y, t, size, max, f = '#fff') => {
    const w = Math.min(max, t.length * size * .602);
    a(`<text x="${f1(x)}" y="${f1(y)}" font-family="'JetBrains Mono','DejaVu Sans Mono',Menlo,Consolas,monospace" font-size="${f1(size)}" font-weight="700" fill="${f}" text-anchor="middle" textLength="${f1(w)}" lengthAdjust="spacingAndGlyphs">${esc(t)}</text>`);
  };
  const cut = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
  const fan = (x, y, r, hub = M, blade = '#6a4dff') => {
    circ(x, y, r, '#0a0726', INK, 5);
    for (let k = 0; k < 7; k++) {
      const g = k * 2 * Math.PI / 7, p = (q, d) => `${f1(x + q * Math.cos(g + d))} ${f1(y + q * Math.sin(g + d))}`, b = r * .9;
      path(`M${p(r * .25, 0)}L${p(b, .15)}A${f1(b)} ${f1(b)} 0 0 1 ${p(b, .72)}z`, blade, INK, 3);
    }
    circ(x, y, r * .27, hub, INK, 4);
  };

  // A VM: a glowing window with a little tunnel in it
  function vmWindow(X, Y0, w, h, d, st) {
    const off = st === 'down';
    rect(X, Y0, w, h, 10, off ? '#0a0726' : 'url(#vm)');
    if (off) rect(X, Y0, w, h, 10, 'none', '#4a2f6e', 5); else neon(rr(X, Y0, w, h, 10), M, 5);
    const c = X + w / 2, k = Math.min(1, (h - 62) / 88, w / 190), b = Y0 + 16 + 74 * k, dim = off ? 'opacity=".25"' : '';
    [M, V, C].forEach((col, i) => { const r = f1((62 - i * 17) * k); path(`M${f1(c - r)} ${f1(b)}v-${f1(12 * k)}a${r} ${r} 0 0 1 ${2 * r} 0v${f1(12 * k)}`, 'none', col, f1(7 * k), dim); });
    path(`M${f1(c - 84 * k)} ${f1(b)}h${f1(168 * k)}`, 'none', C, 4, dim);
    const size = Math.min(26, (w - 46) / (Math.min(d.name.length, 16) * .602)), n = cut(d.name, 16), tw = Math.min(w - 46, n.length * size * .602);
    circ(c - tw / 2 - 3, Y0 + h - 25, 6, LAMP[st]); text(c + 9, Y0 + h - 17, n, size, w - 46, off ? '#8d86b8' : '#fff');
  }

  const PART = {
    router: { w: 350, h: 158, draw(cx, y) {
      for (const dx of [-120, -45, 45, 120]) { rect(cx + dx - 7, y - 150, 14, 100, 7, '#2a2164'); circ(cx + dx, y - 148, 5, M); }
      box(cx - 175, y - 78, 350, 78, 18); for (let i = 0; i < 6; i++) led(cx - 140 + i * 30, y - 42, i < 4 ? C : G, 16, 12, i < 2); circ(cx + 130, y - 36, 12, M, INK, 4);
    } },
    switch: { w: 540, h: 78, draw(cx, y) {
      box(cx - 270, y - 78, 540, 78, 10);
      for (let i = 0; i < 12; i++) { rect(cx - 246 + i * 33, y - 44, 25, 24, 3, '#0a0726', INK, 3); rect(cx - 241 + i * 33, y - 57, 6, 5, 1, rnd() < .7 ? G : O, 'none', 0, 'class="blink"'); }
      led(cx + 190, y - 42, C); led(cx + 220, y - 42, G);
    } },
    pi: { w: 236, h: 142, draw(cx, y) {
      const w = 212, h = 142, x = cx - w / 2 - 8, t = y - h;
      rect(x, t, w, h, 14, 'url(#pcb)'); path(`M${x + 12} ${t + 8}h${w - 60}`, 'none', '#7dffb0', 3, 'opacity=".6"');
      for (const [hx, hy] of [[14, 16], [14, h - 16], [w - 62, h - 16]]) circ(x + hx, t + hy, 6, '#ffd166', INK, 3);
      rect(x + 30, t + 12, 122, 20, 3, '#120d35', INK, 3);
      for (let i = 0; i < 10; i++) for (const r of [0, 1]) circ(x + 37 + i * 12, t + 17.5 + r * 9, 2.8, '#ffd166');
      rect(x + 52, t + 52, 50, 50, 6, '#d9dcf0'); path(`M${x + 60} ${t + 62}h26`, 'none', '#fff', 4); rect(x + 114, t + 58, 28, 36, 4, '#17113f');
      [36, 36, 44].forEach((hh, i) => { const yy = t + 6 + i * 43; rect(x + w - 46, yy, 66, hh - 2, 4, '#c4c8e6'); rect(x + w + 4, yy + 7, 12, hh - 17, 2, i < 2 ? '#2b3bd6' : '#17113f', INK, 2); });
      rect(x + 28, t + h - 14, 26, 18, 4, '#c4c8e6', INK, 4); rect(x + 68, t + h - 14, 20, 18, 4, '#c4c8e6', INK, 4);
      led(x + 12, t + 58, G, 12, 10, 1); led(x + 12, t + 80, '#ff4d5e', 12, 10);
    } },
    server: { w: 540, h: 218, draw(cx, y, vms, st) {
      const w = 540, h = 218, x = cx - w / 2, t = y - h; box(x, t, w, h);
      rect(x + 22, t + 28, 220, 30, 5, '#0d0930'); path(`M${x + 36} ${t + 43}h150`, 'none', '#4b3da8', 3); circ(x + 224, t + 43, 5, C);
      for (let r = 0; r < 6; r++) for (let i = 0; i < 12; i++) circ(x + 34 + i * 18 + (r % 2) * 9, t + 80 + r * 16, 5.2, '#0a0726');
      for (let i = 0; i < 3; i++) rect(x + 28 + i * 42, t + 182, 30, 15, 3, '#2b3bd6', INK, 3);
      circ(x + 226, t + 188, 24, C, 'none', 0, 'opacity=".2"'); circ(x + 226, t + 188, 17, '#0d0930', C, 4); path(`M${x + 226} ${t + 179}v8`, 'none', C, 4);
      const X = x + 266, Y0 = t + 28, n = Math.min(4, vms.length);
      if (!n) for (let i = 0; i < 4; i++) { rect(X, Y0 + i * 42, 250, 36, 6, '#1b1450', INK, 4); vents(X + 18, Y0 + 14 + i * 42, 1, 130); led(X + 180, Y0 + 12 + i * 42, G, 14, 12, 1); led(X + 210, Y0 + 12 + i * 42, C, 14, 12); }
      vms.slice(0, 4).forEach((v, i) => {
        const cols = n > 2 ? 2 : 1, rows = Math.ceil(n / cols), ww = (250 - (cols - 1) * 14) / cols, hh = (166 - (rows - 1) * 14) / rows;
        if (hh < 100) { const xx = X + (i % cols) * (ww + 14), yy = Y0 + Math.floor(i / cols) * (hh + 14), s = st(v), nm = cut(v.name, cols > 1 ? 11 : 15), sz = Math.min(22, (ww - 44) / (nm.length * .602));
          rect(xx, yy, ww, hh, 8, s === 'down' ? '#0a0726' : 'url(#vm)'); if (s === 'down') rect(xx, yy, ww, hh, 8, 'none', '#4a2f6e', 4); else neon(rr(xx, yy, ww, hh, 8), i % 2 ? C : M, 4);
          const tw = nm.length * sz * .602; circ(xx + ww / 2 - tw / 2 - 2, yy + hh / 2, 6, LAMP[s]); text(xx + ww / 2 + 10, yy + hh / 2 + sz * .35, nm, sz, ww - 40);
        } else vmWindow(X, Y0, ww, hh, v, st(v));
      });
    } },
    nas: { w: 230, h: 196, draw(cx, y) {
      const x = cx - 115, t = y - 196; box(x, t, 230, 196, 14);
      for (let i = 0; i < 4; i++) { rect(x + 20 + i * 48, t + 28, 42, 118, 5, '#0d0930', INK, 4); path(`M${x + 33 + i * 48} ${t + 44}v58`, 'none', '#4b3da8', 5); led(x + 35 + i * 48, t + 122, i === 2 ? O : G, 12, 10, 1); }
      circ(x + 36, t + 170, 9, '#0d0930', C, 4); for (let i = 0; i < 3; i++) led(x + 120 + i * 30, t + 164, [C, M, G][i]);
    } },
    drive: { w: 178, h: 104, draw(cx, y, _v, _s, d) {
      const x = cx - 80, t = y - 104, c = [C, O, G, M, Y][d.id % 5]; box(x, t, 160, 104, 14);
      circ(x + 52, t + 56, 31, '#0a0726', INK, 4); circ(x + 52, t + 56, 25, '#2f2580', '#5b4bd0', 3); circ(x + 52, t + 56, 7, c, INK, 3); path(`M${x + 88} ${t + 84}L${x + 62} ${t + 62}`, 'none', '#c4c8e6', 6);
      led(x + 116, t + 32, c, 20, 14, 1); vents(x + 108, t + 66, 2, 34, 14);
    } },
    vm: { w: 262, h: 166, draw(cx, y, _v, st, d) { vmWindow(cx - 125, y - 166, 250, 166, d, st(d)); } },
    desktop: { w: 196, h: 230, draw(cx, y) {
      const x = cx - 90, t = y - 230; box(x, t, 180, 230); rect(x + 20, t + 28, 96, 184, 8, '#0a0726', INK, 4);
      for (let i = 0; i < 3; i++) { circ(x + 68, t + 60 + i * 60, 33, M, 'none', 0, 'opacity=".25"'); fan(x + 68, t + 60 + i * 60, 26, '#fff', M); }
      circ(x + 148, t + 44, 10, '#0d0930', C, 4); rect(x + 138, t + 72, 20, 10, 2, '#2b3bd6', INK, 3); rect(x + 138, t + 92, 20, 10, 2, '#2b3bd6', INK, 3); vents(x + 134, t + 136, 5, 28);
    } },
    extender: { w: 178, h: 128, draw(cx, y) {
      for (const dx of [-54, 54]) { rect(cx + dx - 6, y - 128, 12, 74, 6, '#2a2164'); circ(cx + dx, y - 124, 4, C); }
      box(cx - 80, y - 88, 160, 88, 18);
      for (let i = 0; i < 3; i++) { const r = 12 + i * 11; path(`M${f1(cx - r * .72)} ${f1(y - 30 - r * .72)}A${r} ${r} 0 0 1 ${f1(cx + r * .72)} ${f1(y - 30 - r * .72)}`, 'none', C, 6); }
      circ(cx, y - 27, 6, C); led(cx + 48, y - 28, G, 14, 10, 1);
    } },
    miner: { w: 252, h: 128, draw(cx, y) {
      const x = cx - 120, t = y - 128; box(x, t, 240, 128); fan(x + 72, y - 60, 46);
      rect(x + 136, y - 104, 88, 50, 6, '#04121c'); neon(rr(x + 136, y - 104, 88, 50, 6), O, 3); path(`M${x + 146} ${y - 70}l14 -12 12 8 16 -18 12 12 14 -14`, 'none', O, 4);
      [C, M, O].forEach((c, i) => led(x + 146 + i * 28, y - 34, c, 16, 12, 1));
    } },
    laptop: { w: 236, h: 156, draw(cx, y) {
      rect(cx - 92, y - 156, 184, 132, 12, '#2c2272'); rect(cx - 78, y - 142, 156, 102, 6, 'url(#vm)', INK, 4);
      text(cx - 28, y - 100, '~$', 28, 60, G); rect(cx + 2, y - 120, 13, 24, 1, G, 'none', 0, 'class="blink"');
      path(`M${cx - 92} ${y - 24}h184l22 18q2 6 -6 6h-216q-8 0 -6 -6z`, 'url(#case)');
    } },
    phone: { w: 150, h: 160, draw(cx, y) { rect(cx - 41, y - 160, 82, 160, 16, '#2c2272'); rect(cx - 32, y - 146, 64, 130, 8, 'url(#sun)', INK, 4); for (let i = 0; i < 4; i++) path(`M${cx - 28} ${y - 74 + i * 14}h56`, 'none', '#120850', 3 + i); circ(cx, y - 152, 3, '#0a0726'); } },
    tablet: { w: 226, h: 150, draw(cx, y) { rect(cx - 104, y - 150, 208, 150, 16, '#2c2272'); rect(cx - 90, y - 137, 180, 124, 8, 'url(#sun)', INK, 4); for (let i = 0; i < 4; i++) path(`M${cx - 85} ${y - 68 + i * 14}h170`, 'none', '#120850', 3 + i); } },
    tv: { w: 266, h: 176, draw(cx, y) { path(`M${cx - 44} ${y - 4}h88M${cx} ${y - 28}v22`, 'none', '#4a3bb0', 12); rect(cx - 125, y - 176, 250, 148, 10, '#2c2272'); rect(cx - 112, y - 163, 224, 122, 5, 'url(#sun)', INK, 4); path(`M${cx - 16} ${y - 126}l38 24 -38 24z`, '#fff', INK, 5); } },
    streamer: { w: 186, h: 62, draw(cx, y) { box(cx - 82, y - 62, 164, 62, 14); led(cx + 44, y - 32, M, 16, 12, 1); path(`M${cx - 52} ${y - 40}l22 13 -22 13z`, C, INK, 3); } },
    console: { w: 226, h: 118, draw(cx, y) {
      path(`M${cx - 58} ${y - 104}h116c30 0 48 74 38 98c-10 18 -34 -2 -52 -28h-88c-18 26 -42 46 -52 28c-10 -24 8 -98 38 -98z`, 'url(#case)');
      path(`M${cx - 52} ${y - 80}v28M${cx - 66} ${y - 66}h28`, 'none', '#0a0726', 11); [[52, -82, G], [68, -66, M], [36, -66, C], [52, -50, O]].forEach(([dx, dy, c]) => circ(cx + dx, y + dy, 7.5, c, INK, 3)); circ(cx, y - 78, 7, V, INK, 3);
    } },
    printer: { w: 226, h: 142, draw(cx, y) { rect(cx - 60, y - 142, 120, 60, 4, '#e9ebff'); vents(cx - 42, y - 124, 2, 84); box(cx - 102, y - 94, 204, 80, 12); rect(cx - 74, y - 42, 148, 42, 4, '#e9ebff'); path(`M${cx - 54} ${y - 22}h70`, 'none', M, 5); led(cx + 62, y - 70, G, 16, 12, 1); } },
    other: { w: 186, h: 138, draw(cx, y) {
      box(cx - 82, y - 138, 164, 138, 14); circ(cx, y - 66, 50, M, 'none', 0, 'opacity=".12"');
      a(`<text x="${cx}" y="${y - 34}" font-family="Arial,Helvetica,sans-serif" font-size="92" font-weight="900" fill="${M}" stroke="${INK}" stroke-width="7" paint-order="stroke" text-anchor="middle">?</text>`);
      led(cx - 66, y - 28, C, 12, 10, 1); led(cx + 54, y - 28, O, 12, 10, 1);
    } }
  };

  function plate(cx, y, d, st, room, ips) {
    const n = cut(d.name, 20), size = Math.min(27, (room - 58) / (n.length * .602)), tw = n.length * size * .602, w = Math.max(tw + 58, ips && d.ip ? d.ip.length * 11 + 34 : 0), h = ips && d.ip ? 62 : 42;
    rect(cx - w / 2, y, w, h, 9, '#0a0726', st === 'down' ? LAMP.down : st === 'slow' ? LAMP.slow : C, 3);
    circ(cx - tw / 2 - 8, y + 21, 12, LAMP[st], 'none', 0, 'opacity=".28"'); circ(cx - tw / 2 - 8, y + 21, 7, LAMP[st]);
    text(cx + 11, y + 21 + size * .35, n, size, room - 58); if (h > 42) text(cx, y + 54, d.ip, 17, room - 20, '#a99fe0');
  }

  function backdrop(H, B) {
    // drawn wider than the picture, so the wall view fills a wide screen
    a(`<rect x="-2000" width="5200" height="${H}" fill="url(#bg)"/>`);
    for (let i = 0; i < 90; i++) { const x = rnd() * 1500; circ(i % 2 ? -x : W + x, rnd() * H * .4, [1.5, 2, 3][i % 3], "#bfe6ff", "none", 0, `opacity="${f1(.3 + rnd() * .7)}"`); }
    for (let i = 0; i < 80; i++) circ(rnd() * W, rnd() * H * .55, [1.5, 2, 3][i % 3], '#bfe6ff', 'none', 0, `opacity="${f1(.3 + rnd() * .7)}"`);
    for (const [x, y, s] of [[120, 110, 46], [1010, 90, 34], [1110, 210, 24], [205, 250, 20]]) a(`<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}z" fill="#bff4ff"/>`);
    circ(CX, 560, 540, '#ff2b9d', 'none', 0, 'opacity=".08"'); circ(CX, 560, 518, '#ff2b9d', 'none', 0, 'opacity=".12"');
    a(`<clipPath id="sc"><circle cx="${CX}" cy="560" r="501"/></clipPath>`); circ(CX, 560, 500, 'url(#sun)');
    for (let i = 0; i < 9; i++) rect(0, 390 + i * 74, W, 8 + i * 5, 0, '#1a0a62', 'none', 0, 'clip-path="url(#sc)"');
    const fl = B - 40;
    // racks down either side, leaning in
    for (const s of [1, -1]) {
      a(`<g transform="${s < 0 ? `translate(${W} 0) scale(-1 1)` : ''}">`);
      rect(170, 640, 74, fl - 640, 4, '#0d0836', '#3a22a8', 4); for (let y = 670; y < fl - 40; y += 62) { rect(180, y, 54, 44, 4, '#171050', INK, 3); led(190, y + 16, pick(), 9, 7); led(208, y + 16, pick(), 9, 7); }
      a('<g transform="skewY(9)">');
      for (const q of [-1080, -864, -648, -432, -216, 0]) {
        const foot = B - 40 - q * .16; // further out is nearer, so it stands lower
        rect(q - 40, 440, 200, foot - 440, 12, '#100a42', '#4a2bd0', 4); neon(`M${q + 160} 446V${foot - 6}`, C, 5); neon(`M${q + 146} 456V${foot - 16}`, M, 3);
        for (let y = 480; y < foot - 110; y += 116) { rect(q - 20, y, 152, 88, 8, '#1d1558'); if (q) for (let i = 0; i < 6; i++) rect(q + 36 + (i % 3) * 26, y + 22 + (i > 2 ? 24 : 0), 16, 12, 3, pick(), INK, 2); else leds(36, y + 22, 3, 2, 1); path(`M${q - 10} ${y + 72}h120`, 'none', '#0a0726', 5); }
      }
      a('</g></g>');
    }
    // the shiny floor
    a(`<rect x="-2000" y="${fl}" width="5200" height="${H - fl}" fill="url(#floor)"/>`);
    for (const x of [-2600, -1900, -1350, -900, -480, -180, 60, 270, 480, 720, 930, 1140, 1380, 1680, 2100, 2550, 3100, 3800]) path(`M${f1(CX + (x - CX) * .62)} ${fl}L${x} ${H}`, 'none', V, 2, 'opacity=".35"');
    for (const k of [.12, .34, .66]) path(`M-2000 ${f1(fl + (H - fl) * k)}H3200`, 'none', V, 2, 'opacity=".35"');
    path(`M-2000 ${fl}H3200`, 'none', V, 4, 'opacity=".8"');
    const streak = (x, w, c, op) => a(`<rect x="${x}" y="${fl}" width="${w}" height="${H - fl}" fill="${c}" opacity="${op}" mask="url(#fade)"/>`);
    for (const [w, op] of [[44, .16], [26, .2], [10, .4]]) { streak(L - w / 2, w, C, op); streak(R - w / 2, w, C, op); } streak(L + 16, 8, M, .5); streak(R - 24, 8, M, .5);
    for (let i = 0; i < 26; i++) streak(f1(L + 50 + rnd() * 580), f1(3 + rnd() * 9), pick(), f1(.15 + rnd() * .35));
    for (let i = 0; i < 12; i++) streak(f1(i < 6 ? rnd() * 190 : 1010 + rnd() * 180), f1(3 + rnd() * 9), pick(), f1(.15 + rnd() * .3));
  }

  function plant(px, py) {
    const leaf = (x, y, ang, s) => a(`<g transform="translate(${f1(x)} ${f1(y)}) rotate(${ang}) scale(${f1(s * 10) / 10})"><path d="M0 0C14 -34 58 -34 78 0C58 26 16 28 0 0z" fill="url(#leaf)" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M8 0H62M24 0L36 -12M38 0L50 -10M28 0L40 10" fill="none" stroke="#0f6b2c" stroke-width="3" stroke-linecap="round"/></g>`);
    for (const [vx, len, sway, st] of [[-64, 13, 16, 0], [-34, 8, 12, 1]]) {
      const p = []; for (let k = 0; k <= len; k++) p.push([px + vx + sway * Math.sin(k / 2.1 + st), py - 62 + k * 38]);
      path(`M${px - 40} ${py - 96}Q${f1(p[0][0] - 8)} ${py - 104} ${p.map(q => f1(q[0]) + ' ' + f1(q[1])).join('L')}`, 'none', '#0f7a34', 7);
      p.forEach((q, k) => { leaf(q[0], q[1], k % 2 ? 148 : 32, .86 - k * .02); if (k % 3 === 1) leaf(q[0], q[1] + 10, 96, .7); });
    }
    path(`M${px - 62} ${py - 84}h124l-18 84h-88z`, 'url(#pot)'); rect(px - 70, py - 98, 140, 26, 8, '#ff9a55');
    for (const [g, s] of [[-172, 1], [-8, 1], [-148, 1.2], [-32, 1.2], [-122, 1.3], [-58, 1.3], [-90, 1.4]]) leaf(px, py - 94, g, s);
  }

  // devices: [{id,name,type,ip,inside,show}], lights: {id: up|slow|down|unknown}
  function drawRack(devices, lights = {}, opt = {}) {
    o = []; rnd = seed(77);
    const shown = devices.filter(d => d.show), ids = new Map(shown.map(d => [d.id, d])), st = d => lights[d.id] || 'unknown';
    const host = d => (d.type === 'vm' && ids.get(d.inside)?.type === 'server' ? d.inside : 0);
    const vms = id => shown.filter(d => host(d) === id);
    const spare = d => host(d) && vms(host(d)).indexOf(d) > 3; // only four windows fit in a box
    const own = shown.filter(d => !host(d) || spare(d));
    const top = own.find(d => d.type === 'router');
    const rows = []; let row = null;
    for (const d of own.filter(d => d !== top)) {
      const p = PART[d.type] || PART.other;
      if (!row || row.w + GAP + p.w > ROOM) rows.push(row = { w: -GAP, h: 0, items: [] });
      row.items.push([d, p]); row.w += GAP + p.w; row.h = Math.max(row.h, p.h);
    }
    const tag = opt.ips ? 72 : 52, slot = r => r.h + tag + 40;
    const B = Math.max(1010, T + 14 + rows.reduce((n, r) => n + slot(r), 0) + 96), H = B + 190;
    a(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Cartoon rack: ${esc(shown.map(d => d.name).join(', ')) || 'empty'}"><defs>`);
    const grad = (id, dir, stops) => a(`<linearGradient id="${id}" x1="0" y1="0" ${dir}>${stops.map(([k, c]) => `<stop offset="${k}" stop-color="${c}"/>`).join('')}</linearGradient>`);
    const down = 'x2="0" y2="1"', diag = 'x2="1" y2="1"';
    grad('bg', down, [[0, '#04021a'], [.5, '#170a66'], [1, '#0a0433']]); grad('sun', down, [[0, '#ffb02e'], [.25, '#ff6a4a'], [.5, '#ff1f9d'], [1, '#6a1dff']]);
    grad('case', down, [[0, '#5546c4'], [.22, '#30257c'], [1, '#1b1450']]); grad('pcb', diag, [[0, '#22d383'], [1, '#067a5a']]); grad('vm', down, [[0, '#34107a'], [1, '#0a0530']]);
    grad('post', 'x2="1" y2="0"', [[0, '#6d3bf0'], [1, '#2a1580']]); grad('leaf', diag, [[0, '#c6ff3d'], [1, '#169a3a']]); grad('pot', diag, [[0, '#ff7a3c'], [1, '#d63a3a']]); grad('floor', down, [[0, '#12075a'], [1, '#050218']]);
    grad('fg', down, [[0, '#fff'], [1, '#000']]); a('<mask id="fade" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#fg)"/></mask></defs>');
    backdrop(H, B);
    [[C, 60], [M, 105], [O, 150]].forEach(([c, d]) => {
      const end = B + 40 + d / 4; // off the edge of the picture, then away across the wall view
      neon(`M${R - 10} ${T + 330 + d}C${R + d + 30} ${T + 360 + d} ${R + d + 10} ${B - 160} ${R + d - 20} ${B + 18}S${R + d / 2 + 150} ${end + 16} ${W + 30} ${end}C${W + 330} ${end - 40} ${W + 700} ${end + 20} 3200 ${end + 20}`, c, 6);
    });
    const body = (d, fn) => { a(`<g opacity="${st(d) === 'down' ? .4 : 1}">`); fn(); a('</g>'); };
    if (top) { const cx = CX + 78; body(top, () => PART.router.draw(cx, T - 7)); }
    rect(L, T, R - L, B - T, 22, '#0b0730');
    for (const x of [L + 14, R - 46]) { rect(x, T + 14, 32, B - T - 28, 8, 'url(#post)', INK, 4); for (let y = T + 34; y < B - 40; y += 34) rect(x + 10, y, 12, 14, 3, '#0b0730', 'none', 0); }
    let y = T + 14;
    for (const r of rows) {
      y += slot(r); const s = y - tag, pad = (ROOM - r.w) / (r.items.length + 1);
      rect(L + 46, s, R - L - 92, 12, 3, '#7a4dff', INK, 4);
      let x = CX - ROOM / 2 + pad; const plates = [];
      for (const [d, p] of r.items) { const cx = f1(x + p.w / 2); body(d, () => p.draw(cx, s, vms(d.id), st, d)); if (d.type !== 'vm' || (opt.ips && d.ip)) plates.push([cx, d, p.w + pad]); x += p.w + GAP + pad; }
      for (const [cx, d, room] of plates) plate(cx, s + 2, d, st(d), Math.max(150, room), opt.ips);
    }
    // whatever room is left at the bottom gets blinkenlights
    for (let by = B - 24; by - 64 > y + 8; by -= 84) { rect(CX - 270, by - 64, 540, 64, 8, '#1a1445'); leds(CX - 244, by - 48, 6, 2, 1); for (let i = 0; i < 12; i++) path(`M${CX - 60 + i * 17} ${by - 48}v32`, 'none', '#0a0726', 7); leds(CX + 172, by - 37, 3, 1, 1); }
    neon(rr(L, T, R - L, B - T, 22), C, 8); neon(rr(L + 11, T + 11, R - L - 22, B - T - 22, 14), M, 3);
    for (const x of [L + 60, R - 120]) rect(x, B + 4, 60, 26, 8, '#2a1580');
    plant(L + 92, T - 4);
    if (top) plate(CX + 78, T - 30, top, st(top), 330, opt.ips);
    if (opt.credit) { rect(W - 344, H - 48, 330, 34, 8, '#07051a', 'none', 0, 'opacity=".6"'); text(W - 179, H - 25, 'made with SHH Rack Toon', 20, 300, '#c9c1ff'); }
    a('</svg>');
    return { svg: o.join(''), w: W, h: H };
  }
  root.drawRack = drawRack; root.LAMP = LAMP;
})(typeof window === 'undefined' ? module.exports : window);

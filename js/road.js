// 賽車畫面：平板是第一人稱駕駛視角，大螢幕是有彎道和直線的賽車場
const imgCache = {};
function chibiImg(char, color, outfit) {
  const k = char + color + (outfit || '');
  if (!imgCache[k]) { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(chibi(char, color, 120, 'happy', outfit).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); imgCache[k] = i; }
  return imgCache[k];
}
const driverOf = (t, room) => run(t, room).driver || { char: t.char, color: t.color };

// 賽道形狀：[長度, 彎度]。直線、彎道、S 彎交錯
const TRACK = [[30,0],[30,2.6],[20,0],[25,-3.4],[18,0],[18,3],[18,-3],[30,0],[35,1.6],[15,0],[25,-2]];
const CURVES = TRACK.flatMap(([n, c]) => Array.from({ length: n }, (_, i) => c * Math.sin(Math.PI * (i + .5) / n)));

function cockpitView(canvas, getRoom, me, lite) {
  const g = canvas.getContext('2d');
  let shown = null, cam = 0, last = performance.now(), boost = 0, steer = 0;
  const quad = (c, x1, y1, w1, x2, y2, w2) => { g.fillStyle = c; g.beginPath(); g.moveTo(x1 - w1, y1); g.lineTo(x2 - w2, y2); g.lineTo(x2 + w2, y2); g.lineTo(x1 + w1, y1); g.fill(); };
  function frame(now) {
    if (!canvas.isConnected) return;
    requestAnimationFrame(frame);
    if (lite && now - last < 45) return;   // 大螢幕同時畫多個畫面，降低更新率
    const room = getRoom(); if (!room || !room.meta || !room.teams[me]) return;
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    const dpr = lite ? 1 : Math.min(1.5, window.devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W) return;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = room.teams[me], r = run(t, room), drv = driverOf(t, room);
    if (shown === null) shown = r.pos;
    const gap = r.pos - shown; shown += gap * Math.min(1, dt * 3);
    boost += (Math.min(1, Math.max(0, gap)) - boost) * Math.min(1, dt * 6);
    const running = isRunning(room.meta);
    const broken = running && isBroken(r);
    const speed = running && !broken ? (r.tangled ? 3 : 7 * Math.pow(.5, Math.min(3, r.miss || 0))) + boost * 30 : 0;   // 每秒幾段路
    cam += speed * dt;
    const i0 = Math.floor(cam), frac = cam - i0, curve = CURVES[i0 % CURVES.length];
    steer += (curve - steer) * Math.min(1, dt * 4);
    const hor = H * .36, N = 70;
    // 天空、遠山
    const sky = g.createLinearGradient(0, 0, 0, hor); sky.addColorStop(0, '#7cc8ff'); sky.addColorStop(1, '#e8f8ff'); g.fillStyle = sky; g.fillRect(0, 0, W, hor + 1);
    g.fillStyle = '#9fd39a';
    for (let k = -1; k < 7; k++) { const x = ((k * W / 5 - cam * steer * .6) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * .2; g.beginPath(); g.ellipse(x, hor + 4, W * .14, H * (.07 + (k % 3 + 3) % 3 * .025), 0, Math.PI, 0); g.fill(); }
    // 由近到遠投影
    const segs = []; let x = 0, dx = -curve * frac;
    for (let n = 0; n <= N; n++) {
      const z = n - frac + 1.6, s = 1.6 / z;
      segs.push({ s, y: hor + (H - hor) * s, x: W / 2 + x * s * W * .012, w: W * .62 * s });
      x += dx; dx += CURVES[(i0 + n) % CURVES.length] * .22;
    }
    for (let n = N - 1; n >= 0; n--) {
      const a = segs[n], b = segs[n + 1], odd = ((i0 + n) >> 1) % 2;
      g.fillStyle = odd ? '#7ecb5f' : '#8ed66e'; g.fillRect(0, b.y, W, a.y - b.y + 1);
      quad(odd ? '#ff5d6c' : '#fff', a.x, a.y, a.w * 1.14, b.x, b.y, b.w * 1.14);
      quad(odd ? '#6d7683' : '#747d8a', a.x, a.y, a.w, b.x, b.y, b.w);
      if (odd) for (const lane of [-.34, .34]) quad('#fff', a.x + a.w * lane, a.y, a.w * .018, b.x + b.w * lane, b.y, b.w * .018);
    }
    // 路邊風景與彎道指標
    for (let n = N - 1; n > 0; n--) {
      const idx = i0 + n, p = segs[n], size = W * .3 * p.s;
      if (idx % 6 === 0) for (const side of [-1, 1]) {
        const px = p.x + side * p.w * 1.5; g.font = `${Math.max(4, size)}px sans-serif`; g.textAlign = 'center';
        g.fillText(['🌳', '🌲', '🌷', '🏠', '🌳', '🎈'][(idx / 6 + (side > 0 ? 2 : 0)) % 6], px, p.y);
      }
      const c = CURVES[idx % CURVES.length];
      if (idx % 5 === 2 && Math.abs(c) > 1.8) { const px = p.x - Math.sign(c) * p.w * 1.25; g.fillStyle = '#ffd966'; g.fillRect(px - size * .25, p.y - size * .7, size * .5, size * .4); g.fillStyle = '#5a3b2e'; g.font = `bold ${size * .34}px sans-serif`; g.textAlign = 'center'; g.fillText(c > 0 ? '»' : '«', px, p.y - size * .39); }
    }
    // 終點拱門
    const toGo = Math.round((GOAL.race - shown % GOAL.race) * 3.5) + 3;
    if (toGo > 0 && toGo < N) { const p = segs[toGo], h = p.w * 1.1, cell = p.w * 2.3 / 12;
      for (let k = 0; k < 12; k++) for (let j = 0; j < 2; j++) { g.fillStyle = (k + j) % 2 ? '#222' : '#fff'; g.fillRect(p.x - p.w * 1.15 + k * cell, p.y - h + j * cell * .7, cell + 1, cell * .7 + 1); }
      g.fillStyle = '#ff5d6c'; g.fillRect(p.x - p.w * 1.18, p.y - h, p.w * .08, h); g.fillRect(p.x + p.w * 1.1, p.y - h, p.w * .08, h); }
    // 其他組的車（領先的看得更遠）
    teamList(room).filter(([id]) => id !== me).map(([id, o]) => ({ id, o, d: 7 + (run(o, room).pos - shown) * 3 })).sort((a, b) => b.d - a.d).forEach(({ id, o, d }) => {
      if (d < 2.5 || d > N - 2) return;
      const n = Math.floor(d), p = segs[n], q = segs[n + 1], f = d - n;
      const s = p.s + (q.s - p.s) * f, y = p.y + (q.y - p.y) * f, w = W * .62 * s, cx = p.x + (q.x - p.x) * f + w * .66 * laneX(id, room.meta.cfg.groups.length);
      const cw = w * (room.meta.cfg.groups.length > 4 ? .3 : .38), drv2 = driverOf(o, room), img = chibiImg(drv2.char, drv2.color);
      if (img.complete) g.drawImage(img, cx - cw * .38, y - cw * 1.1, cw * .76, cw * .95);
      g.fillStyle = '#333'; g.fillRect(cx - cw * .55, y - cw * .22, cw * .2, cw * .22); g.fillRect(cx + cw * .35, y - cw * .22, cw * .2, cw * .22);
      g.fillStyle = drv2.color; g.beginPath(); g.roundRect ? g.roundRect(cx - cw / 2, y - cw * .45, cw, cw * .33, cw * .1) : g.rect(cx - cw / 2, y - cw * .45, cw, cw * .33); g.fill();
      g.fillStyle = '#fff'; g.font = `bold ${Math.max(9, cw * .2)}px sans-serif`; g.textAlign = 'center'; g.fillText(teamName(id) + (drv2.n != null ? ` ${no(drv2.n)}號` : ''), cx, y - cw * .2);
    });
    // 加速線
    if (boost > .08) { g.strokeStyle = `rgba(255,255,255,${boost})`; g.lineWidth = 3; for (let k = 0; k < 18; k++) { const an = Math.random() * Math.PI * 2, r1 = W * (.3 + Math.random() * .2); g.beginPath(); g.moveTo(W / 2 + Math.cos(an) * r1, hor + Math.sin(an) * r1 * .6); g.lineTo(W / 2 + Math.cos(an) * r1 * 1.4, hor + Math.sin(an) * r1 * .84); g.stroke(); } }
    // 車頭、方向盤、貓掌
    const bob = running ? Math.sin(now / 70) * (1 + boost * 2) : 0, fur = (CHARS[drv.char] || CHARS.orange).fur;
    g.save(); g.translate(W / 2, H + bob);
    g.fillStyle = drv.color; g.strokeStyle = '#5a3b2e'; g.lineWidth = 3; g.beginPath(); g.moveTo(-W * .36, 2); g.quadraticCurveTo(-W * .22, -H * .2, 0, -H * .2); g.quadraticCurveTo(W * .22, -H * .2, W * .36, 2); g.fill(); g.stroke();
    g.translate(0, -H * .05); g.rotate(steer * .12);
    const R = H * .2;
    g.lineWidth = R * .2; g.strokeStyle = '#3d3540'; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(-R, 0); g.lineTo(R, 0); g.stroke();
    for (const side of [-1, 1]) { g.fillStyle = fur; g.strokeStyle = '#5a3b2e'; g.lineWidth = 3; g.beginPath(); g.arc(side * R * .9, -R * .45, R * .27, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = '#ffb3c1'; g.beginPath(); g.arc(side * R * .9, -R * .4, R * .11, 0, Math.PI * 2); g.fill(); }
    g.restore();
    if (running && r.miss) { g.fillStyle = `rgba(255,60,60,${Math.min(.35, .12 * r.miss)})`; g.fillRect(0, H - H * .12, W, H * .12); g.fillStyle = '#fff'; g.strokeStyle = '#a81f2d'; g.lineWidth = 5; g.font = `bold ${H * .11}px sans-serif`; g.textAlign = 'center'; const msg = r.miss > 1 ? `連續減速 ×${r.miss}` : '減速！'; g.strokeText(msg, W / 2, H * .24); g.fillText(msg, W / 2, H * .24); }
    if (broken) {
      g.fillStyle = `rgba(230,20,40,${Math.floor(now / 250) % 2 ? .6 : .25})`; g.fillRect(0, 0, W, H);
      g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#7a0c18'; g.fillStyle = '#fff';
      [['🔧 車子拋錨了！', .13, .4], [`冷靜一下 ${Math.ceil((r.broken - Net.now()) / 1000)} 秒`, .12, .58]].forEach(([s, k, y]) => { g.font = `bold ${H * k}px sans-serif`; g.strokeText(s, W / 2, H * y); g.fillText(s, W / 2, H * y); });
    }
    // 後照鏡裡是現在的駕駛
    const mw = H * .3; g.fillStyle = '#eaf7ff'; g.strokeStyle = '#3d3540'; g.lineWidth = 5; g.beginPath(); g.rect(W - mw - 12, 10, mw, mw * .8); g.fill(); g.stroke();
    const face = chibiImg(drv.char, drv.color); if (face.complete) g.drawImage(face, 0, 0, face.width, face.height * .74, W - mw - 12 + mw * .12, 14, mw * .76, mw * .74);
    // 字的大小跟著畫面大小走
    const k = Math.max(1, Math.min(2.2, Math.min(W, H * 1.4) / 360));
    g.font = `bold ${15 * k}px sans-serif`; g.textAlign = 'left';
    [`時速 ${Math.round(speed * 4)} 公里`, `第 ${Math.floor(r.pos / GOAL.race) + 1} 圈`].forEach((s, i) => { const y = H - 10 - (i + 1) * 24 * k - i * 4; g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(12, y, 116 * k, 24 * k); g.fillStyle = '#5a3b2e'; g.fillText(s, 12 + 8 * k, y + 17 * k); });
    if (drv.n != null) { g.fillStyle = '#fff'; g.fillRect(W - mw - 12, mw * .8 + 14, mw, 24 * k); g.fillStyle = '#5a3b2e'; g.textAlign = 'center'; g.fillText(`${no(drv.n)} 號`, W - mw / 2 - 12, mw * .8 + 14 + 18 * k); }
    if (r.tangled) { g.font = `${H * .25}px sans-serif`; g.textAlign = 'center'; g.fillText('🧶', W * .22, H * .8); }
    if (r.shield) { g.strokeStyle = 'rgba(120,220,255,.85)'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10); }
  }
  requestAnimationFrame(frame);
}

const CIRCUIT = 'M 250 400 L 720 400 C 850 400 935 345 925 250 C 915 165 830 170 780 215 C 720 270 650 255 640 185 C 632 120 700 120 760 110 C 850 95 830 40 740 45 L 420 55 C 330 60 350 165 440 170 C 540 178 530 290 430 285 C 340 280 350 205 270 185 C 250 90 90 60 80 180 C 60 320 130 400 250 400 Z';
function circuitView(el, room, me) {
  if (!$('.circuit', el)) {
    el.innerHTML = `<svg class="circuit" viewBox="0 0 1000 460" style="display:block;width:100%;background:#8ed66e">
      <g font-size="34"><text x="150" y="260">🌳🌳</text><text x="560" y="355">⛲</text><text x="840" y="120">🌲🌲</text><text x="580" y="120">🏠</text><text x="30" y="440">🌷🌷🌷</text><text x="900" y="420">🎈</text><text x="200" y="345">🏕️</text></g>
      <path d="${CIRCUIT}" fill="none" stroke="#fff" stroke-width="66"/><path d="${CIRCUIT}" fill="none" stroke="#ff5d6c" stroke-width="66" stroke-dasharray="18 18"/>
      <path class="road" d="${CIRCUIT}" fill="none" stroke="#6d7683" stroke-width="52"/><path d="${CIRCUIT}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="12 14"/>
      <g transform="translate(250 374)">${[0,1].map(i => [0,1,2,3,4,5].map(j => `<rect x="${i * 9}" y="${j * 8.7}" width="9" height="8.7" fill="${(i + j) % 2 ? '#222' : '#fff'}"/>`).join('')).join('')}</g>
      <g class="cars"></g></svg>`;
  }
  const svg = $('.circuit', el), path = $('.road', el), L = path.getTotalLength();
  svg.data = { room, me };
  if (svg.running) return;
  svg.running = true; const shown = {};
  const tick = () => {
    if (!svg.isConnected) return;
    requestAnimationFrame(tick);
    const { room, me } = svg.data, layer = $('.cars', svg);
    teamList(room).forEach(([id, t]) => {
      let car = $(`[data-id="${id}"]`, layer);
      const d = driverOf(t, room), key = d.char + d.color + (d.n || 0);
      if (!car) { car = document.createElementNS('http://www.w3.org/2000/svg', 'g'); car.dataset.id = id; layer.appendChild(car); }
      if (car.dataset.key !== key) { car.dataset.key = key; car.innerHTML = `<g class="body"><rect x="-27" y="-14" width="54" height="28" rx="11" fill="${d.color}" stroke="#5a3b2e" stroke-width="3"/><g fill="#333"><rect x="-22" y="-19" width="13" height="7"/><rect x="11" y="-19" width="13" height="7"/><rect x="-22" y="12" width="13" height="7"/><rect x="11" y="12" width="13" height="7"/></g></g><image href="${chibiImg(d.char, d.color).src}" x="-22" y="-46" width="44" height="55"/><text y="30" text-anchor="middle" font-size="17" font-weight="bold" fill="#fff" stroke="#5a3b2e" stroke-width="3" paint-order="stroke">${id === me ? '★' : ''}${teamName(id)}${d.n ? ` ${d.n}號` : ''}</text>`; }
      const target = run(t, room).pos / GOAL.race;
      shown[id] = shown[id] === undefined ? target : shown[id] + (target - shown[id]) * .07;
      // 起跑時前後錯開排隊，跑一段後就照實際位置
      const grid = (+id.slice(1) - 1) * 36 * Math.max(0, 1 - shown[id] * 8), s = ((shown[id] * L - grid) % L + L) % L, p = path.getPointAtLength(s), q = path.getPointAtLength((s + 3) % L), a = Math.atan2(q.y - p.y, q.x - p.x), off = 19 * laneX(id, room.meta.cfg.groups.length);
      car.classList.toggle('blink', isBroken(run(t, room)));
      car.setAttribute('transform', `translate(${p.x - Math.sin(a) * off} ${p.y + Math.cos(a) * off})`);
      $('.body', car).setAttribute('transform', `rotate(${a * 180 / Math.PI})`);
    });
  };
  tick();
}

// 平板上正在作答的三塊數字浮冰（由 Play.penguin 設定）
let IceChoice = null;
// 三塊浮冰在畫面上的位置
const floeSpots = (W, H) => [.19, .5, .81].map(k => ({ x: W * k, y: H * .44, rx: Math.min(W * .14, H * .2) }));
// 動物跳浮冰：第一人稱（看著自己的夥伴一塊一塊往前跳）
function iceView(canvas, getRoom, me, lite) {
  const g = canvas.getContext('2d');
  let shown = null, last = performance.now(), total = null, splash = 0;
  const floe = (x, y, rx, color) => {
    g.fillStyle = '#9fd4ee'; g.beginPath(); g.ellipse(x, y + rx * .09, rx, rx * .3, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = color || '#fff'; g.strokeStyle = '#7ab8d8'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, rx, rx * .3, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  };
  const text = (s, x, y, size, fill) => { g.font = `bold ${size}px sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = Math.max(3, size * .18); g.strokeStyle = '#5a3b2e'; g.strokeText(s, x, y); g.fillStyle = fill || '#fff'; g.fillText(s, x, y); };
  if (!lite) {
    canvas.style.touchAction = 'manipulation'; canvas.style.cursor = 'pointer';
    canvas.onpointerdown = e => {
      const c = IceChoice; if (!c) return;
      const box = canvas.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
      const i = floeSpots(box.width, box.height).findIndex(s => Math.abs(x - s.x) < s.rx * 1.12 && Math.abs(y - s.y) < s.rx * .85);
      if (i >= 0) c.pick(i);
    };
  }
  // 選浮冰：答對跳過去；答錯浮冰裂開、掉進海裡，再游回原地
  function drawChoose(c, W, H, drv, now) {
    const spots = floeSpots(W, H), home = { x: W / 2, y: H * .84 }, w = Math.min(H * .27, W * .34), j = c.jump;
    const p = j ? (now - j.t0) / (j.ok ? 600 : 1400) : 1;
    // 遠近層次：1＝有數字的三塊，2～4＝海平線附近的小浮冰；答對時每一排往前移一層、變大
    const step = j && j.ok ? Math.min(1, p) : 0, ease = step * step * (3 - 2 * step);
    const rowY = [0, .44, .378, .338, .313, .302], spread = [0, 1, .74, .55, .42, .34], size = [0, 1, .6, .4, .27, .18];
    const mix = (a, b) => a + (b - a) * ease;
    const spotAt = (L, i) => ({ x: W * (.5 + [-.31, 0, .31][i] * mix(spread[L], spread[L - 1])), y: H * mix(rowY[L], rowY[L - 1]), rx: spots[i].rx * mix(size[L], size[L - 1]) });
    for (let L = 5; L >= 2; L--) {
      if (L === 5) g.globalAlpha = ease;   // 最遠的新一排慢慢浮現
      for (let i = 0; i < 3; i++) { const f = spotAt(L, i); floe(f.x, f.y, f.rx); }
      g.globalAlpha = 1;
    }
    // 答對：跳上去的那塊浮冰滑到腳下，其他的和原本腳下那塊往後退出畫面
    const base = { x: home.x, y: home.y + H * .02, rx: w * .8 };
    const landing = j && j.ok ? { x: mix(spots[j.i].x, base.x), y: mix(spots[j.i].y, base.y), rx: mix(spots[j.i].rx, base.rx) } : null;
    spots.forEach((s, i) => {
      if (landing) {
        if (i === j.i) return;
        g.globalAlpha = 1 - ease; floe(s.x + Math.sign(s.x - W / 2) * W * .2 * ease, s.y + H * .25 * ease, s.rx * (1 + .4 * ease)); g.globalAlpha = 1;
        return;
      }
      const cracking = j && !j.ok && j.i === i && p < 1;
      if (c.broken.includes(i) && !cracking) { text('〰️', s.x, s.y + 8, s.rx * .5); return; }
      if (cracking && p > .28) {   // 裂成兩半往下沉
        const k = Math.min(1, (p - .28) / .45);
        g.globalAlpha = 1 - k;
        for (const side of [-1, 1]) floe(s.x + side * s.rx * (.45 + k * .35), s.y + k * H * .08, s.rx * .5);
        g.globalAlpha = 1;
      } else { floe(s.x, s.y, s.rx); g.font = `bold ${s.rx * .62}px sans-serif`; g.textAlign = 'center'; g.fillStyle = '#3f2a24'; g.fillText(c.vals[i], s.x, s.y + s.rx * .2); }
    });
    if (landing) {
      g.globalAlpha = 1 - ease; floe(base.x, base.y + H * .3 * ease, base.rx * (1 + .3 * ease)); g.globalAlpha = 1;
      floe(landing.x, landing.y, landing.rx);
    } else floe(base.x, base.y, base.rx);
    let x = home.x, y = home.y, look = drv, scale = 1, cold = false;
    if (j && p < 1) {
      const s = spots[j.i]; look = j.look;
      const arc = (a, b, k) => { x = a.x + (b.x - a.x) * k; y = a.y + (b.y - a.y) * k - Math.sin(Math.PI * k) * H * .2; };
      if (j.ok) {   // 往前跳，浮冰同時迎面靠近
        x = home.x + (landing.x - home.x) * ease; y = home.y + (landing.y - base.y) * ease - Math.sin(Math.PI * p) * H * .22; scale = 1 - Math.sin(Math.PI * p) * .12;
      }
      else if (p < .28) { arc(home, s, p / .28); scale = 1 - p; }
      else if (p < .72) { const k = (p - .28) / .44; x = s.x + Math.sin(now / 30) * 5; y = s.y + Math.min(1, k * 2) * H * .09; scale = .72; cold = true; }
      else { arc({ x: s.x, y: s.y + H * .09 }, home, (p - .72) / .28); scale = .72 + (p - .72); }
    }
    const img = chibiImg(look.char, look.color, 'snow'), cw = w * scale, ch = cw * 1.25;
    if (img.complete) {
      if (cold) { g.save(); g.beginPath(); g.rect(x - cw, y - ch * 1.6, cw * 2, ch * 1.6 - ch * .42); g.clip(); }   // 半身泡在海裡
      g.drawImage(img, x - cw / 2, y - ch * .94 + (j && p < 1 ? 0 : Math.sin(now / 250) * 2), cw, ch);
      if (cold) g.restore();
    }
    if (cold) { g.font = `${H * .09}px sans-serif`; g.textAlign = 'center'; for (let k = 0; k < 7; k++) g.fillText('💧', x + Math.cos(k * .9) * cw * .8, y - ch * .4 - Math.abs(Math.sin(k * 1.7)) * H * .08); g.fillText('🥶', x, y - ch); text('撲通！好冷～', W / 2, H * .66, H * .085); }
  }
  // 冰塊貓咪：半透明冰塊把夥伴包住
  const iceCube = (x, foot, w, H, r) => {
    const cw = w * 1.15, ch = w * 1.4, x0 = x - cw / 2, y0 = foot - ch;
    g.beginPath(); if (g.roundRect) g.roundRect(x0, y0, cw, ch, cw * .16); else g.rect(x0, y0, cw, ch);
    g.fillStyle = 'rgba(150,215,255,.55)'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(x0 + cw * .14, y0 + ch * .4); g.lineTo(x0 + cw * .14, y0 + ch * .14); g.lineTo(x0 + cw * .38, y0 + ch * .14); g.stroke();
    text('❄️', x0 + cw, y0 + ch * .2, H * .08); text(`🧊 冰塊貓咪！解凍中…`, canvas.clientWidth / 2, H * .2, H * .075, '#bfe9ff');
  };
  function frame(now) {
    if (!canvas.isConnected) return;
    requestAnimationFrame(frame);
    if (lite && now - last < 45) return;
    const room = getRoom(); if (!room || !room.meta || !room.teams[me]) return;
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    const dpr = lite ? 1 : Math.min(1.5, window.devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H) return;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = room.teams[me], r = run(t, room), drv = driverOf(t, room), goal = goalOf(room.meta);
    const choosing = !lite && IceChoice;
    if (choosing) shown = r.pos;
    if (shown === null || r.pos < shown) shown = r.pos;
    const gap = r.pos - shown; if (gap > 0) shown += Math.min(gap, dt * Math.max(1.8, gap * 2.5));
    if (total !== null && r.total > total && r.ok === false) splash = now + 700;
    total = r.total;
    const hor = H * .3, ground = H * .84;
    const sky = g.createLinearGradient(0, 0, 0, hor); sky.addColorStop(0, '#8fd0ff'); sky.addColorStop(1, '#eefaff'); g.fillStyle = sky; g.fillRect(0, 0, W, hor);
    const sea = g.createLinearGradient(0, hor, 0, H); sea.addColorStop(0, '#8fd6ee'); sea.addColorStop(1, '#2f8fc4'); g.fillStyle = sea; g.fillRect(0, hor, W, H - hor);
    for (let k = 0; k < 6; k++) { const x = W * (k * .2 - .05); g.fillStyle = k % 2 ? '#fff' : '#dff2fb'; g.beginPath(); g.moveTo(x, hor); g.lineTo(x + W * .07, hor - H * (.07 + k % 3 * .025)); g.lineTo(x + W * .15, hor); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2;
    for (let k = 0; k < 22; k++) { const u = ((k * .137 - shown * .23) % 1 + 1) % 1, y = hor + (H - hor) * u * u, x = (k * 263 % 997) / 997 * W + Math.sin(now / 600 + k) * 8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14 * u + 4, y - 6 * u - 2, x + 28 * u + 8, y); g.stroke(); }
    const at = d => { const s = 1 / (1 + Math.max(-.3, d) * .6); return { s, y: hor + (ground - hor) * s }; };
    const left = goal - shown;
    if (!choosing) {
    // 終點冰島
    if (left < 8) { const p = at(left); floe(W / 2, p.y - p.s * H * .03, W * .42 * p.s); g.fillStyle = '#5a3b2e'; g.fillRect(W / 2 + W * .16 * p.s, p.y - H * .42 * p.s, Math.max(2, 5 * p.s), H * .4 * p.s); g.fillStyle = '#ff5d6c'; g.beginPath(); g.moveTo(W / 2 + W * .16 * p.s, p.y - H * .42 * p.s); g.lineTo(W / 2 + W * .3 * p.s, p.y - H * .36 * p.s); g.lineTo(W / 2 + W * .16 * p.s, p.y - H * .3 * p.s); g.fill(); text('終點', W / 2, p.y - H * .44 * p.s, Math.max(10, H * .11 * p.s), '#ffd966'); }
    // 其他組：在左右兩邊的水道
    const mine = +me.slice(1);
    const others = teamList(room).filter(([id]) => id !== me).map(([id, o]) => ({ id, o, d: Math.max(.7, Math.min(12, run(o, room).pos - shown + 1.2)), k: +id.slice(1) - mine }));
    const laneAt = (k, s) => W / 2 + Math.sign(k) * W * (.22 + (Math.abs(k) - 1) * .06) * (.35 + .65 * s);
    for (let n = 7; n >= 0; n--) {
      const d = n - (shown % 1); if (d < -.3 || Math.floor(shown) + n > goal) continue;
      const p = at(d); if (n) floe(W / 2 + Math.sin((Math.floor(shown) + n) * 2.1) * W * .025 * p.s, p.y, W * .17 * p.s);
    }
    others.sort((a, b) => b.d - a.d).forEach(({ id, o, d, k }) => {
      const p = at(d), x = laneAt(k, p.s), dr = driverOf(o, room), img = chibiImg(dr.char, dr.color, 'snow'), w = Math.max(20, H * .3 * p.s);
      floe(x, p.y, w * .62);
      if (img.complete) g.drawImage(img, x - w / 2, p.y - w * 1.2 + Math.sin(now / 300 + d) * 2, w, w * 1.25);
      text(teamName(id), x, p.y + Math.max(12, H * .045), Math.max(10, H * .055 * (.5 + p.s / 2)));
    });
    // 自己的夥伴與腳下的浮冰
    const f = gap > .02 ? shown % 1 : 0, hop = Math.sin(Math.PI * f) * H * .24, wet = now < splash;
    const sink = wet ? Math.sin((splash - now) / 700 * Math.PI) * H * .08 : 0, sway = wet ? Math.sin(now / 35) * 7 : 0;
    floe(W / 2 + sway, ground + H * .02 + sink, Math.min(W * .19, H * .42));
    const img = chibiImg(drv.char, drv.color, 'snow'), w = H * .36;
    if (img.complete) g.drawImage(img, W / 2 - w / 2 + sway, ground - w * 1.17 - hop + sink + Math.sin(now / 250) * 2, w, w * 1.25);
    if (wet) { for (let k = 0; k < 9; k++) { g.font = `${H * .08}px sans-serif`; g.textAlign = 'center'; g.fillText('💧', W / 2 + Math.cos(k * .7) * w * .8, ground - Math.abs(Math.sin(k * 1.9)) * H * .2 * ((splash - now) / 700)); } text('撲通！再想一下', W / 2, H * .48, H * .1); }
    else if (gap > .02) text(gap > 1.2 ? '大跳躍！' : '跳！', W / 2 + w, ground - hop - w * .6, H * .09, '#ffd966');
    if (r.shield) { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 8; g.beginPath(); g.arc(W / 2, ground, w * .85, Math.PI, 0); g.stroke(); text('🛖', W / 2 - w, ground - w * .3, H * .13); }
    if (r.tangled) text('❄️ 被大雪球打到，下一跳停住', W / 2, H * .24, H * .07);
    if (showIce(r)) iceCube(W / 2, ground + H * .02, w, H, r);
    } else {
      drawChoose(IceChoice, W, H, drv, now);
      if (showIce(r)) { const cw = Math.min(H * .27, W * .34); iceCube(W / 2, H * .86, cw, H, r); }
      if (r.shield) text('🛖', W * .2, H * .8, H * .1);
      if (r.tangled) text('❄️ 被大雪球打到，下一跳停住', W / 2, H * .25, H * .05);
    }
    // 上方：全部組別的進度
    const u = Math.min(H, W * .65), bx = Math.max(u * .08, W * .06), bw = W * .84 - bx, by = u * .15;
    g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(bx - 8, by - 4, bw + 16, 8);
    text('🏁', bx + bw + u * .07, by + u * .025, u * .08);
    teamList(room).forEach(([id, o]) => { const dr = driverOf(o, room), im = chibiImg(dr.char, dr.color, 'snow'), s = u * (id === me ? .12 : .09), x = bx + Math.min(1, run(o, room).pos / goal) * bw; if (im.complete) g.drawImage(im, x - s / 2, by - s * .9, s, s * 1.25); if (id === me) text('★', x, by + s * .75, u * .06, '#ffd966'); });
    // 左下、右下的字靠邊對齊，不會被切掉
    const fs = Math.max(14, u * .07), msg = left > 0 ? `還有 ${Math.ceil(left)} 塊浮冰` : '到達終點！';
    g.font = `bold ${fs}px sans-serif`;
    text(msg, 14 + g.measureText(msg).width / 2, H - 14, fs);
    if (drv.n != null) { g.font = `bold ${fs}px sans-serif`; text(`${no(drv.n)} 號`, W - 14 - g.measureText(`${no(drv.n)} 號`).width / 2, H - 14, fs); }
  }
  requestAnimationFrame(frame);
}

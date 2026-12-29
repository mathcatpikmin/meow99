// 六款遊戲的畫面。ctx: {room(), me, ask(fact), answer(ok, fact), level, busy()}
function arenaLanes(el, room, me, kind) {
  const goal = goalOf(room.meta), ids = teamList(room).map(([id]) => id).join();
  if (el.dataset.ids !== ids) {
    el.dataset.ids = ids;
    el.innerHTML = teamList(room).map(([id, t]) => `<div class="lane ${id === me ? 'me' : ''}" data-id="${id}">
      <span class="tag">${teamName(id)}${t.bot ? '（電腦）' : ''}${id === me ? ' ★' : ''} <b></b></span>
      ${kind === 'penguin' ? [1,2,3,4,5].map(i => `<span class="floe" style="left:${i * 16}%"></span>`).join('') : ''}
      <div class="runner">${kind === 'race' ? car(t.char, t.color, 46) : chibi(t.char, t.color, 46, 'happy', 'snow')}</div>
      <div class="goal"></div></div>`).join('');
  }
  teamList(room).forEach(([id, t]) => {
    const lane = $(`[data-id="${id}"]`, el); if (!lane) return;
    const r = run(t, room), p = Math.min(1, r.pos / goal);
    $('.runner', lane).style.left = `calc(${p} * (100% - 96px))`;
    $('.tag b', lane).textContent = (r.tangled ? (kind === 'penguin' ? '❄️' : '🧶') : '') + (r.shield ? (kind === 'penguin' ? '🛖' : '🐾') : '');
  });
}
// 大螢幕：每組一格，顯示該組畫面與答題情況
function teamPanels(el, room) {
  const list = teamList(room), ids = list.map(([id]) => id).join(), race = room.meta.game === 'race';
  const view = race ? cockpitView : room.meta.game === 'penguin' ? iceView : null;
  if (el.dataset.ids !== ids) {
    el.dataset.ids = ids;
    el.className = 'panels ' + (list.length <= 2 ? 'p2' : list.length <= 4 ? 'p4' : 'p6');
    el.innerHTML = list.map(([id]) => `<div class="panel" data-id="${id}"><div class="ph"></div>${view ? '<canvas></canvas>' : '<div class="pc"></div>'}<div class="pf"></div></div>`).join('');
    if (view) list.forEach(([id]) => { const c = $(`[data-id="${id}"] canvas`, el); c.room = room; view(c, () => c.room, id, true); });
  }
  const order = ranking(room).map(x => x.id);
  list.forEach(([id, t]) => {
    const p = $(`[data-id="${id}"]`, el), r = run(t, room), d = driverOf(t, room), rank = order.indexOf(id) + 1;
    if (view) $('canvas', p).room = room;
    else {
      if (p.dataset.look !== d.char + d.color + room.meta.game) { p.dataset.look = d.char + d.color + room.meta.game; $('.pc', p).innerHTML = chibi(d.char, d.color, 90, 'happy', outfitOf(room.meta.game)); }
      if (room.meta.game === 'tug') { const w = Math.round(80 * tugSize(r)), svg = $('.pc svg', p); svg.setAttribute('width', w); svg.setAttribute('height', w * 1.25); }
    }
    const head = `<b class="rk">${room.meta.game === 'boss' ? `⚔️ ${r.score}${r.streak >= 2 ? `　🔥${r.streak} 連擊${r.streak >= 10 ? ' ×' + comboMult(r.streak) : ''}` : ''}` : room.meta.game === 'cake' ? `🍰 ${r.score} 層` : room.meta.game === 'balloon' ? `🎯 ${r.score} 鏢` : `${['🥇', '🥈', '🥉'][rank - 1] || ''} 第 ${rank} 名`}</b><span>${teamName(id)}${t.bot ? '（電腦）' : d.n != null ? `　${no(d.n)} 號` : ''}</span>`;
    const foot = `<span class="pq">${esc(r.q || '準備中')}</span><span class="${r.ok === true ? 'good' : r.ok === false ? 'bad' : ''}">${race && isBroken(r) ? '🔧 拋錨' : room.meta.game === 'penguin' && isFrozen(r) ? '🧊 結冰' : room.meta.game === 'balloon' && isOuch(r) ? '🤕 好痛' : r.ok === true ? '✔ 答對' : r.ok === false ? '✘ 答錯' : ''}</span><span>答對 ${r.correct} / ${r.total}</span>`;
    if ($('.ph', p).innerHTML !== head) $('.ph', p).innerHTML = head;
    if ($('.pf', p).innerHTML !== foot) $('.pf', p).innerHTML = foot;
  });
}
// 蛋糕疊疊樂：答對一題疊一層，越多越高（只新增新的那幾層，才會有掉下來的動畫）
function cakeTowers(el, room, me) {
  const dart = room.meta.game === 'balloon', list = teamList(room), ids = room.meta.game + list.map(([id]) => id).join();
  let wrap = $('.towers', el);
  if (!wrap || wrap.dataset.ids !== ids) {
    el.innerHTML = `<div class="towers" data-ids="${ids}">${list.map(([id, t]) => `<div class="tower ${id === me ? 'me' : ''}" data-id="${id}"><div class="stack"><span class="top">${chibi(t.char, t.color, 46)}</span></div><div class="base"></div><div class="name">${teamName(id)}${t.bot ? '（電腦）' : ''}</div><div class="num"></div></div>`).join('')}</div>`;
    wrap = $('.towers', el);
  }
  if (dart) return dartPiles(wrap, room, list);
  // 層高依目前最高分調整，蛋糕塔不會超出畫面
  const step = Math.min(9, 100 / Math.max(1, ...list.map(([, t]) => run(t, room).score)));
  list.forEach(([id, t]) => {
    const col = $(`[data-id="${id}"]`, wrap), stack = $('.stack', col), n = run(t, room).score;
    let layers = $$('.layer', stack);
    while (layers.length > n) layers.pop().remove();
    while (layers.length < n) { const d = document.createElement('i'); d.className = `layer c${layers.length % 4}`; stack.appendChild(d); layers.push(d); }
    layers.forEach((d, i) => { d.style.bottom = i * step + '%'; d.style.height = step + '%'; });
    $('.top', stack).style.bottom = n * step + '%';
    $('.num', col).textContent = `🍰 ${n} 層`;
  });
}
const dartSvg = color => `<svg viewBox="0 0 40 40"><path d="M5 5l13 7-6 6z" fill="#b8c2cc" stroke="#5a3b2e" stroke-width="2" stroke-linejoin="round"/><path d="M13 13l15 15" stroke="#5a3b2e" stroke-width="7" stroke-linecap="round"/><path d="M14 14l13 13" stroke="#ffd966" stroke-width="3" stroke-linecap="round"/><path d="M26 26l12 1-4 4 1 7-8-5-1-7z" fill="${color}" stroke="#5a3b2e" stroke-width="2" stroke-linejoin="round"/></svg>`;
// 氣球獵人：射中一顆就多一支飛鏢，大小依最多的那組自動調整，全部放得下
function dartPiles(wrap, room, list) {
  const most = Math.max(1, ...list.map(([, t]) => run(t, room).score));
  list.forEach(([id, t]) => {
    const col = $(`[data-id="${id}"]`, wrap), stack = $('.stack', col), n = run(t, room).score;
    let pile = $('.pile', stack);
    if (!pile) { pile = document.createElement('div'); pile.className = 'pile'; stack.appendChild(pile); }
    while (pile.children.length > n) pile.lastChild.remove();
    while (pile.children.length < n) pile.insertAdjacentHTML('beforeend', dartSvg(t.color));
    const W = stack.clientWidth, H = stack.clientHeight;
    let s = Math.max(12, Math.floor(Math.min(58, W / 2)));
    while (s > 8 && Math.ceil(most / Math.max(1, Math.floor(W / s))) * s > H) s--;
    $$('svg', pile).forEach(d => { d.style.width = d.style.height = s + 'px'; });
    $('.num', col).textContent = `🎯 ${n} 鏢`;
  });
}
// 打魔王：每組的 combo 越高，角色光芒越強、丟出的魔法越多越大
function bossArena(el, room, me) {
  const list = teamList(room), stage = room.meta.stage || 0, S = BOSS_STAGES[stage], look = hurt => S.img ? `<img class="bob boss-king boss-img ${hurt ? 'hurt' : ''}" src="${S.img}?v=26" alt="${S.name}">` : dragon(hurt), ids = 'boss' + stage + list.map(([id]) => id).join(), max = bossMax(room), dmg = Math.min(max, bossDmg(room));
  if (el.dataset.ids !== ids) {
    el.dataset.ids = ids; el.dataset.dmg = dmg; el.className = 'arena';
    el.innerHTML = `<div class="boss stage${stage}"><div class="hp"><i></i><span></span></div><div class="combo"></div><div class="dr">${look(false)}</div><div class="heroes">${list.map(([id, t]) => `<div class="hero ${id === me ? 'me' : ''}" data-id="${id}" data-score="${run(t, room).score}" data-streak="${run(t, room).streak}"><span class="face">${chibi(t.char, t.color, 46)}</span><b></b></div>`).join('')}</div></div>`;
  }
  const boss = $('.boss', el);
  $('.hp i', el).style.width = (100 - dmg / max * 100) + '%';
  $('.hp span', el).textContent = dmg >= max ? '🎉 魔王被打敗了！' : `第 ${stage + 1} 關 ${S.name}　血量 ${max - dmg} / ${max}`;
  list.forEach(([id, t]) => {
    const hero = $(`.hero[data-id="${id}"]`, el), r = run(t, room), tier = comboTier(r.streak), mult = comboMult(r.streak);
    hero.className = `hero a${tier} ${id === me ? 'me' : ''}`;
    $('b', hero).textContent = r.streak >= 2 ? `${r.streak} 連擊${mult > 1 ? ' ×' + mult : ''}` : '';
    const gained = r.score - +hero.dataset.score;
    if (gained > 0) bossAttack(boss, hero, tier, gained);
    hero.dataset.score = r.score;
    if (id === me) {
      const big = $('.combo', el), html = r.streak >= 2 ? `<strong>${r.streak}</strong> COMBO<small>${COMBO_FX[tier][1]} ${COMBO_FX[tier][2]}${mult > 1 ? `　攻擊 ×${mult}` : ''}</small>` : '';
      if (big.dataset.html !== html) { big.dataset.html = html; big.innerHTML = html; big.className = `combo c${tier}`; void big.offsetWidth; big.classList.add('pop'); }
    }
  });
  if (dmg > +el.dataset.dmg) {
    const dr = $('.dr', el); dr.innerHTML = look(true);
    clearTimeout(dr.back); dr.back = setTimeout(() => dr.innerHTML = look(false), 350);
  }
  el.dataset.dmg = dmg;
}
function bossAttack(boss, hero, tier, power) {
  const b = boss.getBoundingClientRect(), h = hero.getBoundingClientRect(), d = $('.dr', boss).getBoundingClientRect();
  if (!b.width || !boss.animate) return;
  const icon = COMBO_FX[tier][1], from = { x: h.left - b.left + h.width / 2, y: h.top - b.top }, to = { x: d.left - b.left + d.width / 2, y: d.top - b.top + d.height / 2 };
  const fly = (dx, dy, size, delay) => {
    const z = document.createElement('span'); z.className = 'shot'; z.textContent = icon; z.style.fontSize = size + 'px'; boss.appendChild(z);
    z.animate([{ left: from.x + 'px', top: from.y + 'px', transform: 'translate(-50%,-50%) scale(.6)', opacity: 1 }, { left: to.x + dx + 'px', top: to.y + dy + 'px', transform: `translate(-50%,-50%) scale(${1.1 + tier * .12}) rotate(${tier * 60}deg)`, opacity: .9 }], { duration: 420, delay, easing: 'ease-in', fill: 'backwards' }).onfinish = () => { z.textContent = '💥'; setTimeout(() => z.remove(), 180); };
  };
  const n = [1, 2, 3, 5, 7, 9, 12][tier];
  for (let i = 0; i < n; i++) fly(i ? (Math.random() - .5) * d.width : 0, i ? (Math.random() - .5) * d.height : 0, 24 + tier * 6, i * 45);
  const num = document.createElement('span'); num.className = 'dmgnum'; num.textContent = '-' + power; num.style.left = to.x + (Math.random() - .5) * 90 + 'px'; num.style.top = to.y + 'px'; num.style.fontSize = 26 + tier * 6 + 'px';
  boss.appendChild(num); setTimeout(() => num.remove(), 900);
  if (tier >= 3) { boss.classList.remove('flash'); void boss.offsetWidth; boss.classList.add('flash'); }
}
function scoreArena(el, room, me) {
  const g = room.meta.game;
  if (g === 'race') {
    if (!me) { el.className = 'arena'; return circuitView(el, room, null); }
    el.className = 'arena cockpit';
    if (!$('canvas', el)) { el.innerHTML = '<canvas></canvas><div class="mini"></div>'; const c = $('canvas', el); c.getRoom = () => c.room; c.room = room; cockpitView(c, c.getRoom, me); }
    $('canvas', el).room = room;
    return circuitView($('.mini', el), room, me);
  }
  if (g === 'penguin') {
    if (!me) { el.className = 'arena sea'; return arenaLanes(el, room, me, g); }
    el.className = 'arena cockpit';
    if (!$('canvas', el)) { el.innerHTML = '<canvas></canvas>'; const c = $('canvas', el); c.room = room; iceView(c, () => c.room, me); }
    $('canvas', el).room = room;
    return;
  }
  if (g === 'tug') {
    const ids = teamList(room).map(([id]) => id).join();
    if (el.dataset.ids !== ids) {
      el.dataset.ids = ids;
      const side = s => teamList(room).filter(([id]) => sideOf(id) === s).map(([id, t]) => `<div style="text-align:center"><span class="puller" data-team="${id}">${chibi(t.char, t.color, 70)}</span><div style="font-size:13px">${id === me ? '★' : ''}${teamName(id)}</div></div>`).join('');
      el.innerHTML = `<div class="tscale"><div class="dots">${Array.from({ length: TUG_CELLS * 2 + 1 }, () => '<i></i>').join('')}</div><div class="need"><span class="nl"></span><span class="nr"></span></div></div><div class="tug"><div class="mid"></div><div class="rope"><span class="flag">🚩</span></div><div class="side" style="left:12%">${side('L')}</div><div class="side" style="right:12%">${side('R')}</div></div>`;
    }
    // 角色大小＝現在的力氣
    const per = Math.max(1, Math.ceil(teamList(room).length / 2)), base = Math.max(30, Math.min(70, el.clientWidth / (per * 4.6)));
    $$('.puller', el).forEach(x => {
      const t = room.teams[x.dataset.team]; if (!t) return;
      const w = Math.round(base * tugSize(run(t, room))), svg = x.firstElementChild;
      svg.setAttribute('width', w); svg.setAttribute('height', w * 1.25);
    });
    const c = tugCells(room), at = TUG_CELLS - c;   // 最左邊＝單數組勝利，最右邊＝雙數組勝利
    $$('.dots i', el).forEach((d, i) => {
      d.className = (i < TUG_CELLS ? 'l' : i > TUG_CELLS ? 'r' : 'o') + (i === 0 || i === TUG_CELLS * 2 ? ' end' : '') + ((i >= at && i < TUG_CELLS) || (i <= at && i > TUG_CELLS) ? ' on' : '') + (i === at ? ' here' : '');
    });
    $('.nl', el).innerHTML = `⬅ 單數組再 <b>${TUG_CELLS - c}</b> 格勝利`;
    $('.nr', el).innerHTML = `雙數組再 <b>${TUG_CELLS + c}</b> 格勝利 ➡`;
    const shift = c / TUG_CELLS * -el.clientWidth * .11;
    $$('.rope,.side', el).forEach(x => x.style.transform = `translateX(${shift}px)`);
    return;
  }
  if (g === 'boss') return bossArena(el, room, me);
  if (g === 'cake') { el.className = 'arena cakes'; return cakeTowers(el, room, me); }
  el.className = 'arena cakes darts'; cakeTowers(el, room, me);   // 氣球：飛鏢越積越多
}

const Play = {
  penguin(box, ctx) {   // 三塊數字浮冰，直接點浮冰跳過去
    let f;
    const next = () => {
      f = ctx.ask(newFact(ctx.cfg, f));
      box.innerHTML = `<div class="question">${f.a} × ${f.b} = ？</div>`;
      IceChoice = { vals: choicesFor(f, 3), broken: [], jump: null, pick: i => jump(i) };
    };
    const jump = (i, byBot) => {
      const c = IceChoice;
      if (!c || c.broken.includes(i) || (!byBot && ctx.locked())) return;
      const ok = c.vals[i] === f.a * f.b, t = ctx.room().teams[ctx.me], d = driverOf(t, ctx.room());
      c.jump = { i, ok, t0: performance.now(), look: { char: d.char, color: d.color } };
      if (!ok) c.broken.push(i);
      ctx.answer(ok, f, byBot);
      if (ok) ctx.after(next, 620);
      else if (ctx.frozen()) ctx.after(() => { c.broken = []; c.jump = null; }, ICE_SWIM + ICE_HOLD);   // 解凍後三塊浮冰復原，仍要自己想
      else ctx.after(() => {}, ICE_SWIM);
    };
    next();
    return { bot() { const c = IceChoice; if (!c) return; const right = c.vals.indexOf(f.a * f.b); jump(Math.random() < .8 ? right : [0, 1, 2].find(i => i !== right && !c.broken.includes(i)) ?? right, true); } };
  },
  quiz(box, ctx) {   // 賽車、拔河、企鵝、魔王：選答案
    let f;
    const next = () => {
      f = ctx.ask(newFact(ctx.cfg, f));
      const lv = LEVELS[ctx.cfg.level];
      box.innerHTML = `<div class="question">${f.a} × ${f.b} = ？</div><div class="choices">${choicesFor(f, lv.choices).map(v => `<button data-v="${v}">${v}</button>`).join('')}</div>`;
      $$('.choices button', box).forEach(btn => btn.onpointerdown = () => {
        if (ctx.locked() || btn.disabled) return;
        if (+btn.dataset.v === f.a * f.b) { btn.classList.add('on', 'pop'); ctx.answer(true, f); ctx.after(next, ctx.gapMs); }
        else {
          btn.disabled = true; btn.classList.add('shake'); ctx.answer(false, f);
          // 連錯三題車子拋錨：冷靜 3 秒後換一題
          if (ctx.broken()) { box.classList.add('broken'); ctx.after(() => { box.classList.remove('broken'); next(); }, 3000); } else ctx.lock(ctx.pause);
        }
      });
    };
    next();
    return { bot() { ctx.answer(Math.random() < .8, f, true); next(); } };
  },
  balloon(box, ctx) {
    let target, facts, left;
    const next = () => {
      target = newTarget(ctx.cfg);
      facts = [];
      for (let a = 2; a <= 9; a++) if (target % a === 0 && target / a >= 2 && target / a <= 9 && (ctx.cfg.tables.includes(a) || ctx.cfg.tables.includes(target / a))) facts.push({ a, b: target / a });
      ctx.ask({ text: `找出等於 ${target} 的氣球` });
      facts = shuffle(facts).slice(0, 4); left = facts.length;
      const all = [...facts]; let guard = 0;
      while (all.length < 8 && guard++ < 200) { const f = newFact(ctx.cfg); if (f.a * f.b !== target && !all.some(x => guard < 100 ? x.a * x.b === f.a * f.b : x.a === f.a && x.b === f.b)) all.push(f); }
      box.innerHTML = `<h2>戳破所有等於 <span style="font-size:1.8em;color:#ff6f91">${target}</span> 的氣球（<span class="left">${left}</span> 顆）</h2><div class="balloons">${shuffle(all).map(f => `<button class="balloon" style="background:${pick(COLORS)}55" data-a="${f.a}" data-b="${f.b}">${f.a}×${f.b}</button>`).join('')}</div>`;
      $$('.balloon', box).forEach(btn => btn.onpointerdown = () => {
        if (ctx.locked()) return;
        const f = { a: +btn.dataset.a, b: +btn.dataset.b };
        if (f.a * f.b === target) { btn.classList.add('gone'); left--; $('.left', box).textContent = left; ctx.answer(true, f); if (!left) ctx.after(next, 350); }
        else {
          btn.classList.add('shake'); setTimeout(() => btn.classList.remove('shake'), 400); ctx.answer(false, f);
          if (!ctx.hurt()) return ctx.lock(1800);
          const o = document.createElement('div'); o.className = 'ouch';
          o.innerHTML = `<div class="who">${dartSvg('#ff6f91')}<span>😿</span></div><b>${pick(OUCH_LINES)}</b><i>冷靜 3 秒</i>`;
          box.appendChild(o);
          [2, 1].forEach(n => setTimeout(() => { $('i', o).textContent = `冷靜 ${n} 秒`; }, (3 - n) * 1000));
          ctx.after(() => o.remove(), OUCH_MS);
        }
      });
    };
    next();
    return { bot() { const b = $$('.balloon:not(.gone)', box).find(x => x.dataset.a * x.dataset.b === target); if (b && Math.random() < .8) { b.classList.add('gone'); left--; $('.left', box).textContent = left; ctx.answer(true, { a: +b.dataset.a, b: +b.dataset.b }, true); if (!left) next(); } else ctx.answer(false, null, true); } };
  },
  cake(box, ctx) {   // 在任何位置排出長方形；a×b、b×a 兩種方向都對
    let f, sel = new Set();   // 已放蛋糕的格子（0~80）
    const shape = () => {   // 排成實心長方形才回傳寬高
      if (!sel.size) return null;
      const rs = [...sel].map(i => i / 9 | 0), cs = [...sel].map(i => i % 9);
      const w = Math.max(...cs) - Math.min(...cs) + 1, h = Math.max(...rs) - Math.min(...rs) + 1;
      return w * h === sel.size ? { w, h } : null;
    };
    const paint = () => {
      $$('.cake b', box).forEach((c, i) => { const on = sel.has(i); c.classList.toggle('sel', on); c.textContent = on ? '🧁' : ''; });
      const s = shape();
      $('.shape', box).textContent = s ? `橫 ${s.w} 個、直 ${s.h} 個` : sel.size ? '還不是長方形喔' : '點或滑放蛋糕';
    };
    const next = () => {
      f = ctx.ask(newFact(ctx.cfg)); sel = new Set();
      box.innerHTML = `<h2>訂單：<span style="font-size:1.8em">${f.a} × ${f.b}</span></h2><div class="row"><span class="shape"></span><button class="white small clear">清空</button><button class="pink bake">出爐！</button></div><div class="cake">${'<b></b>'.repeat(81)}</div><div class="tip hint"></div>`;
      paint();
      const grid = $('.cake', box), cells = $$('b', grid);
      const cellAt = e => cells.indexOf(document.elementFromPoint(e.clientX, e.clientY));
      // 從空格開始滑＝放蛋糕，從蛋糕開始滑＝拿掉；只點一下就是增減一個
      let from = -1, base = null, add = true;
      const drag = to => {
        const r = [from / 9 | 0, to / 9 | 0].sort((x, y) => x - y), c = [from % 9, to % 9].sort((x, y) => x - y);
        sel = new Set(base);
        for (let y = r[0]; y <= r[1]; y++) for (let x = c[0]; x <= c[1]; x++) add ? sel.add(y * 9 + x) : sel.delete(y * 9 + x);
        paint();
      };
      grid.onpointerdown = e => { const i = cellAt(e); if (i < 0 || ctx.locked()) return; from = i; base = new Set(sel); add = !sel.has(i); drag(i); try { grid.releasePointerCapture(e.pointerId); } catch {} };
      grid.onpointermove = e => { const i = from >= 0 ? cellAt(e) : -1; if (i >= 0) drag(i); };
      grid.onpointerup = grid.onpointercancel = grid.onpointerleave = () => from = -1;
      $('.clear', box).onclick = () => { if (ctx.locked()) return; sel = new Set(); paint(); };
      $('.bake', box).onclick = () => {
        if (ctx.locked() || !sel.size) return;
        const s = shape();
        if (s && ((s.w === f.a && s.h === f.b) || (s.w === f.b && s.h === f.a))) { ctx.answer(true, f); grid.classList.add('pop'); ctx.after(next, 450); }
        else { ctx.answer(false, f); grid.classList.add('shake'); setTimeout(() => grid.classList.remove('shake'), 400); $('.tip', box).textContent = s ? `看看橫排和直排各有幾個，要和訂單「${f.a} × ${f.b}」的兩個數一樣喔！` : '蛋糕要排成整整齊齊的長方形喔！'; ctx.lock(1500); }
      };
    };
    next();
    return { bot() { ctx.answer(Math.random() < .8, f, true); next(); } };
  }
};
['race', 'tug', 'boss'].forEach(g => Play[g] = Play.quiz);

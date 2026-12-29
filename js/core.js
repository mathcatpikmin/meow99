const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  sget(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } },
  sset(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
let toastTimer;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.style.display = 'none', 2200); }
let actx;
function beep(type) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { ok: [660, 880], no: [220, 180], win: [523, 659, 784, 1047], tick: [440], item: [880, 1175, 880] }[type] || [440];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * .09;
      o.frequency.value = f; o.type = 'triangle'; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .15);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + .16);
    });
  } catch {}
}
const GAMES = {
  race:    { name: '九九大賽車', icon: '🏎️', desc: '每人限時駕駛，跑越遠越好！' },
  tug:     { name: '動物拔河',   icon: '🪢', desc: '單數組 對抗 雙數組' },
  penguin: { name: '動物跳浮冰', icon: '🐧', desc: '跳對浮冰，游向魚魚島' },
  balloon: { name: '氣球獵人',   icon: '🎈', desc: '找出答案相同的氣球' },
  cake:    { name: '蛋糕排排站', icon: '🍰', desc: '照訂單框出長方形蛋糕' },
  boss:    { name: '合力打魔王', icon: '🐲', desc: '連續答對，combo 越高攻擊越強！' }
};
// 賽車一圈 40 格（答對與道具在地圖上的距離是原本的一半）
const SHORT_URL = 'is.gd/meow99';   // 轉到遊戲首頁，掃不到 QR code 時用打的
const GOAL = { race: 40, penguin: 18 }, TUG_CELLS = 10;
const BOSS_SEC = { 2: '簡單（血量較少）', 1: '正常', 0.5: '困難（要靠連擊才打得倒）' };
// 魔王血量＝遊戲秒數 × 組數 × 係數
const BOSS_HP = { 2: .25, 1: .4, 0.5: .65 };
// 連擊倍率：0–9 連擊 1 倍、10–19 兩倍、20–29 三倍……
const BOSS_STAGES = [{ name: '數學魔王' }, { name: '火焰乘法龍王', img: 'img/boss2.webp' }, { name: '星際機甲魔王', img: 'img/boss3.webp' }];
const comboMult = streak => Math.floor(streak / 10) + 1;
const COMBO_FX = [[0, '⭐', '星星彈'], [3, '🔥', '火焰球'], [5, '⚡', '閃電魔法'], [10, '⚔️', '雙倍聖劍'], [20, '🌈', '三倍彩虹光炮'], [30, '☄️', '四倍流星雨'], [40, '🌟', '傳說大絕招']];
const comboTier = streak => COMBO_FX.reduce((n, x, i) => streak >= x[0] ? i : n, 0);
const LEVELS = {
  easy:   { name: '簡單', choices: 3, botMs: 6000, acc: .7 },
  normal: { name: '普通', choices: 4, botMs: 4500, acc: .8 },
  hard:   { name: '厲害', choices: 4, botMs: 3000, acc: .9 }
};
const DEFAULT_CFG = { name: '二年甲班', groups: [[1,2,3,4,5],[6,7,8,9,10],[11,12,13,14,15],[16,17,18,19,20]], tables: [2,3,4,5,6,7,8,9], level: 'normal', bossSec: 1, botTeams: 0, items: true, perSec: 20 };
const no = n => String(n).padStart(2, '0');   // 座號一律兩位數：01、02…
// 老師登入時自動準備好的班級（只放座號）。stamp 相同就不再覆蓋，老師之後自己改的設定會保留
const PRESET_CLASS = { stamp: '20261229', name: '二年13班', groups: [[7,9,14],[21,6,5,19],[20,11,3,18],[16,2,12,23],[10,1,8,17],[22,13,4,15]] };
const sizeOf = cfg => Math.max(1, ...cfg.groups.map(g => g.length));
// 全部遊戲都以時間為主：每人一棒（10／20／30 秒），全班同步換人
const perOf = cfg => (cfg.perSec || 20) * 1000;
const durOf = m => perOf(m.cfg) * sizeOf(m.cfg);
// 浮冰總數隨遊戲時間增加，時間到之前不會太早跳完
const goalOf = m => m.game === 'penguin' ? Math.max(18, Math.round(durOf(m) / 3000)) : GOAL[m.game];
const turnEnd = m => m.startAt + (m.left || perOf(m.cfg));
const isRunning = m => m.state === 'play' && !m.paused && Net.now() >= m.startAt && Net.now() < turnEnd(m);
// 暫停原因：turn＝這一棒時間到；teacher＝老師按暫停
const pauseOf = m => m.paused || (m.state === 'play' && Net.now() >= turnEnd(m) ? { why: 'turn', left: 0 } : null);
function pauseGame(base, m) {
  if (m.state !== 'play' || pauseOf(m)) return;
  Net.set(`${base}/meta/paused`, { why: 'teacher', left: Math.max(1, Math.min(m.left || perOf(m.cfg), turnEnd(m) - Net.now())) });
}
// 老師按繼續：倒數 3 秒後開始
function resumeGame(base, m) {
  const p = pauseOf(m); if (!p) return;
  const next = p.why === 'turn';
  Net.update(base, { 'meta/turn': (m.turn || 0) + (next ? 1 : 0), 'meta/left': next ? perOf(m.cfg) : p.left, 'meta/startAt': Net.now() + 3000, 'meta/paused': null });
}
const ITEMS = { fish: '🐟 小魚乾加速', tiny: '🍬 小糖果', yarn: '🧶 毛線球', banana: '🍌 香蕉皮', shield: '🐾 貓掌護盾', rocket: '🚀 超級火箭', bolt: '⚡ 全場閃電', magnet: '🧲 追趕磁鐵' };
// 浮冰用的極地道具（跳浮冰一場只有 18 塊，前進格數比賽車小）
const ICE_ITEMS = { fish: '🐟 鮮魚加速', tiny: '🦐 小磷蝦', yarn: '❄️ 大雪球', banana: '🧊 滑溜冰', shield: '🛖 冰屋護盾', rocket: '🛷 雪橇衝刺', bolt: '🌨️ 暴風雪', magnet: '🐳 鯨魚噴水' };
const hasItems = game => game === 'race' || game === 'penguin';
// 落後越多道具越強；領先只拿得到小幫手
function itemTier(room, id) {
  const order = ranking(room), top = order[0] ? order[0].r.pos : 0, mine = order.find(x => x.id === id);
  if (!mine || order[0].id === id) return { every: 6, pool: ['tiny', 'shield'] };
  if (top - mine.r.pos >= (room.meta.game === 'penguin' ? 4 : 8)) return { every: 3, pool: ['rocket', 'rocket', 'bolt', 'magnet'] };
  return { every: 4, pool: ['fish', 'yarn', 'banana', 'shield'] };
}
// 依道具改變自己的車，並回傳要丟給別組的事件
function useItemOn(room, id, type, r) {
  const order = ranking(room), i = order.findIndex(x => x.id === id), ahead = order[i - 1], behind = order[i + 1];
  const ice = room.meta.game === 'penguin';
  if (type === 'fish') r.pos += ice ? 1 : 2;
  else if (type === 'tiny') r.pos += ice ? 1 : .5;
  else if (type === 'rocket') { r.pos += ice ? 4 : 8; r.tangled = false; r.miss = 0; r.shield = true; }
  else if (type === 'magnet') { r.pos = Math.max(r.pos + (ice ? 2 : 3), ahead ? (ice ? Math.floor(ahead.r.pos) - 1 : ahead.r.pos - .5) : 0); r.miss = 0; }
  else if (type === 'shield') r.shield = true;
  else if (type === 'bolt') { if (i < 1) return null; return order.slice(0, i).map(x => ({ to: x.id, type, from: id })); }
  else { const t = type === 'yarn' ? ahead : behind; return t ? [{ to: t.id, type, from: id }] : null; }
  return [];
}
// 被攻擊的效果
function hitBy(r, type, ice) {
  if (r.shield) { r.shield = false; return false; }
  if (type === 'yarn') r.tangled = true; else r.pos = Math.max(0, r.pos - (type === 'bolt' ? (ice ? 2 : 3) : 1));
  return true;
}
// 答錯也前進一點，但車速變慢；連錯越多前進越少，亂按不划算
function slowDown(r) { r.miss = (r.miss || 0) + 1; r.streak = 0; r.pos += [.3, .1][r.miss - 1] || 0; if (r.miss >= 3) { r.broken = Net.now() + 3000; r.miss = 0; } }
// 跳浮冰：連錯兩題變冰塊貓咪。落海游回來（1.4 秒）後結冰 1 秒，解凍才能繼續
const ICE_SWIM = 1400, ICE_HOLD = 1000;
function iceMiss(r) { r.streak = 0; r.miss = (r.miss || 0) + 1; if (r.miss >= 2) { r.frozen = Net.now() + ICE_SWIM + ICE_HOLD; r.miss = 0; } }
const isFrozen = r => (r.frozen || 0) > Net.now();
const showIce = r => isFrozen(r) && r.frozen - Net.now() <= ICE_HOLD;
// 氣球獵人：連錯兩題＝飛鏢射到自己，冷卻 3 秒
const OUCH_MS = 3000, OUCH_LINES = ['哎呀！射到自己了，好痛…', '喵嗚～飛鏢怎麼飛回來了！', '噢！我的屁股不是氣球啦！', '好痛痛～先呼呼一下再射！'];
function dartMiss(r) { r.streak = 0; r.miss = (r.miss || 0) + 1; if (r.miss >= 2) { r.ouch = Net.now() + OUCH_MS; r.miss = 0; } }
const isOuch = r => (r.ouch || 0) > Net.now();
// 拔河的力氣：連續答對變壯（拉得更多），連續答錯變小（會被拉回去）
function tugAnswer(r, ok) {
  if (ok) { r.miss = 0; r.streak = (r.streak || 0) + 1; r.score += r.streak >= 5 ? 2 : r.streak >= 3 ? 1.5 : 1; }
  else { r.streak = 0; r.miss = (r.miss || 0) + 1; if (r.miss >= 2) r.score = Math.max(0, r.score - .5); }
}
const tugSize = r => r.miss ? 1 - Math.min(3, r.miss) * .15 : 1 + Math.min(5, r.streak || 0) * .14;
const isBroken = r => (r.broken || 0) > Net.now();
const teamIds = cfg => cfg.groups.map((_, i) => 't' + (i + 1));
const LOOK_KINDS = ['orange', 'shiba', 'rabbit', 'panda', 'penguin', 'hamster'];
// 車道左右位置：-1（最左）到 1（最右）
const laneX = (id, n) => n > 1 ? -1 + 2 * (+id.slice(1) - 1) / (n - 1) : 0;
// 出題：不重複（整副題目出完才重來），優先出「很多種組合」的數
const combos = p => { let n = 0; for (let a = 2; a <= 9; a++) if (p % a === 0 && p / a >= 2 && p / a <= 9) n++; return n; };
const byCombos = list => list.map(x => ({ x, k: combos(x.a * x.b) + Math.random() * 2.5 })).sort((m, n) => n.k - m.k).map(o => o.x);
const decks = {};
function draw(key, make, same) {
  let d = decks[key];
  if (!d || !d.list.length) d = decks[key] = { list: byCombos(make()), last: d && d.last };
  const i = Math.max(0, d.list.findIndex(x => !d.last || !same(x, d.last)));
  return d.last = d.list.splice(i, 1)[0];
}
function newFact(cfg) {
  const make = () => cfg.tables.flatMap(a => [2,3,4,5,6,7,8,9].map(b => ({ a: +a, b })));
  return { ...draw('q' + cfg.tables.join(''), make, (x, y) => x.a * x.b === y.a * y.b) };
}
// 氣球的目標數：至少有兩種算式的數
function newTarget(cfg) {
  const make = () => {
    const all = cfg.tables.flatMap(a => [2,3,4,5,6,7,8,9].map(b => ({ a: +a, b })));
    const uniq = [...new Map(all.map(f => [f.a * f.b, f])).values()], rich = uniq.filter(f => combos(f.a * f.b) > 1);
    return rich.length ? rich : uniq;
  };
  const f = draw('t' + cfg.tables.join(''), make, (x, y) => x.a * x.b === y.a * y.b);
  return f.a * f.b;
}
function choicesFor({ a, b }, n) {
  const ans = a * b, set = new Set([ans]);
  const near = shuffle([a*(b+1), a*(b-1), (a+1)*b, (a-1)*b, ans+1, ans-1, ans+10, ans-10, a+b]).filter(v => v > 0);
  for (const v of near) if (set.size < n) set.add(v);
  while (set.size < n) set.add(1 + rnd(81));
  return shuffle([...set]);
}
function teamList(room) { return Object.entries(room.teams || {}).filter(([, t]) => t && (t.ready || t.bot)).sort(([x], [y]) => x.localeCompare(y)); }
function run(t, room) { return t.run && t.run.round === room.meta.round ? t.run : { pos: 0, score: 0, streak: 0, correct: 0, total: 0 }; }
const teamName = id => `第 ${id.slice(1)} 組`;
const sideOf = id => (+id.slice(1)) % 2 ? 'L' : 'R';
function tugDiff(room) {
  const avg = s => { const a = teamList(room).filter(([id]) => sideOf(id) === s); return a.length ? a.reduce((n, [, t]) => n + run(t, room).score, 0) / a.length : 0; };
  return avg('L') - avg('R');
}
// 拔河：繩子兩邊各 10 格，拉滿 10 格立刻獲勝；遊戲越長，每格需要的力氣越多
const tugGoal = m => Math.max(8, Math.round(durOf(m) / 1000 * .15));
// 旗子目前在第幾格（正數＝往單數組），只要有領先至少顯示 1 格
function tugCells(room) {
  const d = tugDiff(room); if (!d) return 0;
  return Math.sign(d) * Math.min(TUG_CELLS, Math.max(1, Math.floor(Math.abs(d) / (tugGoal(room.meta) / TUG_CELLS) + 1e-9)));
}
const bossMax = room => Math.max(10, Math.round(durOf(room.meta) / 1000 * Math.max(1, teamList(room).length) * (BOSS_HP[room.meta.cfg.bossSec] || .4)));
const bossDmg = room => teamList(room).reduce((n, [, t]) => n + run(t, room).score, 0);
function ranking(room) {
  const g = room.meta.game;
  return teamList(room).map(([id, t]) => ({ id, t, r: run(t, room) }))
    .sort((x, y) => (g === 'race' || g === 'penguin') ? (y.r.pos - x.r.pos) || (y.r.correct - x.r.correct) : y.r.score - x.r.score);
}
// 目前名次（同分同名次），平板顯示 1st～6th
function placeOf(room, id) {
  const g = room.meta.game, list = ranking(room), me = list.find(x => x.id === id);
  if (!me) return 0;
  const key = r => g === 'race' || g === 'penguin' ? r.pos * 1000 + r.correct : g === 'tug' ? r.correct : r.score;
  return 1 + list.filter(x => key(x.r) > key(me.r)).length;
}
const APP_VER = 'v37';
const credit = () => `<div class="credit">${APP_VER}　©️貓咪老師 製作</div>`;
const BOT_LOOK = { char: 'tabby', color: '#b28dff' };
const ordinal = n => n + (['st', 'nd', 'rd'][n - 1] || 'th');
function wrongFacts(room) {
  const map = {};
  Object.entries(room.teams || {}).forEach(([id, t]) => Object.values(t.wrong || {}).forEach(w => {
    const k = `${w.a}x${w.b}`; const e = map[k] = map[k] || { a: w.a, b: w.b, n: 0, who: {} };
    e.n++; const who = w.s ? `${teamName(id)}${no(w.s)}號` : null; if (who) e.who[who] = (e.who[who] || 0) + 1; e.who[id] = e.who[id] || 0;
  }));
  return Object.values(map).sort((x, y) => y.n - x.n);
}
// 遊戲中不讓平板、電腦自動休眠
function keepAwake() {
  const req = () => { try { if (navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').catch(() => {}); } catch {} };
  req(); document.addEventListener('visibilitychange', req);
}

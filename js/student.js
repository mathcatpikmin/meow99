const Student = {
  join(code = '', pass = '') {
    const app = $('#app');
    app.classList.remove('fit'); app.innerHTML = `<h1>🐾 乘法遊樂園</h1><div class="card col">
      <div class="row">${['orange', 'calico', 'shiba', 'rabbit', 'panda', 'penguin'].map((k, i) => `<span class="bob" style="animation-delay:${i * .15}s">${chibi(k, COLORS[i], 70)}</span>`).join('')}</div>
      <h2>小朋友進入遊戲室</h2>
      <button class="pink" id="scan">📷 掃描進入遊戲</button>
      <div class="hint">或輸入房間號碼和密碼</div>
      <label>房間號碼 <input id="code" inputmode="numeric" maxlength="4" size="6" value="${esc(code)}"></label>
      <label>房間密碼 <input id="pw" inputmode="numeric" maxlength="4" size="6" value="${esc(pass)}"></label>
      <button class="mint" id="go">進入遊戲室</button>
      <div class="row"><button class="white small" id="demo">單機試玩（電腦陪玩）</button><button class="white small" id="teach">老師登入</button></div>
      ${Net.live ? '' : '<div class="warn">目前是單機測試模式：只有同一台電腦的分頁能互相連線。</div>'}
    </div>`;
    $('#go').onclick = async () => {
      const c = $('#code').value.trim(), p = $('#pw').value.trim();
      if (!/^\d{4}$/.test(c) || !/^\d{4}$/.test(p)) return toast('請輸入 4 位數的房間號碼和密碼');
      try {
        await Net.anon();
        const rk = `${c}-${p}`;
        if (!await Net.get(`rooms/${rk}/meta`)) return toast('找不到房間，請檢查號碼和密碼');
        Student.enter(rk);
      } catch (e) { toast('連線失敗，請再按一次'); console.error(e); }
    };
    $('#scan').onclick = () => Scanner.open((r, p) => Student.join(r, p));
    $('#teach').onclick = () => { Scanner.close(); Teacher.login(); };
    $('#demo').onclick = () => Student.demo();
    if (code && pass) $('#go').click();
  },

  async demo() {
    Net.demo();
    const rk = 'demo';
    Net.set(`rooms/${rk}`, { meta: { cfg: { ...DEFAULT_CFG, botTeams: 2 }, state: 'lobby', round: 0 } });
    Engine.host(rk, () => {});
    Student.enter(rk, true);
  },

  enter(rk, demo) {
    const app = $('#app'), base = `rooms/${rk}`, key = `mp-team-${rk}`;
    let room, team = demo ? null : store.sget(key), view = '', game = null, ctl = null, timers = [], turnTimers = [], lockUntil = 0, seatIdx = 0, inv = {}, look = { char: 'orange', color: COLORS[0] };
    const defaultLook = id => { const i = +id.slice(1) - 1; return { char: LOOK_KINDS[i], color: COLORS[i] }; };
    const handled = new Set(), looks = {};
    // 每台平板自己的代號：組別被這台選走後，別台搶不走，只有老師能調整
    let dev = store.get('mp-dev'); if (!dev) { dev = Math.random().toString(36).slice(2, 10); store.set('mp-dev', dev); }
    let who = null, demoItems = true;
    const autoLook = i => ({ char: Object.keys(CHARS)[(i + +team.slice(1) * 2) % 10], color: COLORS[(i + +team.slice(1) - 1) % 6] });
    // 人數不足由電腦 00 號陪玩，造型和同學同一套
    const botLook = () => (me().looks || {}).s0 || autoLook(seats().filter(s => !s.bot).length);
    const lookOf = s => s.bot ? botLook() : ((me().looks || {})['s' + s.n] || { char: me().char, color: me().color });
    const me = () => room.teams[team];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const stop = () => { [...timers, ...turnTimers].forEach(clearTimeout); timers = []; turnTimers = []; ctl = null; game = null; Keypad.hide(); };
    if (team) Net.presence(`${base}/teams/${team}/online`);
    keepAwake();

    const secButtons = () => [10, 20, 30].map(n => `<button class="white small ${(room.meta.cfg.perSec || 20) === n ? 'on' : ''}" data-sec="${n}">${n} 秒</button>`).join('');
    const setSec = n => { room.meta.cfg.perSec = n; Net.set(`${base}/meta/cfg/perSec`, n); };

    const seats = () => {
      const g = room.meta.cfg.groups, mine = (g[+team.slice(1) - 1] || []).map(n => ({ n }));
      const size = Math.max(...g.map(x => x.length), mine.length, 1);
      while (mine.length < size) mine.push({ bot: true, n: 0 });
      return mine;
    };

    function chooseGroup() {
      app.classList.remove('fit'); app.innerHTML = `<h1>你們是第幾組？</h1><div class="card groups">${teamIds(room.meta.cfg).map((id, i) => {
        const t = (room.teams || {})[id], taken = t && !t.bot && t.char && t.dev && t.dev !== dev;
        return `<button class="white ${taken ? 'taken' : ''}" data-id="${id}">${chibi(LOOK_KINDS[i], COLORS[i], 90)}${teamName(id)}<div class="hint">${taken ? (t.report ? '📣 已回報老師' : '🔒 已選走・點此回報老師') : '座號 ' + (room.meta.cfg.groups[i] || []).map(no).join('、')}</div></button>`;
      }).join('')}</div>`;
      $$('[data-id]').forEach(b => b.onclick = () => {
        const t = (room.teams || {})[b.dataset.id];
        if (t && !t.bot && t.char && t.dev && t.dev !== dev) {   // 已被選走：不能搶，只能回報
          if (confirm('這一組已經被選走了。\n要回報老師「組別選錯了」嗎？')) { Net.set(`${base}/teams/${b.dataset.id}/report`, true); toast('已回報老師，請稍等'); }
          return;
        }
        team = b.dataset.id; store.sset(key, team); look = t && t.char && !t.bot ? { char: t.char, color: t.color } : defaultLook(team);
        Net.update(`${base}/teams/${team}`, { dev, bot: false, ready: !!(t && !t.bot && !t.dev && t.ready), report: null,   // 老師代選過的組別直接就緒
           char: look.char, color: look.color });
        Net.presence(`${base}/teams/${team}/online`); view = ''; render();
      });
    }
    function setup() {
      const list = seats(), nums = list.filter(s => !s.bot), bots = list.length - nums.length, t = me();
      // 每位同學各自的角色與顏色
      nums.forEach((s, i) => { if (!looks['s' + s.n]) looks['s' + s.n] = (t.looks || {})['s' + s.n] || { char: Object.keys(CHARS)[(i + +team.slice(1) * 2) % 10], color: COLORS[(i + +team.slice(1) - 1) % 6], auto: true }; });
      if (!nums.some(s => s.n === who)) who = nums[0] && nums[0].n;
      const mine = looks['s' + who] || defaultLook(team), left = nums.filter(s => looks['s' + s.n].auto).length;
      app.classList.remove('fit'); app.innerHTML = `<h2>${teamName(team)}：每個人選自己的夥伴</h2><div class="card col">
        <div class="row">${nums.map(s => { const l = looks['s' + s.n]; return `<button class="pick ${s.n === who ? 'on' : ''}" data-s="${s.n}">${chibi(l.char, l.color, 52)}<div style="font-size:16px">${no(s.n)} 號${l.auto ? '' : ' ✅'}</div></button>`; }).join('')}</div>
        <h2>👉 ${no(who)} 號同學請選擇喜歡的角色與顏色</h2>
        <div class="row">${Object.entries(CHARS).map(([k, c]) => `<button class="pick ${k === mine.char ? 'on' : ''}" data-c="${k}">${chibi(k, mine.color, 44)}<div style="font-size:13px">${c.name}</div></button>`).join('')}</div>
        <div class="row">${COLORS.map(c => `<button class="swatch ${c === mine.color ? 'on' : ''}" style="background:${c}" data-col="${c}" aria-label="顏色"></button>`).join('')}<button class="mint" id="next">我選好了</button></div>
        <div>本組座號：${nums.map(s => no(s.n) + ' 號').join('、') || '（沒有）'}${bots ? `　＋ 00 號（電腦陪玩）${bots > 1 ? ` ${bots} 位` : ''}` : ''}</div>
        ${t && t.wrongSeat ? '<div class="warn">已通知老師修改座號，請稍等。</div>' : ''}
        ${demo ? `<div class="row">道具：<button class="white small ${demoItems ? 'on' : ''}" id="it">${demoItems ? '開啟' : '關閉'}</button></div><div class="row">每人時間：${secButtons()}</div>` : ''}
        <div class="row"><button class="pink" id="ok">座號正確，全組準備好了！</button><button class="white small" id="bad">座號不對，請老師修改</button></div></div>`;
      $$('[data-s]').forEach(b => b.onclick = () => { who = +b.dataset.s; setup(); });
      $$('[data-c]').forEach(b => b.onclick = () => { looks['s' + who] = { char: b.dataset.c, color: mine.color }; setup(); });
      $$('[data-col]').forEach(b => b.onclick = () => { looks['s' + who] = { char: mine.char, color: b.dataset.col }; setup(); });
      $('#next').onclick = () => {
        looks['s' + who] = { char: mine.char, color: mine.color };
        const todo = nums.find(s => looks['s' + s.n].auto); if (todo) who = todo.n; else toast('全組都選好了！');
        setup();
      };
      $$('[data-sec]').forEach(b => b.onclick = () => { setSec(+b.dataset.sec); setup(); });
      if (demo) $('#it').onclick = () => { demoItems = !demoItems; setup(); };
      $('#ok').onclick = () => {
        if (left && !demo && !confirm(`還有 ${left} 位沒選角色，要用現在的樣子嗎？`)) return;
        const all = {}; nums.forEach(s => { const l = looks['s' + s.n]; all['s' + s.n] = { char: l.char, color: l.color }; });
        if (bots) all.s0 = autoLook(nums.length);
        const first = all['s' + nums[0].n];
        Net.update(`${base}/teams/${team}`, { char: first.char, color: first.color, looks: all, bot: false, ready: true, wrongSeat: false });
        if (demo) Engine.start(rk, { ...room, teams: { ...room.teams, [team]: { ready: true } } }, 'race', demoItems ? 'item' : 'normal');
      };
      $('#bad').onclick = () => { Net.update(`${base}/teams/${team}`, { wrongSeat: true, ready: false }); toast('已通知老師'); };
    }
    function waiting() {
      const t = me(), crew = seats(); Object.keys(looks).forEach(k => delete looks[k]);   // 之後重選時以雲端為準
      
      app.classList.remove('fit'); app.innerHTML = `<h1>準備好了！</h1><div class="card col"><div class="row">${crew.map(s => `<div class="bob">${chibi(lookOf(s).char, lookOf(s).color, 90)}<div style="text-align:center">${no(s.n)} 號</div></div>`).join('')}</div>
        <h2>看大螢幕，等老師開始遊戲</h2><button class="white small" id="change">重新選角色</button></div>`;
      $('#change').onclick = () => Net.update(`${base}/teams/${team}`, { ready: false });
    }

    function startGame() {
      stop(); const m = room.meta; game = `${m.round}`; lockUntil = 0;
      // 全班同一棒次（老師按繼續才換下一棒），平板重新整理也接得上
      const racing = m.game === 'race', total = sizeOf(m.cfg);
      let botTimer;
      seatIdx = m.turn || 0;
      const meta = () => room.meta;
      app.classList.toggle('fit', true); app.classList.toggle('ice', m.game === 'penguin'); IceChoice = null;
      app.innerHTML = `<div class="hud"><div class="timer">60</div><div style="font-size:20px">${GAMES[m.game].icon} ${GAMES[m.game].name}</div><div class="place"></div><div class="turn"></div></div>
        <div class="relay" id="relay"></div><div class="arena" id="arena"></div><div class="row" id="items"></div><div class="card" id="box"></div><div class="over" id="count"></div>`;
      const list = seats();
      const myRun = () => ({ ...run(me(), room), round: m.round });
      const save = r => { me().run = r; Net.set(`${base}/teams/${team}/run`, r); };
      inv = {};
      const botLater = () => {
        clearTimeout(botTimer);
        if (!list[seatIdx % list.length].bot) return;
        botTimer = setTimeout(() => {
          if (!ctl || !list[seatIdx % list.length].bot) return;
          if (!isRunning(meta())) return botLater();
          ctl.bot();
        }, racing ? LEVELS[m.cfg.level].botMs * .4 : Math.min(LEVELS[m.cfg.level].botMs, 2200));
        turnTimers.push(botTimer);
      };
      const showTurn = () => {
        const s = list[seatIdx % list.length];
        const l = lookOf(s), el = $('.turn'), label = `${no(s.n)} 號`;
        el.innerHTML = `${chibi(l.char, l.color, 40, 'happy', outfitOf(m.game))}<div>${teamName(team)}<br>${label}</div>`;
        save({ ...myRun(), driver: { ...l, n: s.n || 0 } });
        el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
        botLater();
      };
      const ctx = {
        cfg: m.cfg, room: () => room, me: team,
        ask: f => { save({ ...myRun(), q: f.text || `${f.a} × ${f.b}` }); return f; },
        pause: racing ? 1500 : 2000, gapMs: racing ? 200 : 450,
        broken: () => isBroken(run(me(), room)),
        frozen: () => isFrozen(run(me(), room)),
        hurt: () => isOuch(run(me(), room)),
        locked: () => isBroken(run(me(), room)) || isFrozen(run(me(), room)) || isOuch(run(me(), room)) || Net.now() < lockUntil || !isRunning(meta()) || !!list[seatIdx % list.length].bot,
        lock: ms => lockUntil = Net.now() + ms,
        after: (fn, ms) => { lockUntil = Net.now() + ms; turnTimers.push(setTimeout(fn, ms)); },
        answer(ok, f, byBot) {
          if (!isRunning(meta())) return;
          const r = myRun(), s = list[seatIdx % list.length];
          r.total++; r.ok = ok;
          if (ok) {
            r.correct++; beep('ok'); r.miss = 0;
            if (m.game === 'tug') { tugAnswer(r, true); if (r.streak === 3) toast('💪 變壯了！'); }
            else {
              r.streak++; r.best = Math.max(r.best || 0, r.streak);
              r.score += m.game === 'boss' ? comboMult(r.streak) : 1;
              if (m.game === 'boss' && comboTier(r.streak) > comboTier(r.streak - 1)) { const fx = COMBO_FX[comboTier(r.streak)]; toast(`${fx[1]} 升級！${fx[2]}`); beep('item'); }
            }
            if (r.tangled) { r.tangled = false; toast('毛線纏住了，這次車子沒動'); }
            else { r.pos += 1; if (r.streak % 3 === 0) { r.pos += 1; if (m.game === 'race' || m.game === 'penguin') toast('連對 3 題，加速衝刺！'); } }
            if (hasItems(m.game) && m.mode === 'item' && !inv.item) { const tier = itemTier(room, team); if (r.streak % tier.every === 0) giveItem(tier); }
          } else {
            if (racing) slowDown(r); else if (m.game === 'tug') tugAnswer(r, false); else if (m.game === 'penguin') iceMiss(r); else if (m.game === 'balloon') dartMiss(r); else { if (m.game === 'boss' && r.streak >= 3 && !byBot) toast('💨 combo 中斷了，看清楚再按！'); r.streak = 0; }
            if (!byBot) beep(racing && isBroken(r) ? 'tick' : 'no');
          }
          save(r);
          if (!ok && !byBot && f) Net.push(`${base}/teams/${team}/wrong`, { a: f.a, b: f.b, s: s.n });
          if (byBot) botLater();
        }
      };
      function giveItem(tier) { inv.item = pick(tier.pool); beep('item'); drawItem(); }
      function drawItem() {
        $('#items').innerHTML = inv.item ? `<button class="mint pop">使用 ${(m.game === 'penguin' ? ICE_ITEMS : ITEMS)[inv.item]}</button>` : (m.mode === 'item' && hasItems(m.game) ? '<span class="hint">連續答對可以抽道具，落後的組抽到的更厲害！</span>' : '');
        const b = $('#items button'); if (!b) return;
        b.onclick = () => {
          if (!isRunning(meta())) return;
          const r = myRun(), out = useItemOn(room, team, inv.item, r);
          if (!out) return toast('現在沒有目標，先留著');
          out.forEach(e => Net.push(`${base}/events`, e));
          inv.item = null; beep('item'); save(r); drawItem();
        };
      }
      drawItem();
      ctl = (Play[m.game])($('#box'), ctx);
      scoreArena($('#arena'), room, team);
      let began = false, shownOver = '';
      const whoAt = i => { const s = list[i % list.length]; return `${no(s.n)} 號`; };
      // 倒數、暫停、時間到的畫面都放大顯示：第幾組、幾號在玩
      const whoCard = (i, title) => { const s = list[i % list.length], l = lookOf(s); return `<div class="whoNow">${chibi(l.char, l.color, 110, 'happy', outfitOf(m.game))}<div><div>${title}</div><div>${teamName(team)}</div><b>${no(s.n)} 號</b>${pauseOf(meta()) && pauseOf(meta()).why === 'ready' ? '' : `<div>目前 ${ordinal(placeOf(room, team))}</div>`}</div></div>`; };
      const over = html => { const c = $('#count'); c.style.display = html ? 'flex' : 'none'; if (html !== shownOver) { shownOver = html; c.innerHTML = html; const b = $('#resume', c); if (b) b.onclick = () => resumeGame(base, meta()); } };
      const tick = () => {
        if (game === null || !$('#count') || !room || !room.meta) return;
        const r = meta(), now = Net.now(), turn = r.turn || 0, p = pauseOf(r);
        if (turn !== seatIdx) {   // 換下一位：清掉上一位的題目與狀態
          turnTimers.forEach(clearTimeout); turnTimers = []; seatIdx = turn; lockUntil = 0; began = false;
          me().run = { ...myRun(), miss: 0, broken: 0, frozen: 0, ouch: 0, streak: m.game === 'boss' ? myRun().streak : 0 }; $('#box').classList.remove('broken'); $$('#box .ouch').forEach(x => x.remove());
          ctl = Play[m.game]($('#box'), ctx); showTurn();
        }
        if (p) {
          began = false;
          over(p.why === 'ready'
            ? `<h1>${GAMES[m.game].icon} ${GAMES[m.game].name}</h1>${whoCard(turn, '請拿好平板')}<h2>👀 看老師，等老師按「正式開始」</h2>`
            : p.why === 'turn'
            ? `<h1>⏰ 時間到！</h1>${turn + 1 < total ? whoCard(turn + 1, '下一位') : whoCard(turn, '最後一位完成')}${demo ? '<button class="pink" id="resume">繼續</button>' : '<h2>👀 看老師，等老師按「繼續」</h2>'}`
            : `<h1>⏸ 遊戲暫停</h1>${whoCard(turn, '現在遊玩')}<h2>👀 手放下，看老師</h2>${demo ? '<button class="pink" id="resume">繼續</button>' : ''}`);
        } else if (now < r.startAt) {
          over(`<h1>${GAMES[m.game].icon} ${GAMES[m.game].name}</h1><h2>${GAMES[m.game].desc}</h2><div class="count">${Math.ceil((r.startAt - now) / 1000)}</div>${whoCard(turn, '準備上場')}`);
        } else {
          over('');
          if (!began) { began = true; showTurn(); beep('win'); }
        }
        const left = p ? Math.ceil(p.left / 1000) : Math.ceil(Math.max(0, Math.min(r.left || perOf(m.cfg), turnEnd(r) - now)) / 1000);
        $('.timer').textContent = left;
        const rank = placeOf(room, team), pl = $('.hud .place'); if (rank && pl.textContent !== ordinal(rank)) { pl.textContent = ordinal(rank); pl.dataset.n = rank; }
        $('#relay').textContent = !p && now >= r.startAt && left <= 3 && left > 0 ? (turn + 1 < total ? `再 ${left} 秒換 ${whoAt(turn + 1)}！` : `最後 ${left} 秒！`) : '';
        later(tick, 150);
      };
      tick();
    }
    // 老師抽籤：被抽到的同學快問快答
    function lotQuiz() {
      const q = room.meta.quiz, seat = q.picks[team], t = me();
      app.classList.remove('fit');
      if (!seat) { app.innerHTML = '<h1>看大螢幕，幫同學加油！</h1>'; return; }
      const l = (t.looks || {})['s' + seat] || { char: t.char, color: t.color };
      const report = p => Net.set(`${base}/teams/${team}/quiz`, { id: q.id, ...p });
      // 先調整好鍵盤、可以試按，按「開始挑戰」才開始計時
      const pref = { mode: 'tiles', size: 1, ...store.get('mp-keys', {}) };
      app.innerHTML = `<h1>🎲 ${teamName(team)} ${no(seat)} 號</h1>
        <div id="prep" class="col"><div class="row">${chibi(l.char, l.color, 56)}<b>抽中了！先調好鍵盤再開始</b></div>
          <div class="row"><button class="white small" data-mode="tiles">🔢 內建數字方塊</button><button class="white small" data-mode="pad">⌨ 浮動鍵盤</button></div>
          <div class="row" id="sizer"><button class="white small" data-size="-">－ 小一點</button><button class="white small" data-size="+">＋ 大一點</button></div>
          <div class="hint" id="padHint">拖黃色標題列可移動，－＋或右下角可縮放</div>
          <button class="pink" id="begin">調好了，開始挑戰！</button></div>
        <div id="lotbox"><div class="card col"><div class="row"><span id="prog">試按看看</span></div><div class="question drill">？ × ？ = <span id="ans">？</span></div>
          <div class="row tiles" style="max-width:640px">${[1,2,3,4,5,6,7,8,9,0].map(n => `<button class="white" data-k="${n}">${n}</button>`).join('')}<button class="white" data-k="x">清除</button></div></div></div>`;
      const box = $('#lotbox');
      let typed = '', docked = false;
      const trial = k => { typed = k === 'x' ? '' : k === 'back' ? typed.slice(0, -1) : (typed.length > 1 ? '' : typed) + k; const a = $('#ans', box); if (a) a.textContent = typed || '？'; };
      const apply = () => {
        const pad = pref.mode === 'pad';
        store.set('mp-keys', pref);
        box.classList.toggle('nopad', pad); box.style.setProperty('--k', pref.size);
        $$('[data-mode]').forEach(x => x.classList.toggle('on', x.dataset.mode === pref.mode));
        $('#sizer').hidden = pad; $('#padHint').hidden = !pad;
        if (!pad) return Keypad.hide();
        Keypad.show(trial, false);
        if (!docked) { docked = true; Keypad.dock($('.question', box).getBoundingClientRect().bottom + 8); }
      };
      $$('[data-mode]').forEach(x => x.onclick = () => { pref.mode = x.dataset.mode; apply(); });
      $$('[data-size]').forEach(x => x.onclick = () => { pref.size = Math.max(.7, Math.min(1.6, +(pref.size + (x.dataset.size === '+' ? .15 : -.15)).toFixed(2))); apply(); });
      $$('[data-k]', box).forEach(x => x.onclick = () => trial(x.dataset.k));
      $('#begin').onclick = () => {
        const sig = view;
        $('#prep').remove();
        app.querySelector('h1').textContent = `⚡ ${teamName(team)} ${no(seat)} 號`;
        const key = Drill.run(box, shuffle([...q.facts]), { alive: () => view === sig, progress: (done, total) => report({ done, total }), end: (sec, first) => { Keypad.hide(); report({ done: q.facts.length, total: q.facts.length, sec, first }); } });
        if (pref.mode === 'pad') Keypad.show(key, false);
      };
      apply();
    }
    function onEvents() {
      Object.entries(room.events || {}).forEach(([k, e]) => {
        if (e.to !== team || handled.has(k)) return;
        handled.add(k);
        delete room.events[k]; Net.set(`${base}/events/${k}`, null);
        const r = { ...run(me(), room), round: room.meta.round };
        if (!hitBy(r, e.type, room.meta.game === 'penguin')) toast(room.meta.game === 'penguin' ? '冰屋護盾擋住了！' : '貓掌護盾擋住了！');
        else toast(`${teamName(e.from)}的${(room.meta.game === 'penguin' ? ICE_ITEMS : ITEMS)[e.type]}！`);
        me().run = r; Net.set(`${base}/teams/${team}/run`, r);
      });
    }
    function result() {
      const t = me(), r = run(t, room), m = room.meta, boss = m.game === 'boss';
      const win = bossDmg(room) >= bossMax(room), order = ranking(room), place = order.findIndex(x => x.id === team) + 1;
      let title = boss ? (win ? '🎉 全班打敗魔王了！' : '魔王還剩一點點，再挑戰一次！') : place === 1 ? '🏆 第一名！' : `第 ${place} 名，很棒！`;
      if (m.game === 'tug') { const d = tugDiff(room); title = d === 0 ? '🤝 平手！' : (d > 0) === (sideOf(team) === 'L') ? '🏆 拔河贏了！' : '差一點，下次加油！'; }
      if (m.game === 'cake') title = '🍰 蛋糕塔完成！';
      if (m.game === 'balloon') title = '🎯 飛鏢統計';
      app.classList.remove('fit'); app.innerHTML = `<h1>${title}</h1>${m.game === 'cake' || m.game === 'balloon' ? '<div class="arena cakes big" id="cakes"></div>' : ''}<div class="card col"><div class="bob">${chibi(t.char, t.color, 150, 'happy', outfitOf(m.game))}</div><h2>本組答對 ${r.correct} 題</h2>
        ${demo ? `<div class="row">每人時間：${secButtons()}</div><h2>換一個遊戲</h2><div class="row">${Object.entries(GAMES).map(([k, g]) => `<button class="white" data-g="${k}">${g.icon} ${g.name}</button>`).join('')}<button class="mint" data-item>道具：${demoItems ? '開啟' : '關閉'}</button></div><button class="white small" onclick="location.reload()">回首頁</button>` : '<h2>看大螢幕，等下一場</h2>'}</div>`;
      if (m.game === 'cake' || m.game === 'balloon') cakeTowers($('#cakes'), room, team);
      $$('[data-sec]').forEach(b => b.onclick = () => { setSec(+b.dataset.sec); result(); });
      const again = g => Engine.start(rk, room, g, demoItems ? 'item' : 'normal');
      $$('[data-g]').forEach(b => b.onclick = () => again(b.dataset.g));
      const it = $('[data-item]'); if (it) it.onclick = () => { demoItems = !demoItems; result(); };
      beep('win');
    }

    function render() {
      if (!room || !room.meta) { app.classList.remove('fit'), app.innerHTML = '<h1>房間已關閉</h1><div class="card col"><button onclick="location.href=location.pathname">回首頁</button></div>'; return; }
      room.teams = room.teams || {};
      const m = room.meta;
      if (!team) { if (demo) { team = 't1'; look = defaultLook(team); room.teams.t1 = { dev, bot: false, ...look }; Net.update(`${base}/teams/t1`, room.teams.t1); } else { view = 'group'; return chooseGroup(); } }
      // 老師把這台平板換到別組：自動跟過去
      const moved = !demo && teamIds(m.cfg).find(id => (room.teams[id] || {}).dev === dev);
      if (moved && moved !== team && m.state !== 'play') {
        team = moved; store.sset(key, team); view = ''; who = null; Object.keys(looks).forEach(k => delete looks[k]);
        Net.presence(`${base}/teams/${team}/online`);
      }
      const t = room.teams[team];
      if (!t || t.bot || (!demo && t.dev !== dev)) { if (m.state === 'play') return; team = null; store.sset(key, null); view = ''; return chooseGroup(); }
      if (m.state === 'quiz' && m.quiz) { if (view !== 'quiz' + m.quiz.id) { view = 'quiz' + m.quiz.id; stop(); lotQuiz(); } return; }
      if (!t.ready) { stop(); const sig = 'setup' + !!t.wrongSeat + JSON.stringify(m.cfg.groups); if (view !== sig) { view = sig; look = { char: t.char || look.char, color: t.color || look.color }; setup(); } return; }
      if (m.state === 'play') {
        if (view !== 'play' + m.round) { view = 'play' + m.round; startGame(); }
        else { onEvents(); scoreArena($('#arena'), room, team); }
        return;
      }
      if (m.state === 'result') { if (view !== 'result' + m.round) { view = 'result' + m.round; stop(); result(); } return; }
      if (view !== 'wait') { view = 'wait'; stop(); waiting(); }
    }
    Net.sub(base, r => { room = r; render(); });
  }
};

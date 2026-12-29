const Teacher = {
  login() {
    const app = $('#app');
    app.innerHTML = `<h1>老師登入</h1><div class="card col">
      <label>老師名稱 <input id="tn" placeholder="例：貓咪老師" maxlength="10" value="${esc(store.get('mp-tname', ''))}"></label>
      <label>密碼 <input id="tp" type="password" autocomplete="current-password"></label>
      <div id="again" style="display:none"><label>再輸入一次 <input id="tp2" type="password" autocomplete="new-password"></label></div>
      <div class="row"><button class="pink" id="in">登入</button><button class="white" id="new">第一次使用：建立帳號</button></div>
      <button class="white small" id="back">回首頁</button></div>`;
    const go = async create => {
      const n = $('#tn').value.trim(), p = $('#tp').value;
      if (create && $('#again').style.display === 'none') { $('#again').style.display = 'block'; return toast('請再輸入一次密碼，然後再按「建立帳號」'); }
      if (create && p !== $('#tp2').value) return toast('兩次密碼不一樣');
      try { const uid = await Net.teacher(n, p, create); store.set('mp-tname', n); Teacher.home(uid, n); }
      catch (e) { toast(e.message); }
    };
    $('#in').onclick = () => go(false); $('#new').onclick = () => go(true); $('#back').onclick = () => Student.join();
  },

  async home(uid, name) {
    const app = $('#app'), root = `teachers/${uid}`;
    let classes = await Net.get(`${root}/classes`) || {};
    let id = Object.keys(classes).find(k => String(classes[k].name).replace(/\s/g, '') === PRESET_CLASS.name) || 'c213';
    if (!classes[id] || classes[id].preset !== PRESET_CLASS.stamp) {
      classes[id] = { ...DEFAULT_CFG, ...classes[id], name: PRESET_CLASS.name, groups: PRESET_CLASS.groups, botTeams: 0, preset: PRESET_CLASS.stamp };
      Net.set(`${root}/classes/${id}`, classes[id]);
    }
    const draw = () => {
      const c = { ...DEFAULT_CFG, ...(classes[id] || {}) };
      const groups = c.groups.map(g => g.map(no).join(', '));
      app.classList.remove('lob', 'tv');
      app.innerHTML = `<h2>${esc(name)} 的教室</h2>
      <div class="card col">
        <div class="row">班級 <select id="cls">${Object.entries({ [id]: c, ...classes }).map(([k, v]) => `<option value="${k}" ${k === id ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>
          <button class="white small" id="add">＋ 新班級</button></div>
        <label>班級名稱 <input id="cname" value="${esc(c.name)}" maxlength="12"></label>
        <label>組數 <select id="ng">${[2,3,4,5,6].map(n => `<option value="${n}" ${groups.length === n ? 'selected' : ''}>${n}</option>`).join('')}</select> 組</label>
        <h2>各組座號（用逗號或空格分開）</h2>
        ${groups.map((g, i) => `<label>第 ${i + 1} 組 <input class="grp" inputmode="decimal" value="${g}"></label>`).join('')}
        <h2>練習哪些乘法</h2>
        <div class="row">${[1,2,3,4,5,6,7,8,9].map(n => `<button class="white small tb ${c.tables.includes(n) ? 'on' : ''}" data-n="${n}">${n} 的乘法</button>`).join('')}</div>
        <label>難易度（選項數與電腦實力） <select id="lv">${Object.entries(LEVELS).map(([k, l]) => `<option value="${k}" ${k === c.level ? 'selected' : ''}>${l.name}</option>`).join('')}</select></label>
        <label>魔王血量 <select id="boss">${[2, 1, .5].map(s => `<option value="${s}" ${+c.bossSec === s ? 'selected' : ''}>${BOSS_SEC[s]}</option>`).join('')}</select></label>
        <label>電腦陪玩隊伍 <select id="bots">${[0,1,2,3,4,5].map(n => `<option ${c.botTeams === n ? 'selected' : ''}>${n}</option>`).join('')}</select> 隊</label>
        <label>道具（賽車・浮冰） <select id="items"><option value="1" ${c.items !== false ? 'selected' : ''}>開啟</option><option value="0" ${c.items === false ? 'selected' : ''}>關閉</option></select></label>
        <label>每人時間 <select id="per">${[10,20,30].map(n => `<option value="${n}" ${(c.perSec || 20) === n ? 'selected' : ''}>${n} 秒</option>`).join('')}</select></label>
        <label>房間密碼（4 位數） <input id="rpw" inputmode="numeric" maxlength="4" size="6" value="${String(rnd(9000) + 1000)}"></label>
        <div class="row"><button class="white" id="save">儲存設定</button><button class="pink" id="open">開遊戲室</button></div>
        <div class="row"><button class="white small" id="hist">歷次錯題紀錄</button><button class="white small" id="out">登出</button></div>
      </div>`;
      $$('.tb').forEach(b => b.onclick = () => b.classList.toggle('on'));
      $('#ng').onchange = e => {
        const cur = read(), n = +e.target.value;
        while (cur.groups.length < n) { const top = Math.max(0, ...cur.groups.flat()); cur.groups.push([1, 2, 3, 4, 5].map(k => top + k)); }
        cur.groups.length = n; classes[id] = cur; draw();
      };
      $('#cls').onchange = e => { id = e.target.value; draw(); };
      $('#add').onclick = () => { classes[id] = read(); id = 'c' + Date.now().toString(36); classes[id] = { ...DEFAULT_CFG, name: '新班級' }; draw(); };
      $('#save').onclick = () => { if (persist()) toast('已儲存'); };
      $('#open').onclick = open;
      $('#out').onclick = async () => { await Net.logout(); Student.join(); };
      $('#hist').onclick = history;
    };
    const read = () => ({
      name: $('#cname').value.trim() || '我的班級',
      groups: $$('.grp').map(i => [...new Set(i.value.split(/[^0-9]+/).filter(Boolean).map(Number))]),
      tables: $$('.tb.on').map(b => +b.dataset.n),
      level: $('#lv').value, bossSec: +$('#boss').value, botTeams: +$('#bots').value, items: $('#items').value === '1', perSec: +$('#per').value
    });
    const persist = () => {
      const c = read();
      if (!c.tables.length) { toast('請至少選一種乘法'); return null; }
      if (c.groups.some(g => !g.length)) { toast('每組至少填 1 個座號'); return null; }
      c.preset = (classes[id] || {}).preset || null; classes[id] = c; Net.set(`${root}/classes/${id}`, c); return c;
    };
    const open = async () => {
      const cfg = persist(); if (!cfg) return;
      const pw = $('#rpw').value.trim(); if (!/^\d{4}$/.test(pw)) return toast('房間密碼要 4 位數字');
      const code = String(rnd(9000) + 1000), rk = `${code}-${pw}`;
      await Net.set(`rooms/${rk}/meta`, { owner: uid, cfg, classId: id, state: 'lobby', round: 0, created: Net.now() });
      store.sset('mp-host', { rk, uid, name });
      Teacher.host(rk, uid, name);
    };
    const history = async () => {
      const h = Object.values(await Net.get(`${root}/history`) || {}).reverse().slice(0, 30);
      app.classList.remove('lob', 'tv');
      app.innerHTML = `<h2>歷次錯題紀錄</h2><div class="card">${h.length ? `<table><tr><th>時間</th><th>班級</th><th>遊戲</th><th>錯題（次數）</th></tr>${h.map(x => `<tr><td>${new Date(x.at).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(x.cls)}</td><td>${esc(x.game)}</td><td>${(x.wrong || []).map(w => `${w.a}×${w.b}（${w.n}）`).join('　') || '全對！'}</td></tr>`).join('')}</table>` : '<p class="hint">還沒有紀錄</p>'}</div><div class="row"><button id="back">回教室設定</button></div>`;
      $('#back').onclick = draw;
    };
    draw();
  },

  host(rk, uid, name) {
    const app = $('#app'), base = `rooms/${rk}`, [code, pw] = rk.split('-');
    keepAwake();
    let room, view = '', mode = null, showSeat = false, savedRound = 0, seen = null, ticker;
    const url = `${location.origin}${location.pathname}?r=${code}&p=${pw}&v=35`;   // v：避免平板開到暫存的舊版
    const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
    const leave = () => { stop(); clearInterval(ticker); store.sset('mp-host', null); Teacher.home(uid, name); };
    const toLobby = () => Net.set(`${base}/meta/state`, 'lobby');

    function lobby() {
      app.classList.remove('tv'); app.classList.add('lob');
      app.innerHTML = `<h2>🐾 掃描 QR code 進入遊戲室</h2>
      <div class="card row" style="gap:28px"><div class="qr" title="點一下放大">${qr.createSvgTag({ scalable: true, margin: 2 })}</div>
        <div class="col"><div class="short">掃不到？打網址 <b>${SHORT_URL}</b></div><div style="font-size:30px">房間號碼 <span style="font-size:54px;color:#ff6f91">${code}</span></div><div style="font-size:30px">密碼 <span style="font-size:54px;color:#ff6f91">${pw}</span></div>
        ${Net.live ? '' : '<div class="warn">單機測試模式：平板還連不進來</div><a href="' + url + '" target="_blank">開一個學生分頁</a>'}</div></div>
      <div class="card row" id="teams"></div>
      <div class="card"><h2>選一個遊戲開始（每人一棒，時間到全班暫停）</h2><div class="grid">${Object.entries(GAMES).map(([k, g]) => `<button class="gamecard" data-g="${k}"><span class="ico">${g.icon}</span>${g.name}<div class="hint">${g.desc}</div></button>`).join('')}</div>
        <div class="row">每人時間：${[10, 20, 30].map(n => `<button class="white small sec" data-n="${n}">${n} 秒</button>`).join('')}</div>
        <div class="row">賽車・浮冰模式：<button class="white small md" data-m="normal">正常</button><button class="white small md" data-m="item">道具</button></div></div>
      <div class="row"><button class="white small" id="review">錯題複習</button><button class="white small" id="leave">關閉房間</button></div>`;
      if (!mode) mode = room.meta.cfg.items === false ? 'normal' : 'item';
      const md = () => $$('.md').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
      const sc = () => $$('.sec').forEach(b => b.classList.toggle('on', +b.dataset.n === (room.meta.cfg.perSec || 20)));
      sc(); $$('.sec').forEach(b => b.onclick = () => { room.meta.cfg.perSec = +b.dataset.n; Net.set(`${base}/meta/cfg/perSec`, +b.dataset.n); sc(); });
      md(); $$('.md').forEach(b => b.onclick = () => { mode = b.dataset.m; md(); });
      $$('[data-g]').forEach(b => b.onclick = () => {
        const waiting = Object.values(room.teams || {}).filter(t => !t.bot && !t.ready && t.online).length;
        if (waiting && !confirm(`還有 ${waiting} 組沒按準備好，要直接開始嗎？`)) return;
        Engine.start(rk, room, b.dataset.g, mode);
      });
      $('#review').onclick = () => { view = 'review'; review(); };
      $('.qr').onclick = () => {   // 放大給全班掃：點任何地方關閉
        const z = document.createElement('div'); z.id = 'qrZoom';
        z.innerHTML = `<div class="zq">${qr.createSvgTag({ scalable: true, margin: 2 })}</div><div class="zi"><p>掃不到？打開瀏覽器輸入</p><b class="zu">${SHORT_URL}</b><p>房間號碼 <b>${code}</b></p><p>密碼 <b>${pw}</b></p><button class="white">✕ 關閉</button></div>`;
        z.onclick = () => z.remove(); app.appendChild(z);
      };
      $('#leave').onclick = async () => { if (confirm('要關閉這個房間嗎？')) { await Net.set(base, null); leave(); } };
      teams();
    }
    function teams() {
      const el = $('#teams'); if (!el) return;
      el.innerHTML = teamIds(room.meta.cfg).map(id => {
        const t = (room.teams || {})[id], on = t && !t.bot && t.char, alert = t && (t.report || t.wrongSeat);
        return `<button class="tcard ${alert ? 'alert' : ''}" data-t="${id}">${on ? chibi(t.char, t.color, 70) : '<span class="paw">🐾</span>'}<span>${teamName(id)}</span>
        <span class="hint">${t && t.report ? '❗ 組別選錯' : t && t.wrongSeat ? '❗ 座號要修改' : !on ? '等待加入' : t.online === false ? '⚠️ 離線' : t.ready ? (t.dev ? '✅ 準備好了' : '✅ 已代選・待平板') : '選角色中'}</span></button>`;
      }).join('') + '<div class="tip">👆 點組別：幫忙選角色、調整座號</div>';
      $$('[data-t]').forEach(b => b.onclick = () => adjust(b.dataset.t));
    }
    // 老師協助調整：改座號、解除平板、把平板換到別組
    function adjust(id) {
      const old = $('#teamBox'); if (old) old.remove();
      const ids = teamIds(room.meta.cfg), i = ids.indexOf(id), t = (room.teams || {})[id], on = t && !t.bot && t.char && t.dev;
      const z = document.createElement('div'); z.id = 'teamBox';
      z.innerHTML = `<div class="card col"><h2>${teamName(id)}　${on ? '已有平板' : '還沒有平板'}</h2>
        <div id="helpPick"></div>
        <label>座號 <input id="seatIn" inputmode="decimal" value="${room.meta.cfg.groups[i].map(no).join(', ')}"></label><button class="mint" id="seatOk">儲存座號</button>
        ${on ? `<div>這台平板選錯組了，換到：</div><div class="row">${ids.filter(x => x !== id).map(x => `<button class="white" data-to="${x}">${teamName(x)}</button>`).join('')}</div>
        <button class="pink" id="free">解除平板（讓孩子重選）</button>` : ''}
        <button class="white small" id="shut">✕ 關閉</button></div>`;
      app.appendChild(z);
      // 老師代選：每個座號（含電腦 00 號）的角色與顏色
      const nums = room.meta.cfg.groups[i] || [], crew = nums.length < sizeOf(room.meta.cfg) ? [...nums, 0] : [...nums];
      const looks = {}; crew.forEach((n, k) => { looks['s' + n] = ((t && t.looks) || {})['s' + n] || { char: Object.keys(CHARS)[(k + (i + 1) * 2) % 10], color: COLORS[(k + i) % 6] }; });
      let who = crew[0];
      const draw = () => {
        const mine = looks['s' + who], el = $('#helpPick', z);
        el.innerHTML = `<div class="row">${crew.map(n => { const l = looks['s' + n]; return `<button class="pick ${n === who ? 'on' : ''}" data-s="${n}">${chibi(l.char, l.color, 52)}<div>${no(n)} 號</div></button>`; }).join('')}</div>
          <div class="row">${Object.entries(CHARS).map(([k, c]) => `<button class="pick ${k === mine.char ? 'on' : ''}" data-c="${k}" aria-label="${c.name}">${chibi(k, mine.color, 44)}</button>`).join('')}</div>
          <div class="row">${COLORS.map(c => `<button class="swatch ${c === mine.color ? 'on' : ''}" style="background:${c}" data-col="${c}" aria-label="顏色"></button>`).join('')}</div>
          <button class="pink" id="readyUp">✅ 這組準備好了</button>`;
        $$('[data-s]', el).forEach(b => b.onclick = () => { who = +b.dataset.s; draw(); });
        $$('[data-c]', el).forEach(b => b.onclick = () => { looks['s' + who] = { char: b.dataset.c, color: mine.color }; draw(); });
        $$('[data-col]', el).forEach(b => b.onclick = () => { looks['s' + who] = { char: mine.char, color: b.dataset.col }; draw(); });
        $('#readyUp', el).onclick = () => {
          const first = looks['s' + crew[0]];
          Net.update(`${base}/teams/${id}`, { bot: false, ready: true, char: first.char, color: first.color, looks, wrongSeat: false, report: null });
          toast(`${teamName(id)}準備好了`); z.remove();
        };
      };
      draw();
      if (t && t.report) Net.set(`${base}/teams/${id}/report`, null);
      const shut = () => z.remove();
      $('#shut', z).onclick = shut;
      $('#seatOk', z).onclick = () => {
        const list = [...new Set($('#seatIn', z).value.split(/[^0-9]+/).filter(Boolean).map(Number))];
        if (!list.length) return toast('至少 1 個座號');
        const cfg = room.meta.cfg; cfg.groups[i] = list;
        Net.set(`${base}/meta/cfg/groups`, cfg.groups); Net.set(`teachers/${uid}/classes/${room.meta.classId}/groups`, cfg.groups);
        if ((room.teams || {})[id]) Net.update(`${base}/teams/${id}`, { wrongSeat: false, ready: false });
        toast('座號已儲存'); shut(); teams();
      };
      const free = $('#free', z); if (free) free.onclick = () => { Net.set(`${base}/teams/${id}`, null); shut(); };
      $$('[data-to]', z).forEach(b => b.onclick = () => {   // 目的組已有平板就兩台對調
        const to = b.dataset.to, a = (room.teams || {})[id], c = (room.teams || {})[to];
        const carry = (x, k) => x && !x.bot && x.char ? { dev: x.dev || null, bot: false, ready: false, online: x.online !== false, char: x.char, color: x.color } : null;
        Net.update(`${base}/teams`, { [to]: carry(a), [id]: carry(c) });
        toast(`已換到${teamName(to)}`); shut();
      });
    }
    function play() {
      const m = room.meta;
      app.innerHTML = `<div class="hud wide"><div class="timer">60</div><h2>${GAMES[m.game].icon} ${GAMES[m.game].name}${hasItems(m.game) && m.mode === 'item' ? '（道具模式）' : ''}</h2><span id="turnNo"></span></div><div class="row ctrl"><button class="pink" id="hold">⏸ 暫停遊戲</button><button class="white small" id="end">結束這場</button><div id="pauseMsg"></div></div><div class="row" id="nextUp"></div><div id="stage" class="g-${m.game}"><div id="panels"></div><div class="arena" id="arena"></div></div>`;
      app.classList.remove('lob'); app.classList.add('tv');   // 老師大螢幕：整個畫面剛好一頁
      if (['cake', 'boss', 'balloon'].includes(m.game)) $('#panels').before($('#arena'));   // 蛋糕塔、魔王放上面，全班看得到
      $('#end').onclick = () => Net.set(`${base}/meta/state`, 'result');
      $('#hold').onclick = () => pauseOf(room.meta) ? resumeGame(base, room.meta) : pauseGame(base, room.meta);
    }
    function result() {
      const m = room.meta, boss = m.game === 'boss';
      let title = '🏆 成績發表';
      if (boss) title = bossDmg(room) >= bossMax(room) ? '🎉 全班打敗魔王了！' : `魔王剩下 ${bossMax(room) - bossDmg(room)} 滴血，再挑戰一次！`;
      if (m.game === 'tug') { const d = tugDiff(room); title = d === 0 ? '🤝 平手！' : d > 0 ? '🏆 單數組獲勝！' : '🏆 雙數組獲勝！'; }
      app.classList.remove('lob', 'tv');
      app.innerHTML = `<h1>${title}</h1>${m.game === 'cake' || m.game === 'balloon' ? '<div class="arena cakes big" id="cakes"></div>' : ''}<div class="card col" ${m.game === 'cake' || m.game === 'balloon' ? 'hidden' : ''}>${ranking(room).map((x, i) => `<div class="rank">${boss || m.game === 'tug' ? '⭐' : ['🥇', '🥈', '🥉'][i] || '🎖️'} ${chibi(x.t.char, x.t.color, 56)} ${teamName(x.id)}${x.t.bot ? '（電腦）' : ''}　答對 ${x.r.correct} 題${boss ? `　傷害 ${x.r.score}　最高 ${x.r.best || 0} 連擊` : ''}</div>`).join('')}</div>
      <div class="row"><button class="pink" id="again">再玩一次</button><button id="lobby">換遊戲</button><button class="mint" id="review">錯題複習</button></div>`;
      if (m.game === 'cake' || m.game === 'balloon') cakeTowers($('#cakes'), room, null);
      $('#again').onclick = () => Engine.start(rk, room, m.game, m.mode);
      $('#lobby').onclick = toLobby;
      $('#review').onclick = () => { view = 'review'; review(); };
      beep('win');
      if (savedRound !== m.round) {
        savedRound = m.round;
        // 只存這一場新增的錯題
        const all = {}; Object.entries(room.teams || {}).forEach(([id, t]) => Object.entries(t.wrong || {}).forEach(([k, w]) => { if (!seen.has(k)) { seen.add(k); const key = `${w.a}x${w.b}`; (all[key] = all[key] || { a: w.a, b: w.b, n: 0 }).n++; } }));
        Net.push(`teachers/${uid}/history`, { at: Net.now(), cls: m.cfg.name, game: GAMES[m.game].name, wrong: Object.values(all).sort((a, b) => b.n - a.n) });
      }
    }
    let current = null, drillId = 0;   // 目前這一輪的按鍵處理
    function review() {
      const facts = wrongFacts(room);
      app.classList.remove('lob', 'tv');
      app.innerHTML = `<h2>⚡ 錯題快問快答</h2>
        <div class="row"><button class="pink" id="draw">🎲 抽籤</button></div><div class="row" id="lot"></div>
        <div class="row"><button class="white small" id="seat">${showSeat ? '隱藏' : '顯示'}錯題清單</button><button class="white small" id="back">回遊戲室</button></div>
        ${showSeat ? `<div class="card row">${facts.map(f => `<div class="chip">${f.a} × ${f.b}<div class="hint">${f.n} 次<br>${Object.keys(f.who).filter(k => !/^t\d$/.test(k)).join('、')}</div></div>`).join('')}</div>` : ''}
        <div id="one"></div>`;
      $('#seat').onclick = () => { showSeat = !showSeat; review(); };
      $('#back').onclick = () => { view = ''; drillId++; Keypad.hide(); if (room.meta.state === 'lobby') render(); else toLobby(); };
      $('#draw').onclick = draw;
      current = null; drillId++;
      if (room.meta.state === 'quiz') { $('#draw').textContent = '🎲 再抽一次'; Keypad.hide(); return lot(); }
      if (!facts.length) return $('#one').innerHTML = '<div class="card col"><h2>這一場沒有錯題 🎉</h2></div>';
      $('#one').innerHTML = `<div class="card col"><h2>共 ${facts.length} 題，看到就搶答！</h2><button class="pink" id="go">開始</button></div>`;
      $('#go').onclick = () => drill(facts);
      Keypad.show(k => current && current(k));
    }
    function drill(facts) {
      const id = ++drillId;
      current = Drill.run($('#one'), facts, { alive: () => drillId === id, again: () => drill(shuffle([...facts])) });
    }
    // 抽籤：每組抽一位座號，全部抽過一輪才會重複
    function draw() {
      const cfg = room.meta.cfg, ids = teamIds(cfg), joined = ids.filter(t => { const x = (room.teams || {})[t]; return x && !x.bot && x.char; });
      const key = `mp-drawn-${rk}`, drawn = store.sget(key) || {}, picks = {};
      (joined.length ? joined : ids).forEach(t => {
        const seats = cfg.groups[+t.slice(1) - 1] || [];
        let pool = seats.filter(n => !(drawn[t] || []).includes(n));
        if (!pool.length) { const last = (drawn[t] || []).slice(-1)[0]; drawn[t] = []; pool = seats.length > 1 ? seats.filter(n => n !== last) : seats; toast(`${teamName(t)}全部抽過了，重新開始`); }
        picks[t] = pick(pool); (drawn[t] = drawn[t] || []).push(picks[t]);
      });
      store.sset(key, drawn);
      // 先出這場的錯題，不足 5 題再補新題
      const facts = shuffle(wrongFacts(room).slice(0, 10)).slice(0, 5).map(f => ({ a: f.a, b: f.b }));
      for (let i = 0; facts.length < 5 && i < 50; i++) { const f = newFact(cfg); if (!facts.some(x => x.a * x.b === f.a * f.b)) facts.push(f); }
      drillId++; current = null; Keypad.hide(); beep('item');
      $('#one').innerHTML = ''; $('#draw').textContent = '🎲 再抽一次';
      Net.update(base, { 'meta/quiz': { id: Date.now(), picks, facts }, 'meta/state': 'quiz' });
    }
    function lot() {
      const el = $('#lot'), q = room.meta.quiz;
      if (!el || room.meta.state !== 'quiz' || !q) return;
      const html = Object.entries(q.picks).map(([id, seat]) => {
        const t = (room.teams || {})[id] || {}, l = (t.looks || {})['s' + seat] || { char: t.char || LOOK_KINDS[+id.slice(1) - 1], color: t.color || COLORS[+id.slice(1) - 1] };
        const p = t.quiz && t.quiz.id === q.id ? t.quiz : null;
        return `<div class="card col lotcard">${chibi(l.char, l.color, 90)}<div>${teamName(id)}</div><div class="seat">${no(seat)} 號</div><div class="${p && p.sec ? 'good' : ''}">${!p ? '準備中' : p.sec ? `✅ ${p.sec} 秒，一次答對 ${p.first} 題` : `作答中 ${p.done} / ${p.total}`}</div></div>`;
      }).join('');
      if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; }
    }
    function render() {
      if (!room || !room.meta) return;
      const m = room.meta;
      if (!seen) seen = new Set(Object.values(room.teams || {}).flatMap(t => Object.keys(t.wrong || {})));
      if (view === 'review' && m.state !== 'play') return lot();
      if (m.state === 'quiz') { view = 'review'; return review(); }
      const sig = m.state + m.round;
      if (view !== sig) { Keypad.hide(); view = sig; ({ lobby, play, result }[m.state])(); }
      if (m.state === 'lobby') teams();
      if (m.state === 'play') { teamPanels($('#panels'), room); scoreArena($('#arena'), room, null); }
    }
    const stop = Engine.host(rk, r => { room = r; render(); });
    // 大投影：各組下一棒的座號，老師確認平板交到對的人手上再按繼續
    function nextUp(m, p, turn, wait) {
      // 暫停或倒數時用大號碼牌；遊戲進行中用小號碼牌預告下一棒
      const el = $('#nextUp'), big = !!p || wait > 0, next = !big || (!!p && p.why === 'turn'), i = turn + (next ? 1 : 0), last = i >= sizeOf(m.cfg);
      const left = Math.ceil((turnEnd(m) - Net.now()) / 1000), soon = !big && !last && left <= 3;
      const title = last ? '🏁 最後一棒！' : !big ? (soon ? `⏳ 再 ${left} 秒換下一棒` : '下一棒') : next ? '👉 下一棒，請拿平板' : p && p.why === 'ready' ? '👉 第一棒，請拿平板' : '👉 這一棒';
      const html = `<div class="nt">${title}</div>` + (last ? '' : teamList(room).filter(([, t]) => !t.bot).map(([id, t]) => {
        const seats = m.cfg.groups[+id.slice(1) - 1] || [], n = seats[i % sizeOf(m.cfg)] || 0;   // 0＝電腦陪玩 00 號
        const l = (t.looks || {})['s' + n] || { char: t.char, color: t.color };
        return `<div class="nc">${chibi(l.char, l.color, 70, 'happy', outfitOf(m.game))}<div><div>${teamName(id)}</div><b>${no(n)} 號</b></div></div>`;
      }).join(''));
      el.classList.toggle('mini', !big);
      if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; if (big) scrollTo(0, 0); }
    }
    ticker = setInterval(() => {
      const t = $('.timer'); if (!t || !room || room.meta.state !== 'play') return;
      const m = room.meta, p = pauseOf(m), wait = m.startAt - Net.now(), total = sizeOf(m.cfg), turn = m.turn || 0;
      t.textContent = p ? Math.ceil(p.left / 1000) : wait > 0 ? `預備 ${Math.ceil(wait / 1000)}` : Math.max(0, Math.ceil((turnEnd(m) - Net.now()) / 1000));
      $('#turnNo').textContent = `第 ${turn + 1} / ${total} 棒・v35`;
      const b = $('#hold'), label = p ? (p.why === 'turn' ? '▶ 繼續（下一棒）' : p.why === 'ready' ? '▶ 正式開始' : '▶ 繼續') : '⏸ 暫停遊戲';
      if (b.textContent !== label) { b.textContent = label; b.className = p ? 'mint pop' : 'pink'; if (p) beep('item'); }
      nextUp(m, p, turn, wait);
      $('#pauseMsg').textContent = p ? (p.why === 'turn' ? '⏰ 時間到！各組已暫停，按「繼續」後倒數 3 秒' : p.why === 'ready' ? '確認各組同學拿好平板，再按「正式開始」' : '⏸ 老師暫停中，各組畫面已鎖住') : '';
      t.classList.toggle('ready', !p && wait > 0);
    }, 200);
  }
};

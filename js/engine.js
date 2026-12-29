// 主持端邏輯：開場、電腦隊、結束判定（大螢幕負責執行）
const BOT_LOOKS = [['tabby', 4], ['panda', 2], ['rabbit', 0]];
const Engine = {
  base: rk => `rooms/${rk}`,
  botTeam(i) { const [char, ci] = BOT_LOOKS[i % 3]; return { bot: true, ready: true, char, color: COLORS[(ci + (i > 2 ? 3 : 0)) % 6] }; },
  async start(rk, room, game, mode) {
    const round = (room.meta.round || 0) + 1, teams = room.teams || {}, up = {};
    const humans = Object.entries(teams).filter(([, t]) => t.ready && !t.bot).map(([id]) => id);
    Object.entries(teams).forEach(([id, t]) => { if (t.bot) { up[`teams/${id}`] = null; } });
    const free = teamIds(room.meta.cfg).filter(id => !humans.includes(id));
    let want = Math.min(room.meta.cfg.botTeams, free.length);
    if (humans.length + want < 2) want = 2 - humans.length;   // 至少兩隊才好玩
    const bots = free.slice(0, want);
    if (game === 'tug') for (const s of ['L', 'R']) if (![...humans, ...bots].some(id => sideOf(id) === s)) bots.push(free.find(id => sideOf(id) === s && !bots.includes(id)));
    bots.forEach((id, i) => up[`teams/${id}`] = Engine.botTeam(i));
    up.events = null;
    up['meta/state'] = 'play'; up['meta/game'] = game; up['meta/mode'] = mode || 'normal';
    if (game === 'boss') { up['meta/stage'] = (room.meta.bossCount || 0) % 3; up['meta/bossCount'] = (room.meta.bossCount || 0) + 1; }   // 三關輪流挑戰
    up['meta/round'] = round; up['meta/startAt'] = Net.now() + 4000;
    up['meta/turn'] = 0; up['meta/left'] = perOf(room.meta.cfg);
    // 開場先暫停、亮出座號，等老師按「正式開始」（單機試玩直接開始）
    up['meta/paused'] = rk === 'demo' ? null : { why: 'ready', left: perOf(room.meta.cfg) };
    await Net.update(Engine.base(rk), up);
  },
  host(rk, onRoom) {
    let room = null, botNext = {}, ended = 0;
    const un = Net.sub(Engine.base(rk), r => { room = r; if (r) onRoom(r); });
    const timer = setInterval(() => {
      if (!room || !room.meta || room.meta.state !== 'play') return;
      const m = room.meta, now = Net.now();
      if (m.paused || now < m.startAt) { botNext = {}; return; }
      if (m.game === 'tug' && Math.abs(tugDiff(room)) >= tugGoal(m)) {   // 拉滿 10 格：直接分出勝負
        if (ended !== m.round) { ended = m.round; setTimeout(() => Net.set(`${Engine.base(rk)}/meta/state`, 'result'), 1200); }
        return;
      }
      if (now >= turnEnd(m)) {   // 這一棒時間到：最後一棒就結算，否則全班暫停等老師
        if ((m.turn || 0) + 1 >= sizeOf(m.cfg)) { if (ended !== m.round) { ended = m.round; setTimeout(() => Net.set(`${Engine.base(rk)}/meta/state`, 'result'), 700); } }
        else Net.set(`${Engine.base(rk)}/meta/paused`, { why: 'turn', left: 0 });
        return;
      }
      const lv = LEVELS[m.cfg.level];
      teamList(room).forEach(([id, t]) => {
        if (!t.bot) return;
        const r = run(t, room);
        // 道具攻擊電腦隊
        Object.entries(room.events || {}).forEach(([k, e]) => {
          if (e.to !== id) return;
          delete room.events[k]; Net.set(`${Engine.base(rk)}/events/${k}`, null);
          const nr = { ...r, round: m.round };
          hitBy(nr, e.type, m.game === 'penguin');
          t.run = nr; Object.assign(r, nr); Net.set(`${Engine.base(rk)}/teams/${id}/run`, nr);
        });
        if (!botNext[id]) botNext[id] = now + lv.botMs * (.6 + Math.random() * .8);
        if (now < botNext[id] || isBroken(r) || isFrozen(r) || isOuch(r)) return;
        botNext[id] = now + lv.botMs * (.7 + Math.random() * .6) * (m.game === 'cake' ? 1.4 : m.game === 'race' ? .4 : 1);
        const ok = Math.random() < lv.acc, nr = { ...r, round: m.round, driver: { char: t.char, color: t.color } };
        nr.total++;
        const f = newFact(m.cfg); nr.q = `${f.a} × ${f.b}`; nr.ok = ok;
        if (ok) {
          nr.correct++; nr.miss = 0;
          if (m.game === 'tug') tugAnswer(nr, true); else { nr.streak++; nr.score += m.game === 'boss' ? comboMult(nr.streak) : 1; nr.best = Math.max(nr.best || 0, nr.streak); }
          if (nr.tangled) nr.tangled = false; else nr.pos += 1 + (nr.streak % 3 === 0 ? 1 : 0);
          if (hasItems(m.game) && m.mode === 'item') {
            const tier = itemTier(room, id);
            if (nr.streak % tier.every === 0) (useItemOn(room, id, pick(tier.pool), nr) || []).forEach(e => Net.push(`${Engine.base(rk)}/events`, e));
          }
        } else if (m.game === 'race') slowDown(nr); else if (m.game === 'tug') tugAnswer(nr, false); else if (m.game === 'penguin') iceMiss(nr); else if (m.game === 'balloon') dartMiss(nr); else nr.streak = 0;
        t.run = nr; Net.set(`${Engine.base(rk)}/teams/${id}/run`, nr);
      });
    }, 200);
    return () => { clearInterval(timer); un(); };
  }
};

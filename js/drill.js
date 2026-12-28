// 快問快答：一題接一題，打完位數自動檢查；答錯立刻重打，這題最後再考一次
const Drill = {
  run(el, facts, { alive, again, progress, end }) {
    const queue = [...facts], start = Date.now(), missed = new Set();
    let f, typed = '', done = 0, busy = false, key = null;
    el.innerHTML = `<div class="card col"><div class="row"><span id="prog"></span><span id="sec"></span></div><div class="question drill"></div>
      <div class="row tiles" style="max-width:640px">${[1,2,3,4,5,6,7,8,9,0].map(n => `<button class="white" data-k="${n}">${n}</button>`).join('')}<button class="white" data-k="x">清除</button></div></div>`;
    const ok_ = () => el.isConnected && alive();
    const clock = setInterval(() => { if (!ok_() || !$('#sec', el)) return clearInterval(clock); $('#sec', el).textContent = `⏱ ${Math.floor((Date.now() - start) / 1000)} 秒`; }, 200);
    const next = () => {
      if (!ok_()) return;
      busy = false; typed = ''; f = queue.shift();
      if (progress) progress(done, facts.length);
      if (!f) {
        clearInterval(clock); key = null; beep('win');
        const sec = ((Date.now() - start) / 1000).toFixed(1), first = facts.length - missed.size;
        el.innerHTML = `<div class="card col"><div class="question drill">🎉 ${sec} 秒</div><h2>${facts.length} 題完成，一次就答對 ${first} 題</h2>${again ? '<button class="pink" id="go">再快一次！</button>' : ''}</div>`;
        if (again) $('#go', el).onclick = again;
        if (end) end(sec, first);
        return;
      }
      $('#prog', el).textContent = `${done} / ${facts.length}`;
      $('.question', el).innerHTML = `${f.a} × ${f.b} = <span id="ans">？</span>`;
    };
    key = k => {
      if (busy) return;
      const ans = $('#ans', el), want = String(f.a * f.b);
      typed = k === 'x' ? '' : k === 'back' ? typed.slice(0, -1) : (typed + k).slice(0, 2);
      ans.textContent = typed || '？';
      if (typed.length < want.length) return;
      busy = true;
      const ok = typed === want; ans.className = ok ? 'good pop' : 'bad shake'; beep(ok ? 'ok' : 'no');
      if (ok) { if (!queue.includes(f)) done++; setTimeout(next, 250); return; }
      if (!missed.has(f)) { missed.add(f); queue.push(f); }
      setTimeout(() => { if (!ok_()) return; busy = false; typed = ''; ans.className = ''; ans.textContent = '？'; }, 500);
    };
    $$('[data-k]', el).forEach(b => b.onclick = () => key && key(b.dataset.k));
    next();
    return k => key && key(k);
  }
};

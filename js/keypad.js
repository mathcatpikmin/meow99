// 浮動數字鍵盤：拖標題列移動、－＋或右下角把手縮放、收合成小按鈕（小按鈕也能拖）
const Keypad = (() => {
  let box, pill, handler, open = true, pos = null, z = 1;
  const safe = () => innerWidth < 700 ? 8 : 96;   // 右側留給白板工具列
  const clampZ = v => Math.max(.7, Math.min(2.4, v));
  function place() {
    const el = open ? box : pill;
    el.style.transform = `scale(${open ? z : 1})`;
    const w = el.offsetWidth * (open ? z : 1), h = el.offsetHeight * (open ? z : 1);
    if (!pos) pos = { x: innerWidth - safe() - w - 8, y: innerHeight * .4 - h / 2 };
    pos.x = Math.max(0, Math.min(pos.x, innerWidth - safe() - w)); pos.y = Math.max(0, Math.min(pos.y, innerHeight - h));
    el.style.left = pos.x + 'px'; el.style.top = pos.y + 'px';
  }
  function drag(el, move, tap) {
    el.onpointerdown = e => {
      if (e.target.closest('button') && e.target.closest('button') !== el) return;
      e.preventDefault();
      const sx = e.clientX, sy = e.clientY, start = { ...pos, z }; let moved = false;
      el.setPointerCapture(e.pointerId);
      el.onpointermove = ev => { const dx = ev.clientX - sx, dy = ev.clientY - sy; if (Math.abs(dx) + Math.abs(dy) > 6) moved = true; if (moved) { move(start, dx, dy); place(); } };
      el.onpointerup = el.onpointercancel = () => { el.onpointermove = null; if (!moved && tap) tap(); };
    };
  }
  function toggle(v) { open = v; box.style.display = v ? 'block' : 'none'; pill.style.display = v ? 'none' : 'block'; place(); }
  function build() {
    box = document.createElement('div'); box.id = 'pad';
    box.innerHTML = `<div class="bar"><span>數字鍵盤</span><span><button data-z="-">－</button><button data-z="+">＋</button><button data-fold>收合 ▾</button></span></div>
      <div class="keys">${[1,2,3,4,5,6,7,8,9].map(n => `<button data-k="${n}">${n}</button>`).join('')}<button data-k="back">⌫</button><button data-k="0">0</button><button data-k="x">清除</button></div><div class="grip"></div>`;
    pill = document.createElement('button'); pill.id = 'padPill'; pill.textContent = '⌨ 數字鍵盤';
    document.body.append(box, pill);
    const moveTo = (s, dx, dy) => { pos = { x: s.x + dx, y: s.y + dy }; };
    drag($('.bar', box), moveTo); drag(pill, moveTo, () => toggle(true));
    drag($('.grip', box), (s, dx, dy) => { z = clampZ(s.z + (dx + dy) / 500); });
    $$('[data-z]', box).forEach(b => b.onclick = () => { z = clampZ(z + (b.dataset.z === '+' ? .2 : -.2)); place(); });
    $('[data-fold]', box).onclick = () => toggle(false);
    $$('[data-k]', box).forEach(b => b.onclick = () => handler && handler(b.dataset.k));
    addEventListener('resize', () => { if (box.isConnected && handler) place(); });
  }
  return {
    show(fn, folded) { handler = fn; if (!box) build(); if (folded !== undefined) open = !folded; toggle(open); },
    // 放在指定高度、置中（不蓋住題目）
    dock(y) { if (!box) return; pos = { x: (innerWidth - safe() - box.offsetWidth * z) / 2, y }; place(); },
    hide() { handler = null; if (box) { box.style.display = 'none'; pill.style.display = 'none'; } }
  };
})();

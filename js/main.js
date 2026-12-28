// 左下角全畫面按鈕（避開右側白板工具列）
(() => {
  const root = document.documentElement, enter = root.requestFullscreen || root.webkitRequestFullscreen;
  if (!enter) return;
  const b = document.createElement('button'); b.id = 'fs'; b.className = 'white small'; document.body.appendChild(b);
  const on = () => document.fullscreenElement || document.webkitFullscreenElement;
  const label = () => b.textContent = on() ? '🗗 離開全畫面' : '⛶ 全畫面';
  b.onclick = () => {
    try { const p = on() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : enter.call(root); if (p && p.catch) p.catch(() => toast('這個畫面不支援全畫面')); }
    catch { toast('這個畫面不支援全畫面'); }
  };
  document.addEventListener('fullscreenchange', label); document.addEventListener('webkitfullscreenchange', label); label();
})();
(async () => {
  const app = $('#app');
  app.innerHTML = '<h1>🐾 連線中…</h1>';
  try { await Net.init(); }
  catch (e) { console.error(e); app.innerHTML = '<h1>連線失敗</h1><div class="card col">請確認網路後重新整理。<button onclick="location.reload()">重新整理</button></div>'; return; }
  const q = new URLSearchParams(location.search), host = store.sget('mp-host');
  if (!q.get('r') && host && Net.uid() === host.uid && await Net.get(`rooms/${host.rk}/meta`)) return Teacher.host(host.rk, host.uid, host.name);
  Student.join(q.get('r') || '', q.get('p') || '');
})();

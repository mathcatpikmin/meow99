// 掃描大螢幕的 QR code 進入遊戲室：只讀取房間號碼和密碼，不會跳到別的網站
const Scanner = (() => {
  let stream = null, box = null, facing = 'environment', token = 0;
  const loadLib = () => window.jsQR ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/jsQR.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('lib')); }; document.head.appendChild(s); });
  const stopCam = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; };
  function close() { token++; stopCam(); if (box) box.remove(); box = null; }
  function parse(text) {
    try { const q = new URL(text).searchParams, r = q.get('r'), p = q.get('p'); return /^\d{4}$/.test(r) && /^\d{4}$/.test(p) ? { r, p } : null; } catch { return null; }
  }
  async function start(found) {
    const my = ++token, video = $('video', box), msg = $('.msg', box);
    stopCam();
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 1280 } } });
      if (my !== token) return s.getTracks().forEach(t => t.stop());
      stream = s; video.srcObject = s; await video.play().catch(() => {});
      await loadLib();
    } catch (e) {
      if (my !== token) return;
      stopCam();
      msg.textContent = e.name === 'NotAllowedError' ? '沒有相機權限：請在瀏覽器設定允許相機，或直接輸入房間號碼' : '相機打不開：請改用 Safari / Chrome，或直接輸入房間號碼';
      return;
    }
    msg.textContent = '把大螢幕的 QR code 放進框框裡';
    const canvas = document.createElement('canvas'), g = canvas.getContext('2d', { willReadFrequently: true });
    const tick = () => {
      if (my !== token) return;
      if (video.readyState >= 2 && video.videoWidth) {
        const k = Math.min(1, 960 / video.videoWidth);
        canvas.width = Math.round(video.videoWidth * k); canvas.height = Math.round(video.videoHeight * k);
        g.drawImage(video, 0, 0, canvas.width, canvas.height);
        const code = jsQR(g.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, { inversionAttempts: 'dontInvert' });
        if (code && code.data) {
          const room = parse(code.data);
          if (room) { close(); beep('ok'); return found(room.r, room.p); }
          msg.textContent = '這不是遊戲室的 QR code，請掃大螢幕上的那一個';
        }
      }
      setTimeout(tick, 150);
    };
    tick();
  }
  return {
    open(found) {
      close();
      box = document.createElement('div'); box.className = 'over scan';
      box.innerHTML = `<h2>📷 掃描進入遊戲</h2><div class="view"><video playsinline muted autoplay></video><i></i></div><h2 class="msg">相機開啟中…（出現詢問請按「允許」）</h2>
        <div class="row"><button class="white" data-flip>🔄 換鏡頭</button><button class="white" data-close>✖ 關閉</button></div>`;
      document.body.appendChild(box);
      $('[data-close]', box).onclick = close;
      $('[data-flip]', box).onclick = () => { facing = facing === 'environment' ? 'user' : 'environment'; start(found); };
      start(found);
    },
    close
  };
})();

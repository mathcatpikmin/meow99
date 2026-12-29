// 連線層：有 Firebase 設定就用即時資料庫，否則用本機模擬（同一瀏覽器的分頁互通）
const Net = (() => {
  const live = !!window.FIREBASE_CONFIG;
  const parts = p => p.split('/').filter(Boolean);
  let offset = 0, db, auth;
  const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });

  /* ---- 本機 ---- */
  let tree = store.get('mp-db', {}), memoryOnly = false;
  const subs = new Set();
  const bc = 'BroadcastChannel' in window ? new BroadcastChannel('mp99') : null;
  const read = path => parts(path).reduce((o, k) => (o == null ? o : o[k]), tree) ?? null;
  function write(path, val) {
    const ks = parts(path); let o = tree; const last = ks.pop();
    for (const k of ks) o = o[k] = (o[k] && typeof o[k] === 'object') ? o[k] : {};
    if (val === null || val === undefined) delete o[last]; else o[last] = JSON.parse(JSON.stringify(val));
  }
  const related = (a, b) => a === b || a.startsWith(b + '/') || b.startsWith(a + '/');
  const fire = path => subs.forEach(s => { if (related(s.path, path)) s.cb(read(s.path)); });
  function apply(ops, remote) {
    ops.forEach(([p, v]) => write(p, v));
    if (!remote) { if (!memoryOnly) store.set('mp-db', tree); if (bc && !memoryOnly) bc.postMessage(ops); }
    queueMicrotask(() => ops.forEach(([p]) => fire(p)));
  }
  if (bc) bc.onmessage = e => { if (!memoryOnly) apply(e.data, true); };

  async function init() {
    if (!live) return;
    for (const f of ['app', 'auth', 'database']) await loadScript(`vendor/firebase-${f}-compat.js`);
    firebase.initializeApp(window.FIREBASE_CONFIG);
    db = firebase.database(); auth = firebase.auth();
    if (window.FIREBASE_CONFIG.emulator) { db.useEmulator('127.0.0.1', 9000); auth.useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); }   // 開發測試用
    db.ref('.info/serverTimeOffset').on('value', s => offset = s.val() || 0);
    await new Promise(ok => { const un = auth.onAuthStateChanged(() => { un(); ok(); }); });
  }
  const api = {
    live, init,
    now: () => Date.now() + offset,
    demo() { memoryOnly = true; tree = {}; },
    get: async p => live && !memoryOnly ? (await db.ref(p).once('value')).val() : read(p),
    set: (p, v) => live && !memoryOnly ? db.ref(p).set(v) : apply([[p, v]]),
    update: (p, obj) => live && !memoryOnly ? db.ref(p).update(obj) : apply(Object.entries(obj).map(([k, v]) => [`${p}/${k}`, v])),
    push(p, v) { const k = Date.now().toString(36) + Math.random().toString(36).slice(2, 7); api.set(`${p}/${k}`, v); return k; },
    sub(path, cb) {
      if (live && !memoryOnly) { const r = db.ref(path), h = r.on('value', s => cb(s.val()), () => toast('讀取失敗，請確認資料庫規則')); return () => r.off('value', h); }
      const s = { path: parts(path).join('/'), cb }; subs.add(s); queueMicrotask(() => cb(read(s.path))); return () => subs.delete(s);
    },
    presence(path) {
      if (!live || memoryOnly) { api.set(path, true); window.addEventListener('pagehide', () => api.set(path, false)); return; }
      if (api.unpresence) api.unpresence();   // 換組時，舊組別不再回報上線狀態
      const ref = db.ref('.info/connected'), h = ref.on('value', s => { if (s.val()) { db.ref(path).onDisconnect().set(false); db.ref(path).set(true); } });
      api.unpresence = () => { ref.off('value', h); db.ref(path).onDisconnect().cancel(); };
    },
    async anon() { if (live && !auth.currentUser) await auth.signInAnonymously(); },
    uid() { return live ? auth.currentUser && auth.currentUser.uid : store.sget('mp-uid'); },
    async teacher(name, pw, create) {
      if (!name.includes('老師')) throw new Error('帳號名稱需包含「老師」');
      if (name.length > 10) throw new Error('帳號名稱最多 10 個字');
      if (pw.length < 6) throw new Error('密碼至少 6 個字元');
      const hex = [...new TextEncoder().encode(name)].map(b => b.toString(16).padStart(2, '0')).join('');
      if (live) {
        try { await auth[create ? 'createUserWithEmailAndPassword' : 'signInWithEmailAndPassword'](`t${hex}@meow99.example.com`, pw); }
        catch (e) {
          if (e.code === 'auth/email-already-in-use') throw new Error('這個老師名稱已經註冊過，請直接登入');
          if (e.code === 'auth/network-request-failed') throw new Error('網路連不上，請再試一次');
          throw new Error(create ? '無法建立帳號：' + e.code : '名稱或密碼不對（第一次使用請按「建立帳號」）');
        }
        return auth.currentUser.uid;
      }
      const hash = [...pw].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
      const acc = read(`localAccounts/${hex}`);
      if (create) { if (acc !== null) throw new Error('這個老師名稱已經註冊過，請直接登入'); api.set(`localAccounts/${hex}`, hash); }
      else if (acc !== hash) throw new Error('名稱或密碼不對（第一次使用請按「建立帳號」）');
      store.sset('mp-uid', 'local-' + hex); return 'local-' + hex;
    },
    async logout() { if (live) await auth.signOut(); store.sset('mp-uid', null); }
  };
  return api;
})();

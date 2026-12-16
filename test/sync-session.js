/* js/sync.js 長效登入（30 天 session token）行為測試。
 *
 * 為什麼要有這支：2026-08-22 Tony 回報「不要一直要求登入」。原因是前端把 Google ID token
 * （只有 1 小時）存在 sessionStorage，關掉分頁就沒了，加上首頁有「未登入不能開始練習」的守門，
 * 等於每次開站都被擋。修法是登入後打 POST /api/session 換一顆後端簽的 30 天 token 存 localStorage。
 * 這支把 sync.js 放進假的瀏覽器環境跑，確認：token 認得、會過期、壞掉不會爆、而且不會被同步外流。
 *
 * 跑法：node test/sync-session.js
 * token 格式對齊 claude-shared/projects/LanExamMock/backend/auth.js 的 issueSessionToken()
 * （sess.<base64url payload>.<HMAC 簽章>，payload = {e:email, s:sub, x:到期毫秒}）。
 * 前端只解析不驗簽（驗簽是後端的事），所以這裡的簽章欄位隨便填即可。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SYNC_JS = process.env.SYNC_JS || path.join(__dirname, '..', 'js', 'sync.js');

function sessToken(email, ms) {
  const payload = Buffer.from(JSON.stringify({ e: email, s: 'sub-1', x: ms })).toString('base64url');
  return `sess.${payload}.signature-not-checked-by-frontend`;
}
function jwtToken(claims) {
  return 'header.' + Buffer.from(JSON.stringify(claims)).toString('base64url') + '.sig';
}

function store() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    key: (i) => Array.from(m.keys())[i],
    get length() { return m.size; },
  };
}

// sync.js 是 IIFE，載進一個最小的假瀏覽器環境；沒有 .topbar-controls 時 boot() 會自己收手，
// 但 window.CloudSync 在那之前就掛好了，正好拿來測純邏輯。
// 可控制的假瀏覽器：routes 決定每一支 API 回什麼，reloads 記錄重載了幾次。
// 給同步測試用（pull / push / 409 衝突），單純的登入測試不必傳 opts。
function loadSync(opts) {
  opts = opts || {};
  const localStorage = opts.localStorage || store(), sessionStorage = store();
  const el = () => ({
    style: {}, classList: { add() {}, remove() {} }, appendChild() {}, addEventListener() {},
    innerHTML: '', textContent: '',
  });
  const ctx = {
    document: {
      readyState: 'complete', querySelector: () => null, createElement: el,
      addEventListener: () => {}, head: { appendChild: () => {} },
      // busyNow() 靠這個判斷「使用者正在做題」：回傳一個沒有 hidden 的作答畫面就是忙碌中
      getElementById: (id) => (opts.busy && opts.busy() && id === 'view-quiz'
        ? { classList: { contains: () => false } } : null),
    },
    navigator: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X) Safari/605.1.15' },
    localStorage, sessionStorage,
    XMLHttpRequest: class {
      open(method, url) { this._m = method; this._u = url; }
      setRequestHeader() {}
      send(body) {
        const r = (opts.route || (() => ({ status: 200, body: {} })))(this._m, this._u, body);
        this.status = r.status;
        this.responseText = JSON.stringify(r.body === undefined ? {} : r.body);
        if (this.onload) this.onload();
      }
    },
    setInterval: (fn) => { (opts.timers || []).push(fn); return 1; }, clearInterval: () => {},
    setTimeout: () => {}, clearTimeout: () => {},
    atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    location: { reload: () => { (opts.reloads || []).push(1); } },
  };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(SYNC_JS, 'utf8'), ctx);
  return { CS: ctx.window.CloudSync, localStorage, sessionStorage, win: ctx.window };
}

// 已登入、且本機有一份進度的環境（同步測試的共同起點）
// 與 js/sync.js 的 blobHash 同一套算法：用來偽造「上次成功上傳的內容雜湊」
function blobHashOf(obj) {
  const str = JSON.stringify(obj);
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return h + ':' + str.length;
}

function signedInEnv(opts) {
  opts = opts || {};
  const localStorage = store();
  localStorage.setItem('sync.sess', sessToken('kid@example.com', Date.now() + 30 * 86400000));
  localStorage.setItem('chinese-review-v1', JSON.stringify({ score: 'local' }));
  localStorage.setItem('chinese-review.sync_ts', '1000');
  // 預設情境＝「本機內容和上次成功上傳的一模一樣」（沒有未上傳的新進度），
  // 這時雲端較新就該被套用。要模擬「剛做完還沒上傳」的情境，傳 unpushed: true。
  if (!opts.unpushed) {
    localStorage.setItem('sync.pushed.chinese', JSON.stringify(['chinese-review-v1']));
    localStorage.setItem('sync.pushedhash.chinese',
      blobHashOf({ 'chinese-review-v1': JSON.stringify({ score: 'local' }) }));
  }
  const reloads = [], timers = [];
  const env = loadSync(Object.assign({ localStorage, reloads, timers }, opts || {}));
  return Object.assign(env, { reloads, timers });
}
const CLOUD = { 'chinese-review-v1': JSON.stringify({ score: 'cloud' }) };
function localBlob(ls) { return ls.getItem('chinese-review-v1'); }

let fail = 0;
function ok(cond, msg) {
  console.log((cond ? '  ✓ ' : '  ✗ ') + msg);
  if (!cond) fail++;
}

console.log('sync.js 長效登入');

{
  const { CS } = loadSync();
  ok(!!CS, 'CloudSync 介面有掛上 window');
  ok(CS.signedIn() === null, '沒有 token → 未登入');
}

{
  const { CS, localStorage } = loadSync();
  const exp = Date.now() + 30 * 86400000;
  localStorage.setItem('sync.sess', sessToken('kid@example.com', exp));
  localStorage.setItem('sync.profile', JSON.stringify({ email: 'kid@example.com', name: 'Wang Xiaoming', given_name: 'Xiaoming' }));
  const p = CS.signedIn();
  ok(!!p, '有 30 天 sess token → 已登入（關掉分頁再開也還在）');
  ok(p && p.email === 'kid@example.com', 'email 解析正確');
  ok(p && p.given_name === 'Xiaoming', '頭像字母用的名字取得到');
  const days = p ? (p.exp * 1000 - Date.now()) / 86400000 : 0;
  ok(days > 29.9 && days <= 30, '有效期約 30 天（' + days.toFixed(2) + '）');
}

{
  const { CS, localStorage } = loadSync();
  localStorage.setItem('sync.sess', sessToken('kid@example.com', Date.now() - 1000));
  ok(CS.signedIn() === null, '過期的 sess token → 未登入');
}

{
  const { CS, localStorage } = loadSync();
  localStorage.setItem('sync.sess', 'sess.@@@not-base64@@@.zzz');
  ok(CS.signedIn() === null, '壞掉的 token → 未登入，且不丟例外');
}

{
  // 過渡期：舊版使用者手機裡還是 sessionStorage 的 Google ID token，不能把人鎖在門外
  const { CS, sessionStorage } = loadSync();
  sessionStorage.setItem('sync.token', jwtToken({ email: 'a@b.c', given_name: 'A', exp: Math.floor(Date.now() / 1000) + 3600 }));
  ok(!!CS.signedIn(), '舊的 Google ID token 仍相容');
  ok(CS.signedIn().email === 'a@b.c', '舊 token 的 email 也讀得到');
}

{
  // 最要緊的一條：token 存 localStorage 之後，不能被進度同步整包推上雲端、再同步到別台裝置。
  // gatherKeys() 收的是 PREFIX（chinese-review）開頭的 key，所以 token 一律不能用那個前綴命名。
  const src = fs.readFileSync(SYNC_JS, 'utf8');
  const keys = [];
  const re = /var (SESS_KEY|PROFILE_KEY) = "([^"]+)"/g;
  let m;
  while ((m = re.exec(src))) keys.push(m[2]);
  ok(keys.length === 2, '找得到 SESS_KEY / PROFILE_KEY 兩個常數');
  ok(keys.every((k) => k.indexOf('chinese-review') !== 0),
    'token/profile 的 key 不是 chinese-review 開頭 → 不會被推上雲端外流到別台裝置');
}

{
  // 登入後要真的去換長效 token，否則一小時後又打回原形
  const src = fs.readFileSync(SYNC_JS, 'utf8');
  ok(/\/api\/session/.test(src), '有呼叫 POST /api/session 換長效 token');
  ok(/function refreshSession/.test(src) && /refreshSession\(\);/.test(src),
    '每次開頁會續期（滾動 30 天，常用的人等於不用再登入）');
}

console.log('\n同步不會把進度弄不見（2026-09-14 codex 體檢後補）');

{
  // pull 拿到較新的雲端資料時，不可以當場寫進 localStorage：
  // 寫了卻還沒重載的那段空窗，pagehide 的 save() 會把記憶體舊 state 存回去、整包蓋掉雲端進度
  const { CS, localStorage, reloads } = signedInEnv({
    route: () => ({ status: 200, body: { updatedAt: 2000, blob: CLOUD } }),
  });
  let applied = null;
  CS._test.pull((err, ap) => { applied = ap; });
  ok(applied === true, 'pull 看到較新的雲端版本 → 回報 applied');
  ok(localBlob(localStorage) === JSON.stringify({ score: 'local' }), '此時本機還是舊資料（還沒寫下去）');
  ok(CS._test.syncTs() === 1000, '同步時間戳也還沒前進');
  CS._test.safeReload();
  ok(localBlob(localStorage) === CLOUD['chinese-review-v1'], 'safeReload 才把雲端資料寫進本機');
  ok(CS._test.syncTs() === 2000, '寫入成功後時間戳才前進');
  ok(reloads.length === 1, '而且立刻重載，沒有空窗');
}

{
  // 寫不進去（隱私模式、容量滿）時，時間戳不可以前進，否則本機停在舊資料卻以為已經更新
  const { CS, localStorage, reloads } = signedInEnv({
    route: () => ({ status: 200, body: { updatedAt: 2000, blob: CLOUD } }),
  });
  CS._test.pull(() => {});
  localStorage.setItem = () => { throw new Error('QuotaExceeded'); };
  CS._test.safeReload();
  ok(CS._test.syncTs() === 1000, '本機寫入失敗 → 同步時間戳保持原樣（下次還會再拉一次）');
  ok(reloads.length === 0, '寫入失敗就不重載');
}

{
  // 409：後端說「雲端被別台寫過了」。舊版先寫進 localStorage 才比對，於是永遠相等 →
  // 不重載、畫面留著舊資料，下一輪 push 又把舊的推上去蓋掉別台的進度
  // GET 第一次回「和本機同版本」，PUT 回 409（別台剛寫過），
  // 之後的 GET 回別台寫進去的新版本——套用前會重抓，拿到的就是這一份
  let gets = 0;
  const { CS, localStorage, reloads } = signedInEnv({
    route: (m) => {
      if (m !== 'GET') return { status: 409, body: { updatedAt: 3000, blob: CLOUD } };
      gets++;
      return gets === 1
        ? { status: 200, body: { updatedAt: 1000, blob: { 'chinese-review-v1': JSON.stringify({ score: 'local' }) } } }
        : { status: 200, body: { updatedAt: 3000, blob: CLOUD } };
    },
  });
  CS._test.push(() => {});
  ok(localBlob(localStorage) === CLOUD['chinese-review-v1'], '409 後本機換成雲端版本');
  ok(CS._test.syncTs() === 3000, '同步時間戳跟著雲端版本');
  ok(reloads.length === 1, '而且有重載（舊版這裡不會重載，這條就是那個 bug 的守門）');
}

{
  // 正在做題時重載會被延後（2026-09-04 Tony 回報「做到一半會閃退」）。
  // 那段等待期間：本機不可以先被雲端資料蓋掉（做題中的進度還要存），
  // 也不可以把本機舊資料推上雲端（會蓋掉別台的新進度）。
  const seen = [];
  let busy = true;
  const { CS, localStorage, reloads, timers } = signedInEnv({
    busy: () => busy,
    route: (m) => {
      seen.push(m);
      return m === 'GET'
        ? { status: 200, body: { updatedAt: 2000, blob: CLOUD } }
        : { status: 200, body: { updatedAt: 4000 } };
    },
  });
  CS._test.pull((err, ap) => { if (ap) CS._test.safeReload(); });
  ok(!!CS._test.pending(), '做題中 → 雲端資料先收在記憶體裡，等離開這頁再套用');
  ok(localBlob(localStorage) === JSON.stringify({ score: 'local' }), '等待期間本機仍是自己的進度');
  ok(reloads.length === 0, '等待期間不重載（不會做到一半被踢回首頁）');
  seen.length = 0;
  CS._test.push(() => {});
  ok(seen.indexOf('PUT') < 0, '等待期間不推上雲端（不會蓋掉別台的新進度）');
  busy = false;
  timers.forEach((fn) => fn());
  ok(localBlob(localStorage) === CLOUD['chinese-review-v1'], '離開作答畫面後才套用雲端資料');
  ok(reloads.length === 1, '套用後才重載');
}

{
  // 別台按「清除」之後，這台套用雲端資料時要把「別台確實刪掉」的項目一併刪掉，
  // 否則下一次 push 會把殘留紀錄推回雲端，剛清掉的東西整個復活。
  // 判斷依據是「上次成功上傳時伺服器有這一項」——存在 sync.pushed.chinese。
  const { CS, localStorage, reloads } = signedInEnv({
    route: () => ({ status: 200, body: { updatedAt: 2000, blob: { 'chinese-review-v1': JSON.stringify({ score: 'cloud' }) } } }),
  });
  localStorage.setItem('chinese-review-daily', '{"2026-09-14":"做過"}');
  localStorage.setItem('sync.pushed.chinese', JSON.stringify(['chinese-review-v1', 'chinese-review-daily']));
  // 這兩項都是上次已經成功上傳的內容 → 本機沒有未上傳的新進度
  localStorage.setItem('sync.pushedhash.chinese', blobHashOf({
    'chinese-review-v1': JSON.stringify({ score: 'local' }),
    'chinese-review-daily': '{"2026-09-14":"做過"}',
  }));
  CS._test.pull(() => {});
  CS._test.safeReload();
  ok(localStorage.getItem('chinese-review-daily') === null, '別台刪掉的項目會被刪掉（不會變成幽靈資料）');
  ok(localStorage.getItem('chinese-review.sync_ts') === '2000', '同步時間戳不會被誤刪');
  ok(reloads.length === 1, '刪完照樣重載');
}

{
  // 2026-09-14 Tony 回報（LanExamMock，同一份程式邏輯）：孩子做完今天的每日任務，
  // 套用一份比較舊的雲端資料之後，今天的紀錄不見了。原因是當時「本機有、雲端沒有」就刪，
  // 而剛做完還沒上傳的紀錄正好符合。現在只刪「上次上傳時伺服器確實有」的項目。
  const { CS, localStorage, reloads } = signedInEnv({
    unpushed: true,
    route: () => ({ status: 200, body: { updatedAt: 2000, blob: { 'chinese-review-v1': JSON.stringify({ score: 'cloud' }) } } }),
  });
  localStorage.setItem('chinese-review-daily', '{"2026-09-14":"剛做完還沒上傳"}');
  CS._test.pull(() => {});
  CS._test.safeReload();
  ok(localStorage.getItem('chinese-review-daily') !== null,
    '剛做完、還沒上傳的紀錄不會被較舊的雲端資料刪掉');
  ok(localStorage.getItem('chinese-review-v1') === JSON.stringify({ score: 'local' }),
    '本機有未上傳的進度時，以本機為準（不被雲端覆蓋）');
  ok(localStorage.getItem('chinese-review.sync_ts') === '2000',
    '但版本會對齊，下一輪把本機進度推上去');
  ok(reloads.length === 0, '這種情形不重載，不會打斷使用者');
}

{
  // 從來沒有成功上傳過（沒有 sync.pushed 紀錄）時，一律不刪，寧可留著也不要弄丟
  const { CS, localStorage } = signedInEnv({
    route: () => ({ status: 200, body: { updatedAt: 2000, blob: { 'chinese-review-v1': JSON.stringify({ score: 'cloud' }) } } }),
  });
  localStorage.setItem('chinese-review-daily', '{"2026-09-14":"沒有上傳紀錄"}');
  CS._test.pull(() => {});
  CS._test.safeReload();
  ok(localStorage.getItem('chinese-review-daily') !== null, '沒有上傳紀錄時不刪任何東西');
}

{
  // 雲端版本較新、但內容跟本機一樣（多半是上一次 PUT 的回應沒收到）：對齊版本就好，不要再 PUT 一次
  const seen = [];
  const { CS } = signedInEnv({
    route: (m) => {
      seen.push(m);
      return m === 'GET'
        ? { status: 200, body: { updatedAt: 5000, blob: { 'chinese-review-v1': JSON.stringify({ score: 'local' }) } } }
        : { status: 200, body: { updatedAt: 6000 } };
    },
  });
  CS._test.push(() => {});
  ok(seen.filter((m) => m === 'PUT').length === 0, '內容一樣就不重複 PUT');
  ok(CS._test.syncTs() === 5000, '但版本有對齊，下一輪不會又被判成落後');
}

{
  // save() 的煞車：套用雲端資料前會把 window.SYNC_FROZEN 打開，app.js 看到就不回寫
  const src = fs.readFileSync(SYNC_JS, 'utf8');
  ok(/SYNC_FROZEN\s*=\s*true/.test(src), 'sync.js 會在套用雲端資料前凍結本機回寫');
  const appSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  ok(/function save\(\)[\s\S]{0,400}SYNC_FROZEN/.test(appSrc), 'app.js 的 save() 有認這個旗標');
  ok(/wipeLocalProgress\(\);[\s\S]{0,300}freezeLocalWrites\(\)/.test(src),
    '換帳號清掉本機進度後也會凍結（記憶體裡還是前一個人的 state）');
  ok(/finishSignIn\(resp\.credential, p, true\)/.test(src), '換帳號一定重載，不讓舊 state 留在記憶體');
}

{
  // 補習首次成績：進度是整包覆蓋，哪一邊勝出都不能弄丟較早的首次成績（2026-12-07）
  const S = (tutorLog) => JSON.stringify({ tutorLog });
  const rec = (pct, at, best) => ({ runs: 1, best, last: best, total: 10, ts: '2026-12-08', first: { pct, total: 10, at } });
  const key = 'chinese-review-v1';
  const run = (mine, cloud, unpushed) => {
    const env = signedInEnv({ unpushed: true, route: () => ({ status: 200, body: { updatedAt: 2000, blob: { [key]: cloud } } }) });
    env.localStorage.setItem(key, mine);
    if (!unpushed) env.localStorage.setItem('sync.pushedhash.chinese', blobHashOf({ [key]: mine }));
    let absorbed = null;
    env.win.APP_ABSORB = (x) => { absorbed = x.tutorLog; };
    env.CS._test.pull(() => {});
    env.CS._test.safeReload();
    return { log: JSON.parse(env.localStorage.getItem(key)).tutorLog, absorbed };
  };
  let r = run(S({ a: rec(60, 100, 6) }), S({ a: rec(100, 200, 10) }), false);
  ok(r.log.a.first.pct === 60 && r.log.a.best === 10, '套用雲端時，本機較早的首次成績留著，最佳照雲端');
  r = run(S({ a: rec(100, 200, 10) }), S({ a: rec(60, 100, 6) }), true);
  ok(r.log.a.first.pct === 60 && r.log.a.best === 10, '以本機為準時，雲端較早的首次成績會補進來');
  ok(r.absorbed && r.absorbed.a.first.pct === 60, '同時交給 app.js，記憶體裡的舊 state 不會蓋回去');
  r = run(S({ a: rec(60, 100, 6) }), S({ a: { runs: 3, best: 10, last: 10, total: 10, ts: '2026-11-01' } }), false);
  ok(!r.log.a.first, '雲端是沒留首次資料的舊紀錄 → 不拿後來的成績冒充首次');
  const cur = (at, a) => ({ runs: 0, best: 0, total: 0, ts: '', cur: { o: ['q1', 'q2', 'q3'], a, at } });
  r = run(S({ a: cur(100, { q1: 0 }) }), S({ a: cur(200, { q1: 1, q2: 1 }) }), false);
  ok(r.log.a.cur.a.q1 === 0 && r.log.a.cur.a.q2 === 1, '兩台各做一半：先開始那台的作答優先，其餘補齊');
  // 這堂不用補（12/13 夜檢）：較晚標的那台為準，取消也算一次標記
  r = run(S({ a: { read: true } }), S({ a: { read: true, skip: 1, skipAt: 300 } }), true);
  ok(r.log.a.skip === 1, '雲端標了不用補，本機勝出也保住');
  r = run(S({ a: { read: true, skip: 0, skipAt: 500 } }), S({ a: { read: true, skip: 1, skipAt: 300 } }), true);
  ok(!r.log.a.skip, '本機較晚取消不用補，不被雲端舊的標記蓋回');
  // 家長從自己的裝置標（v155 /api/tutor-skip）：孩子那台有還沒上傳的進度，兩邊都要留
  r = run(S({ b: { runs: 0, seg: 3 } }), S({ a: { runs: 0, best: 0, last: 0, total: 0, ts: '', skip: 1, skipAt: 900 }, b: { runs: 0, seg: 1 } }), true);
  ok(r.log.a && r.log.a.skip === 1 && r.log.b.seg === 3 && r.absorbed && r.absorbed.a.skip === 1, '家長標的課孩子沒碰過：標記補進孩子那台，沒上傳的進度也留著');
}

{
  // 兩台都有新進度（2026-12-08 每晚檢視）：以前整包取一邊，另一台的錯題與練習紀錄會不見
  const key = 'chinese-review-v1', D = '2026-12-08', now = Date.now();
  const server = { blob: null, updatedAt: 0 };
  let dropReply = false;
  const route = (m, u, body) => {
    if (m === 'GET') return { status: 200, body: JSON.parse(JSON.stringify(server)) };
    const base = +(/baseUpdatedAt=(\d+)/.exec(u) || [])[1];
    if (base !== server.updatedAt) return { status: 409, body: JSON.parse(JSON.stringify(server)) };
    server.blob = JSON.parse(body); server.blob = server.blob.blob || server.blob; server.updatedAt += 10;
    if (dropReply) { dropReply = false; return { status: 500 }; }
    return { status: 200, body: { updatedAt: server.updatedAt } };
  };
  const device = () => {
    const e = signedInEnv({ route });
    e.localStorage.removeItem(key); e.localStorage.removeItem('sync.pushedhash.chinese'); e.localStorage.setItem('chinese-review.sync_ts', '0');
    e.get = () => JSON.parse(e.localStorage.getItem(key));
    e.edit = (fn) => { const s = e.get(); fn(s); e.localStorage.setItem(key, JSON.stringify(s)); };
    // 一輪＝推一次，被擋下會自己併；再推一次把併好的送上去
    e.sync = () => { e.CS._test.pull((err, newer) => { if (newer) e.CS._test.safeReload(); }); e.CS._test.push(() => {}); e.CS._test.push(() => {}); };
    return e;
  };
  const w = (id, x) => Object.assign({ t: 'tutorCustom', id, n: 1, ok: 0, due: D, added: now - 9e6, lastWrong: now - 9e6 }, x);
  const start = {
    wrong: [w('q1'), w('q2'), w('q3')], answers: [{ ts: 1, t: 'x', ok: 1, id: 'q0' }], tutorDue: { chinese: { d: D, n: 2 } }, tutorDueLog: { [D]: { chinese: { n: 2, ok: 1 } } },
    gen: { [D]: { n: 10, ok: 5, cats: { x: { n: 10, ok: 5 } }, refs: [{ t: 'x', id: 'q0' }] } }, stats: { x: { n: 100, ok: 50 } },
    tlog: { [D]: { chinese: { import: { ms: 1000, n: 10, ok: 5 } } } }, wlog: { [D]: [{ a: 'drill', e: { t: 'x', id: 'q0' }, ok: 1 }] }, daily: {}, theme: 'a',
  };
  const A = device(), B = device();
  A.localStorage.setItem(key, JSON.stringify(start)); A.sync(); B.sync();
  const play = (e, id, n) => e.edit((s) => {
    for (let i = 0; i < n; i++) {
      s.gen[D].n++; s.gen[D].cats.x.n++; s.stats.x.n++; s.tutorDue.chinese.n++; s.tutorDueLog[D].chinese.n++; s.tlog[D].chinese.import.n++; s.tlog[D].chinese.import.ms += 100;
      s.answers.push({ ts: now + id.charCodeAt(0) * 100 + i, t: 'x', ok: 0, id: id + i });
      s.wlog[D].push({ a: 'drill', e: { t: 'x', id: id + i }, ok: 0 });
    }
    s.gen[D].refs.push({ t: 'x', id }); s.wrong.push(w('new' + id, { upd: now })); s.daily[D + '|' + id] = { done: true, total: n };
  });
  play(A, 'a', 3); play(B, 'b', 4);
  A.edit((s) => { Object.assign(s.wrong[0], { ok: 1, due: '2026-12-11', upd: now }); s.wrong.splice(1, 1); s.wrongDel = { 'tutorCustom:q2': now }; });
  B.edit((s) => { Object.assign(s.wrong[2], { n: 2, lastWrong: now, upd: now }); });
  A.sync(); B.sync(); A.sync(); B.sync();
  const a = A.get(), b = B.get(), ids = (s) => s.wrong.map((x) => x.id).sort().join();
  ok(ids(a) === 'newa,newb,q1,q3' && ids(b) === ids(a), '兩台的新錯題都在，一台刪掉的不會復活（' + ids(a) + '）');
  const q = (s, id) => s.wrong.find((x) => x.id === id) || {};
  ok([a, b].every((s) => q(s, 'q1').ok === 1 && q(s, 'q1').due === '2026-12-11' && q(s, 'q3').n === 2), '同一題以最後動過的那台為準');
  const sum = (s) => [s.gen[D].n, s.gen[D].cats.x.n, s.stats.x.n, s.tutorDue.chinese.n, s.tlog[D].chinese.import.n, s.tlog[D].chinese.import.ms].join();
  ok(sum(a) === '17,17,107,9,17,1700' && sum(b) === sum(a), '題數與分鐘兩台相加，不少算也不重複（' + sum(a) + '）');
  ok([a, b].every((s) => s.tutorDueLog[D].chinese.n === 9 && s.tutorDueLog[D].chinese.ok === 1), '補習複習每日紀錄兩台相加（#W7HN）');
  ok([a, b].every((s) => s.answers.length === 8 && s.wlog[D].length === 8 && s.gen[D].refs.length === 3 && Object.keys(s.daily).length === 2), '逐題紀錄與每日練習兩台都在');
  const still = server.updatedAt; A.sync(); B.sync(); A.sync();
  ok(server.updatedAt === still, '併完就穩定，兩台不會互相一直推');

  // PUT 寫進去了但回應沒收到，這台又繼續做：不可把已上傳的再加一次
  play(A, 'c', 2); dropReply = true; A.CS._test.push(() => {});
  play(A, 'd', 1); A.sync(); B.sync();
  ok(A.get().gen[D].n === 20 && B.get().gen[D].n === 20 && A.get().wlog[D].length === 11, '上傳成功但沒收到回應，題數不會重複加（' + A.get().gen[D].n + '）');

  // 一台清除全部：另一台沒有新進度時照樣被清掉
  A.localStorage.setItem(key, JSON.stringify({ wrong: [], resetAt: now })); A.sync(); B.sync();
  ok(B.get().wrong.length === 0 && !B.get().gen, '清除所有紀錄後，別台的舊資料不會併回來');
}

{
  // 家長按「這堂不用補」→ 孩子同步 → 恢復，兩個測試帳號走真的後端＋暫存資料庫（夜檢 12/16；CI 沒有後端就跳過）
  const BE = process.env.BACKEND_DIR || path.join(require('os').homedir(), 'TelegramClaude/claude-shared/projects/LanExamMock/backend');
  if (!fs.existsSync(path.join(BE, 'server.js')) || !fs.existsSync(path.join(BE, 'node_modules'))) console.log('  （沒有後端程式，跳過兩帳號實走）');
  else {
    const { spawn, spawnSync, execFileSync } = require('child_process');
    const R = require('../tools/weekly-report.js'), key = 'chinese-review-v1';
    const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'skip-e2e-'));
    const db = path.join(dir, 't.db');
    const call = (port, m, p, body) => {
      const a = ['-s', '-m', '20', '--retry', '10', '--retry-connrefused', '--retry-delay', '1', '-w', '\n%{http_code}', '-X', m, '-H', 'Authorization: Bearer devtok', '-H', 'Content-Type: application/json'];
      if (body) a.push('--data-binary', '@-');
      const o = spawnSync('curl', a.concat(`http://127.0.0.1:${port}${p}`), { input: body || '', encoding: 'utf8' }).stdout, i = o.lastIndexOf('\n');
      let j = {}; try { j = JSON.parse(o.slice(0, i)); } catch (e) { /* 空回應 */ }
      return { status: +o.slice(i + 1), body: j };
    };
    const PK = 20000 + process.pid % 10000 * 2, PP = PK + 1, srv = [];
    const boot = (u, port) => { srv.push(spawn(process.execPath, [path.join(BE, 'server.js')], { cwd: dir, stdio: 'ignore',
      env: Object.assign({}, process.env, { LANEXAM_DB: db, PORT: String(port), DEV_MODE: 'true', DEV_TOKEN: 'devtok', DEV_USER_SUB: u, DEV_USER_EMAIL: u + '@example.com' }) })); return call(port, 'GET', '/api/health').status; };
    try {
      // 一支起來才開另一支：同時初始化同一個新資料庫會有一支起不來
      ok(boot('kid', PK) === 200 && boot('parent', PP) === 200, '兩帳號實走：測試後端起得來');
      execFileSync(process.execPath, ['-e', "require(process.argv[1]).putGrant('kid','kid@example.com','parent@example.com','chinese','viewer')", path.join(BE, 'db.js')], { env: Object.assign({}, process.env, { LANEXAM_DB: db }) });
      const kid = signedInEnv({ unpushed: true, route: (m, u, b) => call(PK, m, u.replace(/^https:\/\/[^/]+/, ''), b) });
      kid.localStorage.setItem(key, JSON.stringify({ tutorLog: { a: { runs: 0, seg: 1, act: 5 } } })); kid.localStorage.setItem('chinese-review.sync_ts', '0');
      const sync = () => { kid.CS._test.pull((err, newer) => { if (newer) kid.CS._test.safeReload(); }); kid.CS._test.push(() => {}); kid.CS._test.push(() => {}); return JSON.parse(kid.localStorage.getItem(key)).tutorLog; };
      const cls = ['a', 'b'].map((id) => ({ id, date: '2026-12-01', title: '課' + id, segs: [1, 2], qs: [] }));
      const todo = (L) => R.tutorTodoLines(L, cls, '2026-12-13', new Set()).join(' ');
      const press = (skip) => call(PP, 'POST', '/api/tutor-skip?owner=kid@example.com', JSON.stringify({ id: 'b', skip })).status;
      ok(/課a[\s\S]*課b/.test(todo(sync())), '兩帳號實走：按之前兩堂都列在還沒做完');
      const p1 = press(true), L1 = sync();
      ok(p1 === 200 && L1.b && L1.b.skip === 1 && L1.a.seg === 1 && !/課b/.test(todo(L1)), '兩帳號實走：家長按下、孩子同步後那堂不再列，原本進度還在（' + p1 + JSON.stringify(L1) + '）');
      const p2 = press(false), L2 = sync();
      ok(p2 === 200 && L2.b && !L2.b.skip && /課b/.test(todo(L2)), '兩帳號實走：家長按恢復、孩子同步後又列回來（' + p2 + JSON.stringify(L2) + '）');
    } finally { srv.forEach((x) => x.kill()); fs.rmSync(dir, { recursive: true, force: true }); }
  }
}

console.log(fail ? `\n✗ ${fail} 項失敗` : '\n全部通過');
process.exit(fail ? 1 : 0);

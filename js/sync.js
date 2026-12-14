/* K12學霸養成 cloud sync — Google Identity Services + progress sync API.
 * 比照 LanExamMock/poker 同一套後端（app=chinese），跨裝置同步 localStorage 進度。 */
(function () {
  var CLIENT_ID = "481860179039-gb37qsdogd4vgnn2g5umh73jen02avj4.apps.googleusercontent.com";
  var API_BASE = "https://claudebot500.tailfcf67f.ts.net";

  if (!CLIENT_ID || !API_BASE || typeof window === "undefined") return;

  // App 內建瀏覽器（LINE/Telegram/FB 等 webview）偵測：Google 封鎖 webview 內的 OAuth，
  // GSI 元件就算載得進來，點登入也只會開出一片空白的 accounts.google.com（2026-08-15 Tony 實測）。
  // 這類環境直接給「改用外部瀏覽器」指引，不讓使用者踩進死路。
  // 判斷交給共用的 js/inapp-escape.js（<head> 第一個 script；開站自動跳外部瀏覽器、清參數也是它做），站內不自己認 UA（shared.md §26）
  var IN_WEBVIEW = !!(window.InAppEscape && InAppEscape.inApp);

  var WEBVIEW_MSG = "這個 App 的內建瀏覽器不能用 Google 登入，請按「複製網址」，貼到 Safari／Chrome 開啟後再登入，就能同步進度。";
  var GIS_RETRY_MSG = "連不上 Google 登入元件（accounts.google.com 沒有回應），可能是網路不穩、擋廣告套件或內容過濾在擋。要再試一次嗎？";

  // UIDialog 可能因混版快取（舊 HTML 沒載 dialog.js + 新 sync.js）不存在——退回原生框保底
  function dlgAlert(msg) { if (window.UIDialog) UIDialog.alert(msg); else alert(msg); }
  function dlgConfirm(msg, ok) { if (window.UIDialog) UIDialog.confirm(msg, ok); else if (confirm(msg)) ok(); }

  var TOKEN_KEY = "sync.token";
  // 長效 session（2026-08-22 Tony 回報「不要一直要求登入」）：Google ID token 只有 1 小時，
  // 又存在 sessionStorage，關掉分頁就沒了 → 手機幾乎每次開站都要重登（還被強制登入守門擋住）。
  // 改成登入後打 POST /api/session 換一顆後端簽的 30 天 token 存 localStorage，每次開頁再換新
  // （滾動續期，只要 30 天內有用過就不會過期）。後端 2026-08-12 就有這支，之前只有 seatsrooms 在用。
  // ⚠️ 這兩個 key 不能用 PREFIX 開頭：gatherKeys() 會把 PREFIX 開頭的 key 整包推上雲端，
  //    再同步到別台裝置 —— token 會跟著跑到別人的瀏覽器。
  var SESS_KEY = "sync.sess";
  var PROFILE_KEY = "sync.profile";
  // 這台裝置上的本機進度是「誰的」（2026-08-27 codex 體檢）。
  // 沒有這個標記時，共用裝置上 A 登出、B 登入，B 的第一次 push 會把 A 留在本機的進度
  // 整包推上 B 的雲端 —— 既蓋掉 B 的資料，也把 A 的學習紀錄洩漏給 B。
  // ⚠️ 同樣不可用 PREFIX 開頭，否則會被 gatherKeys() 推上雲端。
  var OWNER_KEY = "sync.owner";
  var PREFIX = "chinese-review";        // 同步所有這個前綴的 key（目前只有 chinese-review-v1）
  var SYNC_TS_KEY = "chinese-review.sync_ts";
  var PUSH_INTERVAL_MS = 60000;
  var lastPushedHash = null;

  function ls(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function ss(k) { try { return sessionStorage.getItem(k) || ""; } catch (e) { return ""; } }
  // 長效 token 優先；剛登入還沒換到手時才用 sessionStorage 裡的 Google ID token
  function token() { return ls(SESS_KEY) || ss(TOKEN_KEY); }
  function setToken(t) { try { sessionStorage.setItem(TOKEN_KEY, t); } catch (e) {} }
  function setSess(t) {
    try { localStorage.setItem(SESS_KEY, t); sessionStorage.removeItem(TOKEN_KEY); } catch (e) {}
  }
  function clearToken() {
    try { sessionStorage.removeItem(TOKEN_KEY); } catch (e) {}
    try { localStorage.removeItem(SESS_KEY); localStorage.removeItem(PROFILE_KEY); } catch (e) {}
  }

  function b64Payload(seg) {
    try { return JSON.parse(atob(seg.replace(/-/g, "+").replace(/_/g, "/"))); }
    catch (e) { return null; }
  }
  function jwtPayload(t) { return t ? b64Payload(String(t).split(".")[1] || "") : null; }
  function profile() { try { return JSON.parse(ls(PROFILE_KEY) || "null"); } catch (e) { return null; } }
  // 回傳 {email, given_name/name（顯示用）, exp 秒}；兩種 token 格式都吃：
  // sess.<payload>.<sig>（後端 HMAC，payload {e:email, s:sub, x:到期毫秒}）與 Google ID token（JWT）
  function signedIn() {
    var t = token();
    if (!t) return null;
    if (t.indexOf("sess.") === 0) {
      var s = b64Payload(t.split(".")[1] || "");
      if (!s || !s.e || !(s.x > Date.now())) return null;
      var pr = profile() || {};
      return { email: s.e, sub: s.s, exp: Math.floor(s.x / 1000), name: pr.name, given_name: pr.given_name };
    }
    var p = jwtPayload(t);
    return p && p.exp * 1000 > Date.now() ? p : null;
  }

  function gatherKeys() {
    var out = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(PREFIX) === 0 && k !== SYNC_TS_KEY) {
          out[k] = localStorage.getItem(k);
        }
      }
    } catch (e) {}
    return out;
  }
  function blobHash(obj) {
    var s = JSON.stringify(obj), h = 0;
    for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; }
    return h + ":" + s.length;
  }

  // 只有雲端資料跟本機真的不同才需要重載（2026-08-28 Tony 回報「做練習到一半跳回主頁」）：
  // 手機把分頁凍結／切走時，PUT 已經寫進雲端、回應卻沒收到，本機 sync_ts 於是落後雲端。
  // 回到分頁時 pull 看到「雲端比較新」就 location.reload()，但內容其實一模一樣，
  // 等於白白把做到一半的測驗中斷（quiz 只存在記憶體，重載就回到首頁）。
  function sameAsLocal(blob) {
    if (!blob) return false;
    var local = gatherKeys(), k;
    for (k in blob) {
      if (!Object.prototype.hasOwnProperty.call(blob, k)) continue;
      if (k.indexOf(PREFIX) !== 0) continue;
      if (local[k] !== blob[k]) return false;
    }
    for (k in local) {
      if (!Object.prototype.hasOwnProperty.call(local, k)) continue;
      if (local[k] !== blob[k]) return false;
    }
    return true;
  }
  // 真的有新資料要套用時，也不在「做到一半」的畫面重載，等使用者離開那一頁再更新。
  // 2026-09-04 Tony 回報「吳敏男複習做到一半會閃退」＝就是這裡：補習複習／課文帶讀／
  // 概念卡／整卷作答的進度都只存在記憶體，reload 就回到首頁，看起來像 App 閃退。
  // 一律把「進行中的學習畫面」都列進來，不要只保護測驗類。
  var ACTIVE_VIEWS = ["view-quiz", "view-write", "view-flash", "view-drill", "view-review",
    "view-read", "view-lesson", "view-concept", "view-exam", "view-lit",
    "view-tutor", "view-tutorcal"];
  var reloadTimer = null;
  // 從雲端拉下來、但還沒寫進本機的資料（2026-09-14 codex 體檢）。
  // 以前是「先寫 localStorage，再想辦法重載」——中間只要記憶體裡的舊 state 被存回去
  // （pagehide／visibilitychange 都會 save()），剛拉下來的雲端進度就整包被蓋掉，
  // 而同步時間戳已經前進，下一輪不會再拉，等於資料真的不見。
  // 改成：資料先擺在記憶體，等到真的要 location.reload() 的前一刻才寫，寫完立刻重載。
  var pendingBlob = null;
  function stashBlob(blob, ts) { pendingBlob = { blob: blob, ts: ts || 0 }; }
  /* 上一次成功推上雲端時，伺服器收到的 key 清單。套用雲端資料要刪掉本機多出來的項目時，
     只能刪這份清單裡有、而雲端這次沒有的——那才真的是「別台把它刪掉了」。
     只比對「本機有、雲端沒有」會誤刪剛做完、還沒上傳的進度
     （2026-09-14 Tony 回報 LanExamMock 的每日任務不見，同一個原因）。
     ⚠️ key 名稱不可用 PREFIX 開頭，否則會被 gatherKeys() 推上雲端。 */
  var PUSHED_KEYS = "sync.pushed.chinese";
  var PUSHED_HASH = "sync.pushedhash.chinese";
  function setPushedKeys(keys, hash) {
    try {
      localStorage.setItem(PUSHED_KEYS, JSON.stringify(keys));
      if (hash !== undefined) localStorage.setItem(PUSHED_HASH, String(hash));
    } catch (e) {}
  }
  function pushedKeys() {
    try {
      var v = JSON.parse(localStorage.getItem(PUSHED_KEYS) || "null");
      return Array.isArray(v) ? v : null;
    } catch (e) { return null; }
  }
  function pushedHash() {
    try { return localStorage.getItem(PUSHED_HASH); } catch (e) { return null; }
  }
  function freezeLocalWrites() { try { window.SYNC_FROZEN = true; } catch (e) {} }
  function unfreezeLocalWrites() { try { window.SYNC_FROZEN = false; } catch (e) {} }
  // 回傳 false = 沒寫成功，這時候不可以動同步時間戳，否則本機停在舊資料卻以為已經更新
  /* 補習總測驗的首次成績不可被同步蓋掉（2026-12-07）。進度是整包覆蓋，兩台各做過就只剩一邊；
     兩邊都有首次成績留較早的那筆；做到一半的作答、讀到哪、最佳成績也補齊。
     winner／other 都是 chinese-review-v1 的 JSON 字串，回傳併好的字串（沒東西要補就原樣回傳）。 */
  var MAIN_KEY = "chinese-review-v1";
  function mergeTutor(winner, other) {
    var w, o;
    try { w = JSON.parse(winner); o = JSON.parse(other); } catch (e) { return winner; }
    if (!w || !o || !o.tutorLog) return winner;
    var L = w.tutorLog || {}, changed = false;
    Object.keys(o.tutorLog).forEach(function (id) {
      var a = L[id], b = o.tutorLog[id];
      if (!b) return;
      if (!a) { L[id] = b; changed = true; return; }
      if (b.first && (!a.first || (b.first.at || 0) < (a.first.at || 0))) {
        // 勝出的那份有更早、沒留首次資料的舊測驗：不可拿後來的成績冒充首次
        if (a.first || !a.runs) {
          a.first = b.first; changed = true;
          if (!a.runs) {
            a.runs = b.runs; a.best = b.best; a.last = b.last; a.total = b.total; a.ts = b.ts; a.at = b.at;
            a.read = a.read || b.read; a.seg = Math.max(a.seg || 0, b.seg || 0);
            delete a.cur;
          }
        }
      }
      // 讀到哪、最後一次碰是什麼時候、最佳成績：取較多／較新的
      ["seg", "pos", "act"].forEach(function (f) { if ((b[f] || 0) > (a[f] || 0)) { a[f] = b[f]; changed = true; } });
      if (b.read && !a.read) { a.read = true; changed = true; }
      // 家長標「這堂不用補」：較晚標的那台為準（skipAt），取消也是一次標記（12/13 夜檢）
      if ((b.skipAt || 0) > (a.skipAt || 0)) { a.skip = b.skip; a.skipAt = b.skipAt; changed = true; }
      if (b.runs && a.runs && b.total === a.total) {
        if (b.best > a.best) { a.best = b.best; changed = true; }
        if (b.runs > a.runs) { a.runs = b.runs; changed = true; }
        if ((b.at || 0) > (a.at || 0)) { a.last = b.last; a.ts = b.ts; a.at = b.at; changed = true; }
      }
      if (b.cur && !a.runs && !b.runs) {
        if (!a.cur) { a.cur = b.cur; changed = true; }
        else {
          // 兩台各做一半：先開始的那份答案優先，另一份只補它沒答的
          var bFirst = (b.cur.at || 0) < (a.cur.at || 0);
          Object.keys(b.cur.a || {}).forEach(function (q) {
            if (a.cur.o.indexOf(q) < 0) return;
            if (a.cur.a[q] === undefined || (bFirst && a.cur.a[q] !== b.cur.a[q])) {
              a.cur.a[q] = b.cur.a[q]; changed = true;
            }
          });
        }
      }
    });
    if (!changed) return winner;
    w.tutorLog = L;
    return JSON.stringify(w);
  }
  /* 兩台都有新進度時，不再整包取一邊（2026-12-08 每晚檢視：錯題本與練習紀錄會被蓋掉）。
     - 錯題本：一題一題比，最後動過的那台為準（upd）；手動刪除留下時間（wrongDel），別台的舊資料不會讓它復活
     - 次數、分鐘：以「這台上次看到的雲端版本」當底，雲端現值＋這台之後多做的，不會少算也不會重複算
     - 逐題紀錄：兩邊聯集，依時間排
     其餘欄位（設定、刷題位置…）照勝出的那份。有一台按過「清除所有紀錄」（resetAt 不同）就不併，免得清掉的又回來。 */
  var BASE_KEY = "sync.base.chinese", TRY_KEY = "sync.try.chinese";   // 不可用 PREFIX 開頭，否則會被推上雲端
  var COUNTERS = { gen: 30, tlog: 61, chk: 30, dwell: 30, stats: 0, tutorDueLog: 30 };   // 欄位：保留幾天（0＝不是按天）
  var MERGED = ["tutorLog", "wrong", "wrongDel", "tutorDue", "answers", "wlog", "daily", "review", "units", "lit",
    "leitner", "writingLog", "eduLog"].concat(Object.keys(COUNTERS));
  var DEL_KEEP = 180 * 86400000;
  function isObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
  function parse(x) { try { return JSON.parse(x); } catch (e) { return null; } }
  function strHash(x) { return blobHash([x]); }
  function saveBase(ts, main) {
    var st = main ? parse(main) : null, keep = { tutorDue: st && st.tutorDue };
    try {
      if (!st) { localStorage.removeItem(BASE_KEY); return; }
      Object.keys(COUNTERS).forEach(function (k) { keep[k] = st[k]; });
      localStorage.setItem(BASE_KEY, JSON.stringify({ ts: ts, s: keep }, function (k, v) { return Array.isArray(v) ? undefined : v; }));
    } catch (e) { try { localStorage.removeItem(BASE_KEY); } catch (e2) {} }
  }
  function loadBase(cloudStr) {
    try {
      // 上次 PUT 其實寫進去了、只是回應沒收到：雲端現值就是這台送的那份，拿它當底
      if (localStorage.getItem(TRY_KEY) === strHash(cloudStr)) return parse(cloudStr);
      var b = parse(localStorage.getItem(BASE_KEY) || "null");
      return b && b.ts === syncTs() ? b.s : null;
    } catch (e) { return null; }
  }
  function has(list, x) { var k = JSON.stringify(x); return list.some(function (y) { return JSON.stringify(y) === k; }); }
  // c 雲端、l 本機、b 底（hasBase=false＝不知道底，取大的，寧可少算不重複算）
  function merge3(c, l, b, hasBase) {
    if (c === undefined) return l;
    if (l === undefined) return c;
    if (typeof c === "number" && typeof l === "number") return hasBase ? c + Math.max(0, l - (b || 0)) : Math.max(c, l);
    if (Array.isArray(c) && Array.isArray(l)) return c.concat(l.filter(function (x) { return !has(c, x); })).slice(0, Math.max(200, c.length));
    if (!isObj(c) || !isObj(l)) return c;
    var out = {};
    Object.keys(c).concat(Object.keys(l)).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(out, k)) out[k] = merge3(c[k], l[k], isObj(b) ? b[k] : undefined, hasBase);
    });
    return out;
  }
  function lastDays(map, n) {
    var ks = Object.keys(map).sort();
    while (n && ks.length > n) delete map[ks.shift()];
    return map;
  }
  function unionBy(a, b, better) {
    var out = Object.assign({}, a || {});
    Object.keys(b || {}).forEach(function (k) { if (!out[k] || (b[k] && better(b[k], out[k]))) out[k] = b[k]; });
    return out;
  }
  function wrongAt(w) { return w.upd || w.lastWrong || w.added || 0; }
  function mergeWrong(win, oth) {
    var now = Date.now(), del = unionBy(win.wrongDel, oth.wrongDel, function (x, y) { return x > y; });
    Object.keys(del).forEach(function (k) { if (now - del[k] > DEL_KEEP) delete del[k]; });
    var at = {}, list = [];
    (win.wrong || []).concat(oth.wrong || []).forEach(function (w) {
      if (!w) return;
      var k = w.t + ":" + w.id, i = at[k];
      if (del[k] && del[k] >= wrongAt(w)) return;
      if (i === undefined) { at[k] = list.length; list.push(w); return; }
      var n = Math.max(list[i].n || 0, w.n || 0), wr = list[i].wr || w.wr;
      if (wrongAt(w) > wrongAt(list[i])) list[i] = w;
      if ((list[i].n || 0) !== n) list[i].n = n;
      if (wr && !list[i].wr) list[i].wr = wr;
    });
    return { wrong: list, wrongDel: Object.keys(del).length ? del : undefined };
  }
  // 逐題紀錄：同一天只會往後加。雲端在前、這台多做的接在後面，別台的就永遠是它的開頭，不會重複接
  function mergeWlog(c, l) {
    var out = {}, sig = function (x) { return JSON.stringify([x.a, x.e, x.ok]); };
    Object.keys(Object.assign({}, c, l)).forEach(function (d) {
      var a = (c || {})[d] || [], b = (l || {})[d] || [], i = 0;
      while (i < a.length && i < b.length && sig(a[i]) === sig(b[i])) i++;
      out[d] = a.length >= 400 ? a : a.map(function (x, j) { return j < i && b[j].g && !x.g ? b[j] : x; }).concat(b.slice(i)).slice(-400);
    });
    return lastDays(out, 60);
  }
  function mergeList(win, oth, key, max) {
    var seen = {}, out = [];
    (win || []).concat(oth || []).forEach(function (x) { if (x && !seen[key(x)]) { seen[key(x)] = 1; out.push(x); } });
    if (out.length === (win || []).length) return win;
    return out.sort(function (x, y) { return (x.ts || 0) - (y.ts || 0); }).slice(-max);
  }
  function mergeState(cloudStr, mineStr, cloudWins) {
    var winner = cloudWins ? cloudStr : mineStr, other = cloudWins ? mineStr : cloudStr;
    var c = parse(cloudStr), l = parse(mineStr);
    if (!isObj(c) || !isObj(l) || (c.resetAt || 0) !== (l.resetAt || 0)) return winner;
    var mixed = mergeTutor(winner, other);
    if (!syncTs()) return mixed;          // 這台第一次登入：照舊讓雲端進來，只補補習成績
    var base = loadBase(cloudStr), out = parse(mixed), win = cloudWins ? c : l, oth = cloudWins ? l : c;
    var later = function (f) { return function (x, y) { return (x[f] || 0) > (y[f] || 0); }; };
    var put = function (k, v) { if (v !== undefined && JSON.stringify(v) !== JSON.stringify(out[k])) { out[k] = v; changed = true; } };
    var changed = false, both = function (k) { return c[k] || l[k]; };
    if (both("wrong") || both("wrongDel")) { var mw = mergeWrong(win, oth); put("wrong", mw.wrong); put("wrongDel", mw.wrongDel); }
    Object.keys(COUNTERS).forEach(function (k) {
      if (both(k)) put(k, lastDays(merge3(c[k] || {}, l[k] || {}, base && base[k], !!base), COUNTERS[k]));
    });
    if (both("tutorDue")) {
      var td = unionBy(c.tutorDue, l.tutorDue, function (x, y) { return x.d > y.d; });
      Object.keys(td).forEach(function (k) {
        var x = (c.tutorDue || {})[k], y = (l.tutorDue || {})[k], z = ((base || {}).tutorDue || {})[k];
        if (x && y && x.d === y.d) td[k] = { d: x.d, n: merge3(x.n, y.n, z && z.d === x.d ? z.n : 0, !!base) };
      });
      put("tutorDue", td);
    }
    if (both("answers")) put("answers", mergeList(win.answers, oth.answers, function (a) { return a.ts + ":" + a.t + ":" + (a.id || ""); }, 800));
    if (both("review")) put("review", mergeList(win.review, oth.review, function (a) { return (a.ts || a.date) + ":" + (a.subj || ""); }, 30));
    if (both("wlog")) put("wlog", mergeWlog(c.wlog || {}, l.wlog || {}));
    if (both("daily")) put("daily", unionBy(win.daily, oth.daily, function (x, y) {
      return x.done ? !y.done : !y.done && (x.refs || []).length > (y.refs || []).length;
    }));
    if (both("leitner")) put("leitner", unionBy(win.leitner, oth.leitner, function (x, y) { return (x.due || "") > (y.due || ""); }));
    ["units", "lit", "writingLog", "eduLog"].forEach(function (k) { if (both(k)) put(k, unionBy(win[k], oth[k], later("ts"))); });
    return changed ? JSON.stringify(out) : mixed;
  }
  function commitPending() {
    var p = pendingBlob; pendingBlob = null;
    if (!p || !p.blob) return true;
    freezeLocalWrites();
    try {
      // 先刪掉「本機有、雲端沒有」的 key：只做 setItem 的話，在別台清掉的紀錄
      // 會被這台的殘留資料在下一次 push 整包推回去復活（2026-09-14 gemini 體檢）
      var known = pushedKeys();
      if (known) {
        known.forEach(function (k0) {
          if (!k0 || k0 === SYNC_TS_KEY) return;
          if (Object.prototype.hasOwnProperty.call(p.blob, k0)) return;
          if (localStorage.getItem(k0) === null) return;
          localStorage.removeItem(k0);
        });
      }
      Object.keys(p.blob).forEach(function (k) {
        if (k.indexOf(PREFIX) !== 0) return;
        var mine = k === MAIN_KEY ? localStorage.getItem(k) : null;
        localStorage.setItem(k, mine ? mergeState(p.blob[k], mine, true) : p.blob[k]);
      });
    } catch (e) {
      unfreezeLocalWrites();
      setStatus("⚠️ 雲端進度存不進這台裝置");
      return false;
    }
    setSyncTs(p.ts, p.blob[MAIN_KEY]);
    return true;
  }
  function busyNow() {
    try {
      for (var i = 0; i < ACTIVE_VIEWS.length; i++) {
        var el = document.getElementById(ACTIVE_VIEWS[i]);
        if (el && !el.classList.contains("hidden")) return true;
      }
    } catch (e) {}
    return false;
  }
  /* 真正套用的那一刻才決定怎麼做（2026-09-14 第二次修正，與 LanExamMock v48 同一套）。
     背景：延後重載期間使用者往往又做了十幾題。直接套用幾分鐘前收下的快照，
     會把那段期間的進度整批洗掉。規則：
       1. 先重抓一次最新的雲端資料，不用舊快照；
       2. 本機若有「還沒上傳的新進度」，以本機為準：只對齊版本，下一輪 push 送上去，不覆蓋；
       3. 只有本機沒有新進度時，才套用雲端並重載。 */
  function localHasUnpushed() {
    var cur = blobHash(gatherKeys());
    if (lastPushedHash !== null) return cur !== lastPushedHash;   // 這個分頁推過，最準
    var ph = pushedHash();
    if (ph) return cur !== ph;                 // 這台裝置推過（跨分頁／重載後）
    // 沒有任何上傳紀錄可比對：
    //   從來沒同步過（新裝置第一次登入）→ 讓雲端資料進來，這正是換裝置要的
    //   同步過卻沒有上傳紀錄（舊版留下的狀態）→ 保守起見以本機為準，先把它推上去
    if (!syncTs()) return false;
    return true;
  }
  function applyNow() {
    api("GET", null, function (err, res) {
      if (err || !res || !res.blob) { pendingBlob = null; return; }
      var ts = res.updatedAt || 0;
      if (sameAsLocal(res.blob)) { setSyncTs(ts, res.blob[MAIN_KEY]); pendingBlob = null; return; }
      if (localHasUnpushed()) {
        if (window.APP_SAVE) window.APP_SAVE();   // 還在記憶體裡的（計時）先落地，等一下會拿併好的換掉
        var mineNow = localStorage.getItem(MAIN_KEY);
        if (mineNow && res.blob[MAIN_KEY]) {
          var mixed = mergeState(res.blob[MAIN_KEY], mineNow, false);
          if (mixed !== mineNow) {
            try {
              localStorage.setItem(MAIN_KEY, mixed);
              if (window.APP_ABSORB) window.APP_ABSORB(JSON.parse(mixed), MERGED);
            } catch (e) {}
          }
        }
        setSyncTs(ts, res.blob[MAIN_KEY]);
        pendingBlob = null;
        lastPushedHash = null;      // 強制下一輪真的推一次，把本機進度送上去
        return;
      }
      stashBlob(res.blob, ts);
      if (commitPending()) location.reload();
    });
  }
  function safeReload() {
    if (!busyNow()) { applyNow(); return; }
    if (reloadTimer) return;
    setStatus("雲端有新進度，離開這頁後更新");
    reloadTimer = setInterval(function () {
      if (busyNow()) return;
      clearInterval(reloadTimer); reloadTimer = null;
      applyNow();
    }, 3000);
  }

  function api(method, body, cb) { req(method, "/api/progress?level=main&app=chinese", body, cb); }
  // 帶條件的整包寫入：baseUpdatedAt = 本機上次看到的雲端版本。
  // 後端（claude-shared/projects/LanExamMock/backend/server.js，2026-08-27）比對不符回 409，
  // 並把雲端現值帶回來；舊後端不認這個參數也只會照舊寫入，行為與先前相同。
  function putProgress(body, cb) {
    req("PUT", "/api/progress?level=main&app=chinese&baseUpdatedAt=" + encodeURIComponent(String(syncTs())), body, cb);
  }

  function req(method, path, body, cb) {
    var xhr = new XMLHttpRequest();
    xhr.open(method, API_BASE + path);
    xhr.setRequestHeader("Authorization", "Bearer " + token());
    if (body) xhr.setRequestHeader("Content-Type", "application/json");
    xhr.onload = function () {
      if (xhr.status === 401) { clearToken(); renderUi(); cb("auth"); return; }
      if (xhr.status === 409) {
        // 條件更新被擋下：把後端回傳的雲端現值一起交給呼叫端合併
        var conflict = null;
        try { conflict = JSON.parse(xhr.responseText); } catch (e) {}
        cb("conflict", conflict);
        return;
      }
      if (xhr.status < 200 || xhr.status >= 300) { cb("http " + xhr.status); return; }
      var data = null;
      try { data = JSON.parse(xhr.responseText); } catch (e) {}
      cb(null, data);
    };
    xhr.onerror = function () { cb("network"); };
    xhr.send(body ? JSON.stringify(body) : null);
  }

  // 拿現有 token（Google ID token 或還沒過期的 sess）換一顆新的 30 天 token。
  // 登入當下呼叫一次，之後每次開頁再呼叫一次 → 只要 30 天內開過站就永遠不用重登。
  function refreshSession(done) {
    if (!token()) { if (done) done("no token"); return; }
    req("POST", "/api/session", {}, function (err, res) {
      if (!err && res && res.token) { setSess(res.token); renderUi(); }
      if (done) done(err || null);
    });
  }

  function syncTs() {
    try { return parseInt(localStorage.getItem(SYNC_TS_KEY) || "0", 10) || 0; } catch (e) { return 0; }
  }
  function dataOwner() { return ls(OWNER_KEY); }
  function setDataOwner(email) { try { localStorage.setItem(OWNER_KEY, String(email || "")); } catch (e) {} }
  // 換帳號時把上一個人的本機進度清掉，並把同步基準歸零（下一次 pull 才會整包拉新帳號的資料）
  function wipeLocalProgress() {
    try {
      var kill = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(PREFIX) === 0) kill.push(k);
      }
      kill.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) {}
    try { localStorage.removeItem(SYNC_TS_KEY); } catch (e) {}
    lastPushedHash = null;
  }
  // main＝那個版本的雲端內容，下次兩台都有新進度時拿來當底（算這台多做了多少）
  function setSyncTs(ts, main) {
    saveBase(ts, main);
    try { localStorage.setItem(SYNC_TS_KEY, String(ts)); } catch (e) {}
  }

  function pull(done) {
    api("GET", null, function (err, res) {
      if (err || !res || !res.blob) { if (done) done(err); return; }
      var serverTs = res.updatedAt || 0;
      if (serverTs > syncTs()) {
        if (sameAsLocal(res.blob)) { setSyncTs(serverTs, res.blob[MAIN_KEY]); if (done) done(null, false); return; }
        stashBlob(res.blob, serverTs);
        if (done) done(null, true);   // 呼叫端會呼叫 safeReload()，那時候才真的寫進本機
        return;
      }
      if (done) done(null, false);
    });
  }

  function push(done) {
    // ⚠️ 不要因為「還欠一次套用」就完全不推（2026-09-14 修，LanExamMock 踩過）：
    //    使用者可能連續練習半小時，那段期間完全沒有備份，反而更危險。
    //    真正的保護是下面的 GET 檢查與 PUT 的條件更新（baseUpdatedAt）。
    var data = gatherKeys();
    var h = blobHash(data);
    if (h === lastPushedHash) { if (done) done(null, false); return; }
    // 防蓋舊（2026-08-08）：背景舊分頁的定時 push 會把另一台裝置的新進度整包蓋掉。
    // 推送前先看雲端時間戳：比本機 sync_ts 新代表別台寫過 → 改成套用雲端資料並重載，不推。
    api("GET", null, function (gerr, gres) {
      // 這支 GET 是保護機制。它失敗時代表「雲端現在是什麼狀態」是未知的，
      // 這時候硬推整包等於盲蓋（2026-08-27 codex 體檢）—— 直接放棄這一輪，下一輪再試。
      if (gerr) { if (done) done(gerr); return; }
      if (gres && (gres.updatedAt || 0) > syncTs() && sameAsLocal(gres.blob)) {
        // 內容相同（多半是上一次 PUT 的回應沒收到）：對齊版本就好，不必重載，也不必再推一次
        setSyncTs(gres.updatedAt, gres.blob[MAIN_KEY]);
        lastPushedHash = h;
        if (done) done(null, false);
        return;
      }
      if (gres && (gres.updatedAt || 0) > syncTs()) {
        if (gres.blob) {
          stashBlob(gres.blob, gres.updatedAt);
          safeReload();
          return;
        }
        // 雲端比較新但沒有回 blob：硬推只會被 409 擋下來，而 409 也沒有 blob 可套用 → 這一輪收手
        if (done) done(null, false);
        return;
      }
      // 條件更新：把「我看到的雲端版本」一起送上去，後端比對不符就回 409（不會蓋掉別台的新資料）。
      // 兩台同時按下送出時，GET 的檢查會有時間差，這一層才是真正的保險。
      try { localStorage.setItem(TRY_KEY, strHash(data[MAIN_KEY])); } catch (e) {}
      putProgress(data, function (err, res) {
        if (err === "conflict") {
          // 雲端在這幾百毫秒內被別台寫過：套用雲端資料重載，本機這輪的變更由重載後的畫面接手
          if (res && res.blob) {
            // ⚠️ 一定要「先比對再寫入」：舊版先把雲端資料寫進 localStorage 才呼叫 sameAsLocal()，
            //    那當然永遠相等 → 直接 return、不重載，畫面與記憶體留著舊 state，
            //    下一輪 push 又把舊資料推上去蓋掉別台的新進度（2026-09-14 codex 體檢）
            if (sameAsLocal(res.blob)) { setSyncTs(res.updatedAt || 0, res.blob[MAIN_KEY]); if (done) done(null, false); return; }
            stashBlob(res.blob, res.updatedAt || 0);
            safeReload();
            return;
          }
          if (done) done("conflict");
          return;
        }
        if (err) {
          // 以前這裡整個靜音：進度推不上去（413 太大、網路不通）畫面上什麼都不會顯示，
          // 使用者以為有同步，換台裝置才發現沒有（2026-09-14 codex 體檢）
          setStatus(err === "http 413" ? "⚠️ 進度太大，雲端存不下（請回報）" : "⚠️ 同步失敗，稍後再試");
          if (done) done(err);
          return;
        }
        lastPushedHash = h;
        setPushedKeys(Object.keys(data), h);   // 記下伺服器這次收到哪些 key 與內容雜湊
        if (res && res.updatedAt) setSyncTs(res.updatedAt, data[MAIN_KEY]);
        setStatus("✓ 已同步");
        if (done) done(null, true);
      });
    });
  }

  /* ---------------- UI ---------------- */
  var ui = null, statusEl = null, statusTimer = null;

  function setStatus(msg) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(function () { statusEl.textContent = ""; }, 3000);
  }

  function renderUi() {
    if (!ui) return;
    var p = signedIn();
    if (p) {
      ui.innerHTML = "";
      var chip = document.createElement("button");
      chip.className = "chip sync-chip";
      chip.title = (p.email || "") + " — 點擊登出";
      chip.textContent = (p.given_name || p.name || "?").charAt(0).toUpperCase();
      chip.addEventListener("click", function () {
        dlgConfirm("登出雲端同步？（本機進度會保留在此裝置）", function () {
          clearToken(); lastPushedHash = null; renderUi();
        });
      });
      statusEl = document.createElement("span");
      statusEl.className = "sync-status";
      ui.appendChild(statusEl);
      ui.appendChild(chip);
    } else {
      ui.innerHTML = "";
      statusEl = null;
      if (IN_WEBVIEW) { renderInAppGuide(ui); return; }
      var wrap = document.createElement("div");
      wrap.className = "sync-login-wrap";
      var pill = document.createElement("button");
      pill.type = "button";
      pill.className = "chip sync-login";
      pill.textContent = "登入";
      pill.title = "Google 登入，跨裝置同步進度";
      // GSI 載入後，透明的官方按鈕會蓋在 pill 上接走點擊；
      // 沒載入（App 內建瀏覽器常擋 accounts.google.com）時 pill 仍可點，給指引
      pill.addEventListener("click", function () {
        if (!IN_WEBVIEW && window.google && google.accounts && google.accounts.id) {
          google.accounts.id.prompt();
        } else if (gisFailed) {
          dlgConfirm(GIS_RETRY_MSG, function () { gisFailed = false; gisAttempts = 0; loadGis(); });
        } else {
          dlgAlert("Google 登入元件還在載入，請稍候幾秒再點一次。");
        }
      });
      var slot = document.createElement("div");
      slot.className = "gsi-slot";
      // 空 slot 是蓋在 pill 上的透明層，會把點擊整個吃掉（2026-08-16 Tony 實測：
      // LINE webview 裡 GSI 不載入、slot 永遠是空的 → 登入鈕完全按不動）。
      // 預設關掉 pointer-events，等官方按鈕真的掛上去才打開；webview 乾脆不掛 slot。
      slot.style.pointerEvents = "none";
      wrap.appendChild(pill);
      if (!IN_WEBVIEW) wrap.appendChild(slot);
      ui.appendChild(wrap);
      // webview 裡不掛官方按鈕：它會蓋在 pill 上把點擊帶進空白登入頁
      if (!IN_WEBVIEW && window.google && google.accounts && google.accounts.id) {
        slot.style.pointerEvents = "";
        google.accounts.id.renderButton(slot, { type: "icon", shape: "circle", size: "large" });
      }
    }
  }

  // App 內建瀏覽器：不載入、不畫 Google 登入鈕，原位放一行指引＋「複製網址」（能跳的再加「用 Safari 開」）。
  // InAppEscape.copy／open 只能在點擊處理裡呼叫（開站自動跳是 inapp-escape.js 自己做的）。
  function renderInAppGuide(ui) {
    var tip = document.createElement("span");
    tip.className = "sync-status";
    tip.textContent = "App 內不能登入";
    tip.title = WEBVIEW_MSG;
    ui.appendChild(tip);
    var cp = document.createElement("button");
    cp.type = "button";
    cp.className = "chip sync-login";
    cp.textContent = "複製網址";
    cp.title = WEBVIEW_MSG;
    cp.addEventListener("click", function () {
      InAppEscape.copy(function (ok, url) {
        dlgAlert(ok ? "網址已複製，請貼到 Safari／Chrome 開啟後再登入。" : "自動複製失敗，請長按下面的網址複製，貼到 Safari／Chrome 開啟：\n" + url);
      });
    });
    ui.appendChild(cp);
    if (InAppEscape.canEscape) {
      var sf = document.createElement("button");
      sf.type = "button";
      sf.className = "chip sync-login";
      sf.textContent = "用 Safari 開";
      sf.addEventListener("click", function () {
        InAppEscape.open(function () { dlgAlert(WEBVIEW_MSG); });
      });
      ui.appendChild(sf);
    }
  }

  function onCredential(resp) {
    if (!resp || !resp.credential) return;
    var p = jwtPayload(resp.credential) || {};
    var email = String(p.email || "").toLowerCase();
    var owner = String(dataOwner() || "").toLowerCase();

    // 換帳號防護（2026-08-27 codex 體檢）：共用裝置上 A 登出、B 登入時，本機還留著 A 的進度。
    // 直接照舊 push 會把 A 的紀錄整包送上 B 的雲端 —— 蓋掉 B 的資料，也洩漏 A 的學習紀錄。
    // 因此偵測到不同帳號時先問過使用者，且無論選哪一邊都不會把舊帳號的資料推上新帳號。
    if (owner && email && owner !== email) {
      dlgConfirm(
        "這台裝置上目前存的是 " + owner + " 的練習紀錄。\n" +
        "要改用 " + email + " 登入嗎？這台裝置上的資料會換成 " + email + " 的雲端進度\n" +
        "（" + owner + " 的紀錄仍在他自己的雲端帳號裡，重新登入就看得到）。",
        function () {
          wipeLocalProgress();
          // 本機清掉了，但 app.js 記憶體裡還是上一個帳號的 state：
          // 不凍結的話，下一次 save() 就把 A 的紀錄寫回本機、再推上 B 的雲端（2026-09-14 codex 體檢）
          freezeLocalWrites();
          setDataOwner(email);
          finishSignIn(resp.credential, p, true);
        }
      );
      return;
    }
    if (email) setDataOwner(email);
    finishSignIn(resp.credential, p);
  }

  function finishSignIn(credential, p, forceReload) {
    setToken(credential);
    // sess token 裡只有 email，頭像字母要用的名字先留一份在本機
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify({
        email: p.email || "", name: p.name || "", given_name: p.given_name || "",
      }));
    } catch (e) {}
    renderUi();
    setStatus("同步中…");
    // 先換長效 token 再同步：換到手才算真的「登入一次就好」
    refreshSession(function () {
      pull(function (err, applied) {
        // 換帳號時就算新帳號雲端沒資料也要重載：記憶體裡的舊 state 必須整個丟掉
        if (applied || forceReload) { safeReload(); return; }
        push();
      });
    });
  }

  function initGis() {
    google.accounts.id.initialize({ client_id: CLIENT_ID, callback: onCredential, auto_select: true });
    renderUi();
  }

  /* gsi/client 載入改為自動重試（2026-08-23 poker 站教訓：Google 元件偶發載不進來時，
     只丟一句「換外部瀏覽器」會誤導真瀏覽器的使用者），最多 3 次、每次 8 秒 */
  var gisAttempts = 0, gisFailed = false;
  function loadGis() {
    gisAttempts++;
    var settled = false;
    var s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = function () { settled = true; gisFailed = false; initGis(); };
    s.onerror = function () { if (!settled) { settled = true; gisRetryOrFail(); } };
    setTimeout(function () {
      if (settled || (window.google && google.accounts && google.accounts.id)) return;
      settled = true;
      gisRetryOrFail();
    }, 8000);
    document.head.appendChild(s);
  }
  function gisRetryOrFail() {
    if (gisAttempts < 3) { loadGis(); return; }
    gisFailed = true;
  }

  function boot() {
    var controls = document.querySelector(".topbar-controls");
    if (!controls) return;
    ui = document.createElement("div");
    ui.className = "sync-ui";
    controls.appendChild(ui);
    renderUi(); // 先畫出登入鈕：GSI 被擋（App 內建瀏覽器）時入口也不能消失（2026-08-15 Tony 回報）

    if (!IN_WEBVIEW) loadGis();

    // ⚠️ 這一輪一定要先 pull 再 push，不可以只呼叫 push()。
    // push() 開頭有一道「本機沒變動就直接 return」的短路（h === lastPushedHash），
    // 短路時連那支查雲端的 GET 都不會發 —— 也就是「開著沒動的分頁永遠拉不到別台的新進度」。
    // 2026-08-30 Tony 回報：同一個帳號，手機做完今日練習（雲端 15:18 已寫入），
    // 旁邊開著的 iPad 一直顯示「今天還沒做」，就是卡在這裡（那台分頁是可見的，
    // 不會觸發 visibilitychange，於是唯一的更新機會被短路吃掉）。
    setInterval(function () {
      if (!signedIn()) return;
      if (document.visibilityState === "hidden") return;   // 背景分頁不必輪詢
      pull(function (err, applied) {
        if (applied) { safeReload(); return; }
        push();
      });
    }, PUSH_INTERVAL_MS);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden" && signedIn()) push();
      // 切回分頁時拉一次雲端（2026-08-08）：修「另一台做完、這台舊分頁看不到」——
      // 原本只有登入那一刻會 pull，掛在背景的分頁永遠不更新。
      if (document.visibilityState === "visible" && signedIn()) {
        pull(function (err, applied) { if (applied) safeReload(); });
      }
    });
    // iPad／桌機常常是「分頁一直可見、只是切走視窗」，那不會觸發 visibilitychange。
    // 回到視窗、或從上一頁按返回回到這頁（bfcache）時，也各拉一次。
    window.addEventListener("focus", function () {
      if (signedIn()) pull(function (err, applied) { if (applied) safeReload(); });
    });
    window.addEventListener("pageshow", function (e) {
      if (e.persisted && signedIn()) pull(function (err, applied) { if (applied) safeReload(); });
    });
    // 開頁時若已是登入狀態（30 天 sess token）：續期一次再拉雲端進度
    if (signedIn()) {
      // 這版之前登入的使用者本機沒有 owner 標記，補記一次；否則下次別人在這台登入時，
      // 換帳號防護會誤判成「這台本來就沒有人的資料」而照舊上傳（2026-08-27）。
      var me = (profile() || {}).email || "";
      if (me && !dataOwner()) setDataOwner(String(me).toLowerCase());
      refreshSession();
      pull(function (err, applied) { if (applied) safeReload(); });
    }
  }

  // 給家長儀表板用的最小介面（授權管理 grants API 走這裡拿 token）
  // 觸發 Google One Tap 登入提示（強制登入守門用，2026-08-09）
  function promptLogin() {
    try {
      if (window.google && google.accounts && google.accounts.id) google.accounts.id.prompt();
    } catch (e) {}
    var pill = document.querySelector(".sync-login-wrap, .sync-ui");
    if (pill) {
      pill.classList.add("sync-flash");
      setTimeout(function () { pill.classList.remove("sync-flash"); }, 2400);
    }
  }
  window.CloudSync = { signedIn: signedIn, token: token, apiBase: API_BASE, promptLogin: promptLogin };
  // 測試入口（test/sync-session.js）：同步的「先比對再寫入、寫完立刻重載」是資料會不會不見的關鍵，
  // 但 pull／push 都是模組內部函式，不開個門就測不到。正式頁面不會用到這個物件。
  window.CloudSync._test = {
    mergeState: mergeState, pull: pull, push: push, safeReload: safeReload, syncTs: syncTs,
    pending: function () { return pendingBlob; },
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

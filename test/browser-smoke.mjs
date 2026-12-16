/* 瀏覽器 smoke test（無 npm 依賴，用 CDP 直接驅動 chrome-headless-shell）
 *
 * 為什麼要有這支：test/test.js 只跑純函式，DOM 行為（手寫題、解析鎖、家長檢視）測不到。
 * 用法：node test/browser-smoke.mjs
 *   找不到 chrome-headless-shell 就跳過（exit 0），不會擋住一般的資料測試流程。
 *   需要 python3（起靜態 server）與 node ≥ 22（內建 WebSocket）。
 */
import { spawn } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { setTimeout as rawSleep } from 'node:timers/promises';
// 機器很忙（別條線在跑模擬器、WebKit）時固定秒數等不夠，每次斷在不同地方（2026-12-11 負載 11 實撞）：
// SMOKE_SLOW=2 node test/browser-smoke.mjs 把所有等待放慢兩倍
const SLOW = Math.max(1, Number(process.env.SMOKE_SLOW) || 1);
const sleep = (ms) => rawSleep(ms * SLOW);
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SHELL = process.env.CHROME_SHELL ||
  process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-linux64/chrome-headless-shell';

if (!existsSync(SHELL)) {
  // 找不到瀏覽器時預設跳過（exit 0），但要吼得夠大聲：這代表這一輪完全沒有前端覆蓋，
  // 不能讓人以為「測試都過了」（2026-08-27 codex 體檢 B 級）。
  // 需要把「沒跑到」當成失敗時（例如 CI），設 SMOKE_REQUIRED=1。
  console.log('');
  console.log('⚠️⚠️  跳過瀏覽器 smoke test —— 這一輪沒有任何前端流程被驗證  ⚠️⚠️');
  console.log('     找不到 ' + SHELL);
  console.log('     可用 CHROME_SHELL=<路徑> 指定，或 SMOKE_REQUIRED=1 讓缺瀏覽器直接算失敗');
  console.log('');
  process.exit(process.env.SMOKE_REQUIRED ? 1 : 0);
}

const fails = [];
function check(name, cond, extra = '') {
  console.log((cond ? '  ✓ ' : '  ✗ ') + name + (cond ? '' : ' — ' + extra));
  if (!cond) fails.push(name);
}

// 種一份 localStorage 狀態：n 題「手寫來源」的字形錯題
function seedWrong(ids) {
  return `(function(){
    var now = Date.now(), d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    var t = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    localStorage.setItem('chinese-review-v1', JSON.stringify({
      phon: 'zhuyin', grades: [1,2,3,4,5,6], stats: {}, streak: { last: '', days: 0 },
      leitner: {}, subject: 'chinese',
      wrong: ${JSON.stringify(ids)}.map(function (x) {
        return { t: 'chars', id: x, n: 1, ok: 0, wr: 1, added: now, lastWrong: now, due: t, box: 1 };
      })
    }));
  })();`;
}

// 假的 hanzi-writer：quiz() 把 onComplete 掛上 window，測試自行決定寫對／寫錯
const FAKE_WRITER = `
  window.__hw = {};
  window.HanziWriter = {
    create: function (el, ch, opt) {
      window.__hw.char = ch;
      el.innerHTML = '<svg data-fake="1"></svg>';
      return {
        quiz: function (o) { window.__hw.onComplete = o.onComplete; window.__hw.quizzes = (window.__hw.quizzes || 0) + 1; },
        cancelQuiz: function () {},
        animateCharacter: function (o) { if (o && o.onComplete) setTimeout(o.onComplete, 10); }
      };
    }
  };
`;

// 指定的埠被別的程式佔著（2026-12-11：別條線的預覽伺服器常駐 8763），頁面會載到別人的站、app 起不來。
// 先試著 listen，被佔就往後找空的
async function freePort(p) {
  const net = await import('node:net');
  for (let q = p; q < p + 200; q++) {
    const ok = await new Promise((r) => { const sv = net.createServer().once('error', () => r(false)).once('listening', () => sv.close(() => r(true))).listen(q, '127.0.0.1'); });
    if (ok) return q;
  }
  throw new Error('找不到空的埠（從 ' + p + ' 起）');
}
async function session(port, cdpPort, { blockWriter, seed }, run) {
  port = await freePort(port); cdpPort = await freePort(cdpPort);
  const server = spawn('python3', ['-m', 'http.server', String(port)], { cwd: ROOT, stdio: 'ignore' });
  const chrome = spawn(SHELL, [`--remote-debugging-port=${cdpPort}`, '--no-sandbox', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
  try {
    // 完整版 chromium（--headless=new）冷啟動常超過 1.5 秒，等到除錯埠開了再連（最多 15 秒）
    let list = null;
    for (let t = 0; t < 30 && !list; t++) {
      await sleep(500);
      try { list = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json(); } catch (e) { list = null; }
      if (list && !list.find((x) => x.type === 'page')) list = null;
    }
    if (!list) throw new Error('chrome 除錯埠 ' + cdpPort + ' 15 秒內沒有開');
    const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener('open', r));
    let id = 0;
    const pending = new Map();
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    });
    const send = (method, params = {}) => {
      const mid = ++id;
      ws.send(JSON.stringify({ id: mid, method, params }));
      return new Promise((r) => pending.set(mid, r));
    };
    const js = async (expr) => {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
      return r.result?.result?.value;
    };
    // SMOKE_SHOTS=<目錄> 才截圖：Duo 外屏直、外屏橫、展開橫三種尺寸各一張（§27、§31 交付用）
    js.shot = async (name) => {
      if (!process.env.SMOKE_SHOTS) return;
      for (const [w, h] of [[382, 720], [594, 368], [951, 620]]) {
        await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
        await js(`(function(){ var b=document.querySelector('#view-parent:not(.hidden) [data-skip]'); if (b) b.closest('.prog-row').scrollIntoView({block:'center'}); else scrollTo(0,0); })()`);
        await sleep(250);
        const r = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(`${process.env.SMOKE_SHOTS}/${name}-${w}.png`, Buffer.from(r.result.data, 'base64'));
      }
      await send('Emulation.clearDeviceMetricsOverride');
    };
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Network.enable');
    // js/sync.js 一律擋掉：沒有 CloudSync 就不會被「先登入」攔住
    await send('Network.setBlockedURLs', { urls: ['*js/sync.js'].concat(blockWriter ? ['*hanzi-writer.min.js'] : []) });
    // 未捕捉的 JS 錯誤要當成失敗：2026-08-29 phonWordZy 被寫進別的函式裡，
    // 教學卡呼叫時 ReferenceError，整張卡只剩一行，畫面上完全看不出來出過錯。
    const ERR_HOOK = `window.__errs = [];
      addEventListener('error', function (e) { window.__errs.push(String(e.message || e.error)); });
      addEventListener('unhandledrejection', function (e) { window.__errs.push('promise: ' + e.reason); });`;
    await send('Page.addScriptToEvaluateOnNewDocument', { source: ERR_HOOK + (blockWriter ? FAKE_WRITER : '') + seed });
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html` });
    // 題庫檔很大，機器忙的時候 2.5 秒載不完（症狀：Cannot read properties of undefined (reading 'render')）
    for (let t = 0; t < 60; t++) {
      await sleep(500);
      if (await js(`document.readyState === 'complete' && location.port === '${port}'`)) break;
    }
    // 讀到 complete 不代表 app.js 跑完（題庫分批載入），等 NavDebug 出現（最多 30 秒）
    for (let t = 0; t < 60 && !(await js(`!!window.NavDebug`)); t++) await rawSleep(500);
    await sleep(1000);
    await run(js);
    const errs = await js(`JSON.stringify(window.__errs || [])`);
    check('這一段流程沒有未捕捉的 JS 錯誤', errs === '[]', String(errs).slice(0, 300));
    ws.close();
  } finally {
    chrome.kill();
    server.kill();
  }
}

/* ---------- 1. 總結測驗的手寫題（假 writer，可模擬寫對／寫錯） ---------- */
console.log('手寫題進測驗（假 hanzi-writer）');
await session(8731, 9331, { blockWriter: true, seed: seedWrong(['c001', 'c002', 'c003', 'c004', 'c005', 'c006']) }, async (js) => {
  check('app 載入', await js('!!window.PURE'));
  await js(`document.querySelector('.card[data-go="review"]').click()`);
  await sleep(300);
  await js(`document.getElementById('rvMb').checked = true; document.getElementById('rvStart').click()`);
  await sleep(600);
  check('手寫來源的錯題出手寫題，不出選擇題',
    await js(`!document.getElementById('quizHwWrap').classList.contains('hidden') &&
              document.getElementById('quizOptions').classList.contains('hidden')`));
  check('題目文字要求手寫', /手寫這個字/.test(await js(`document.getElementById('quizQuestion').textContent`)));
  check('手寫題不顯示「用猜的」', await js(`document.getElementById('quizGuess').classList.contains('hidden')`));

  // 第 1 題：一次寫對 → 出解析確認題（這批題目都有 chk 資料）
  await js(`window.__hw.onComplete({ totalMistakes: 0 })`);
  await sleep(300);
  const fb = await js(`document.getElementById('quizFeedback').textContent`);
  check('一次寫對→公布解析', /一次就一筆不錯地寫對/.test(fb) && /正確答案/.test(fb), fb.slice(0, 50));
  // 答完的正解格：有筆順資料時畫楷書字形（hanzi-writer 的 SVG），沒有資料才退回純文字
  // （2026-08-25 Tony 回報「寫完顯示成原本的字，不是練習帶著寫的楷書」）
  check('答完在格子裡用楷書字形顯示正解',
    await js(`(function(){ var p = document.getElementById('quizHwPanel');
      return !!p.querySelector('svg') || p.textContent.length === 1; })()`));
  check('正解格點一下可以重播筆順', await js(`typeof document.getElementById('quizHwPanel').onclick === 'function'`));
  check('解析後出現確認題', await js(`!document.getElementById('quizChk').classList.contains('hidden')`));
  check('確認題有 4 個選項', await js(`document.querySelectorAll('#quizChkOpts .q-opt').length === 4`));
  check('確認題答完前不給下一題', await js(`document.getElementById('quizNext').classList.contains('hidden')`));
  // 答對確認題
  await js(`(function(){var a = window.APP_CHECKS[window.QuizDebug.id()].a;
    document.querySelectorAll('#quizChkOpts .q-opt')[a].click();})()`);
  await sleep(300);
  check('確認題答對→解鎖下一題', await js(`!document.getElementById('quizNext').classList.contains('hidden')`) &&
    /沒錯/.test(await js(`document.getElementById('quizChkFb').textContent`)));
  check('確認題答對有記進 state.chk', await js(`(function(){
    var c = (JSON.parse(localStorage.getItem('chinese-review-v1')).chk) || {};
    var k = Object.keys(c)[0]; return !!k && c[k].n === 1 && c[k].ok === 1;})()`));

  await js(`document.getElementById('quizNext').click()`);
  await sleep(400);
  // 第 2 題：寫錯 → 重寫到全對 → 確認題故意答錯
  await js(`window.__hw.onComplete({ totalMistakes: 2 })`);
  await sleep(400);
  check('寫錯要求重寫到全對', /重寫到全對/.test(await js(`document.getElementById('quizHwStatus').textContent`)));
  await sleep(2600);
  check('示範完重開手寫格', await js(`window.__hw.quizzes >= 3`));
  const id2 = await js(`window.QuizDebug.id()`);
  await js(`window.__hw.onComplete({ totalMistakes: 0 })`);
  await sleep(300);
  check('第一次寫錯的題目標明已進錯題本',
    /第一次沒寫對/.test(await js(`document.getElementById('quizFeedback').textContent`)));
  await js(`(function(){var a = window.APP_CHECKS[window.QuizDebug.id()].a;
    var bad = [0,1,2,3].filter(function(i){return i !== a;})[0];
    document.querySelectorAll('#quizChkOpts .q-opt')[bad].click();})()`);
  await sleep(300);
  check('確認題答錯→告知重排錯題本', /重新排入錯題本/.test(await js(`document.getElementById('quizChkFb').textContent`)),
    await js(`document.getElementById('quizChkFb').textContent`));
  check('確認題答錯→原題複習日拉到明天、連對歸零', await js(`(function(){
    var s = JSON.parse(localStorage.getItem('chinese-review-v1'));
    var w = (s.wrong || []).filter(function (x) { return x.id === ${JSON.stringify(id2)}; })[0];
    if (!w) return false;
    var d = new Date(); d.setDate(d.getDate() + 1);
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    var tmr = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    return w.ok === 0 && w.due === tmr;})()`),
    await js(`JSON.stringify((JSON.parse(localStorage.getItem('chinese-review-v1')).wrong || []).slice(0, 3))`));
  check('確認題答錯也記進 state.chk', await js(`(function(){
    var c = (JSON.parse(localStorage.getItem('chinese-review-v1')).chk) || {};
    var k = Object.keys(c)[0]; return !!k && c[k].n === 2 && c[k].ok === 1;})()`));

  // 第 3 題：沒有確認題資料時退回「解析鎖倒數」
  await js(`document.getElementById('quizNext').click()`);
  await sleep(400);
  await js(`delete window.APP_CHECKS[window.QuizDebug.id()]`);
  await js(`window.__hw.onComplete({ totalMistakes: 0 })`);
  await sleep(300);
  check('沒有確認題→退回解析鎖倒數',
    await js(`document.getElementById('quizChk').classList.contains('hidden')`) &&
    await js(`document.getElementById('quizNext').classList.contains('locked')`) &&
    /先看解析/.test(await js(`document.getElementById('quizNext').textContent`)),
    await js(`document.getElementById('quizNext').textContent`));
  // 鎖住的按鈕不設 disabled（disabled 收不到 click＝按了完全沒反應），改成按下去給提示
  check('鎖住期間按下一題不會跳題、但會給提示',
    await js(`(function(){var n=document.getElementById('quizProgress').textContent;
      document.getElementById('quizNext').click();
      return document.getElementById('quizProgress').textContent === n;})()`) &&
    await js(`(function(){var h=document.getElementById('quizGateHint');
      return !h.classList.contains('hidden') && /秒/.test(h.textContent);})()`),
    await js(`document.getElementById('quizGateHint').textContent`));
  check('鎖住期間按下一題會跳出完整解析',
    await js(`(function(){var m=document.querySelector('.dlg-overlay .dlg-msg');
      return !!m && /完整解析/.test(m.textContent) && /正解/.test(m.textContent);})()`),
    await js(`(document.querySelector('.dlg-overlay .dlg-msg')||{}).textContent`));
  await js(`document.querySelector('.dlg-overlay .dlg-primary').click()`);
  check('關掉解析彈窗', await js(`!document.querySelector('.dlg-overlay')`));
  await sleep(11000);
  check('倒數結束自動解鎖', await js(`!document.getElementById('quizNext').classList.contains('locked') &&
    document.getElementById('quizNext').disabled === false &&
    document.getElementById('quizGateHint').classList.contains('hidden') &&
    document.getElementById('quizNext').textContent === '下一題'`));
  await js(`document.getElementById('quizNext').click()`);
  await sleep(400);
  check('解析停留有寫進 state.dwell', await js(`(function(){
    var d = (JSON.parse(localStorage.getItem('chinese-review-v1')).dwell) || {};
    var k = Object.keys(d)[0]; return !!k && d[k].n >= 1 && d[k].ms > 0;})()`));
  check('總結測驗不算成自主練習（state.gen 空的）',
    await js(`Object.keys((JSON.parse(localStorage.getItem('chinese-review-v1')).gen) || {}).length === 0`),
    await js(`JSON.stringify((JSON.parse(localStorage.getItem('chinese-review-v1')).gen) || {})`));
});

/* ---------- 1a. 解析確認題開關（⚙️ 練習設定，2026-08-29 Tony） ---------- */
console.log('解析確認題開關');
await session(8746, 9346, { blockWriter: true, seed: seedWrong(['c001', 'c002', 'c003', 'c004', 'c005', 'c006']) }, async (js) => {
  await js(`document.getElementById('setBtn').click()`);
  await sleep(200);
  check('⚙️ 開得出練習設定面板',
    await js(`!document.getElementById('setPanel').classList.contains('hidden')`));
  // 面板現在有兩組：解析確認題 3 個 ＋ 手寫辨識寬鬆度 3 個（2026-09-13 加）
  check('解析確認題三種選法都在', await js(`document.querySelectorAll('#setPanel .theme-sw').length === 6`),
    await js(`document.getElementById('setPanel').textContent`));
  check('面板有手寫辨識寬鬆度，預設是「易」', await js(`(function(){
    var t = document.getElementById('setPanel').textContent;
    var bs = document.querySelectorAll('#setPanel .theme-sw');
    return /手寫辨識寬鬆度/.test(t) && bs[3].classList.contains('active') && /易/.test(bs[3].textContent);
  })()`), await js(`document.getElementById('setPanel').textContent`));
  check('預設是「全部科目都出」',
    await js(`document.querySelectorAll('#setPanel .theme-sw')[0].classList.contains('active')`));
  // 選「都不出」
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('#setPanel .theme-sw'))
    .filter(function(x){ return /都不出/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(200);
  check('選好會存進 state.chkMode',
    await js(`JSON.parse(localStorage.getItem('chinese-review-v1')).chkMode === 'off'`),
    await js(`JSON.parse(localStorage.getItem('chinese-review-v1')).chkMode`));
  // 關掉之後：答完題不出確認題，退回解析鎖倒數
  await js(`document.getElementById('setBtn').click()`);   // 收起面板
  await js(`document.querySelector('.card[data-go="review"]').click()`);
  await sleep(400);
  await js(`document.getElementById('rvMb').checked = true; document.getElementById('rvStart').click()`);
  await sleep(900);
  check('測驗有開起來（手寫題）',
    await js(`typeof (window.__hw || {}).onComplete === 'function'`));
  await js(`window.__hw.onComplete({ totalMistakes: 0 })`);
  await sleep(400);
  check('關掉之後不出確認題',
    await js(`document.getElementById('quizChk').classList.contains('hidden')`));
  check('關掉之後仍要看完解析才能往下（解析鎖倒數）',
    await js(`document.getElementById('quizNext').classList.contains('locked')`) &&
    /先看解析/.test(await js(`document.getElementById('quizNext').textContent`)),
    await js(`document.getElementById('quizNext').textContent`));
});

/* ---------- 1c. 互動元件：原子構造（2026-08-29 Tony 回報兩個問題） ---------- */
console.log('原子構造互動元件');
await session(8747, 9347, { blockWriter: true, seed: seedWrong(['c001']) }, async (js) => {
  await js(`(function(){
    var d = document.createElement('div');
    d.id = '__wgtest';
    document.body.appendChild(d);
    window.Widgets.render(d, { type: 'atom', z: 8 });
  })()`);
  const btnText = `Array.prototype.slice.call(document.querySelectorAll('#__wgtest .wg-btn'))`;
  check('原子元件畫得出來', await js(`!!document.querySelector('#__wgtest svg')`));
  // 一開始就是中性，按「回到中性」畫面不會變 → 要給提示，不能像壞掉
  await js(`${btnText}.filter(function(b){return b.textContent === '回到中性';})[0].click()`);
  // 提示要講原因（Tony 2026-08-29：只寫「已經是這個狀態了」看不懂，會以為不能再加）
  check('按了沒變化時會說明原因（已經是中性原子）',
    await js(`(function(){var h = document.querySelector('#__wgtest .wg-noop');
      return !!h && !h.classList.contains('hidden') && /已經是中性原子/.test(h.textContent);})()`),
    await js(`(document.querySelector('#__wgtest .wg-noop')||{}).textContent || '(沒有提示)'`));
  // 一直按 ＋1 個電子：以前會加到三十幾個、畫面停住；現在夾在 ±3
  for (let i = 0; i < 8; i++) {
    await js(`${btnText}.filter(function(b){return b.textContent === '＋ 1 個電子';})[0].click()`);
  }
  check('加到上限時會說明為什麼不能再加',
    await js(`(function(){var h = document.querySelector('#__wgtest .wg-noop');
      return !!h && /上限/.test(h.textContent) && /電子/.test(h.textContent);})()`),
    await js(`(document.querySelector('#__wgtest .wg-noop')||{}).textContent || '(沒有提示)'`));
  check('電子數有上限（氧最多加到 11 個，不會一路加下去）',
    await js(`/電子數/.test(document.querySelector('#__wgtest').textContent) &&
      document.querySelector('#__wgtest .wg-read-main').textContent.indexOf('電子 11 個') >= 0`),
    await js(`document.querySelector('#__wgtest .wg-read-main').textContent`));
  for (let i = 0; i < 8; i++) {
    await js(`${btnText}.filter(function(b){return b.textContent === '－ 1 個電子';})[0].click()`);
  }
  check('往下也有下限（氧最少剩 5 個電子）',
    await js(`document.querySelector('#__wgtest .wg-read-main').textContent.indexOf('電子 5 個') >= 0`),
    await js(`document.querySelector('#__wgtest .wg-read-main').textContent`));
});

/* ---------- 1c2. 說明寫「拉滑桿／拖動」的元件，真的拉得動、拖得動 ---------- */
console.log('互動元件的滑桿與拖曳');
await session(8749, 9349, { blockWriter: true, seed: seedWrong(['c001']) }, async (js) => {
  const SLIDERS = [
    ['phscale（酸鹼值）', { type: 'phscale', value: 3 }, 1],
    ['microscope（顯微鏡）', { type: 'microscope', eye: 10, obj: 40 }, 2],
    ['soundwave（波）', { type: 'soundwave', amp: 2, freq: 2 }, 2],
    ['solution（溶液）', { type: 'solution', solute: 5, max: 12, water: 100 }, 1]
  ];
  for (const [name, spec, n] of SLIDERS) {
    const r = await js(`(function(){
      var d = document.createElement('div'); document.body.appendChild(d);
      window.Widgets.render(d, ${JSON.stringify(spec)});
      var rs = d.querySelectorAll('input[type=range]');
      var before = d.querySelector('.wg').textContent;
      Array.prototype.forEach.call(rs, function (x) {
        x.value = String(Number(x.value) + (Number(x.step) || 1));
        x.dispatchEvent(new Event('input', { bubbles: true }));
      });
      var out = { n: rs.length, changed: d.querySelector('.wg').textContent !== before };
      d.remove(); return out;
    })()`);
    check(name + ' 有 ' + n + ' 條滑桿且拉了會變', r.n === n && r.changed, JSON.stringify(r));
  }
  for (const [name, spec] of [['clock（時鐘指針）', { type: 'clock', h: 5, m: 0, edit: true }],
                              ['vector（向量端點）', { type: 'vector', a: [3, 0], b: [0, 3], mode: 'add' }]]) {
    const r = await js(`(function(){
      var d = document.createElement('div'); document.body.appendChild(d);
      window.Widgets.render(d, ${JSON.stringify(spec)});
      var svg = null;
      Array.prototype.forEach.call(d.querySelectorAll('svg'), function (x) {
        if (x.style && x.style.cursor === 'grab') svg = svg || x;
      });
      if (!svg) { d.remove(); return { drag: false }; }
      var rect = svg.getBoundingClientRect(), before = d.querySelector('.wg').textContent;
      function ev(t, x, y) { svg.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: y, pointerId: 1 })); }
      ev('pointerdown', rect.left + rect.width * 0.5, rect.top + rect.height * 0.2);
      ev('pointermove', rect.left + rect.width * 0.8, rect.top + rect.height * 0.5);
      ev('pointerup', rect.left + rect.width * 0.8, rect.top + rect.height * 0.5);
      var out = { drag: true, changed: d.querySelector('.wg').textContent !== before };
      d.remove(); return out;
    })()`);
    check(name + ' 拖得動而且畫面會變', r.drag && r.changed, JSON.stringify(r));
  }
});

/* ---------- 1d. 單元教學卡：每一種類別都要有內容（2026-08-29 Tony 回報字音卡只有詞） ---------- */
console.log('單元教學卡');
await session(8748, 9348, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grade: 5, grades: [5], extra: [], subject: 'chinese', onboarded: 1, term: '全',
  stats: {}, streak: { last: '', days: 0 }, leitner: {}, wrong: [] }));` }, async (js) => {
  await js(`document.querySelector('.card[data-go="units"]').click()`);
  await sleep(500);
  await js(`(function(){var e=document.querySelectorAll('#unitList .unit-card, #unitList button');(e[11]||e[0]).click();})()`);
  await sleep(500);
  check('進得了單元教學卡',
    await js(`!document.getElementById('view-lesson').classList.contains('hidden')`));
  // 走完整個單元，每一張都要有內容（成語／俚語／字音／字形四種都會走到）
  const seen = {};
  let thin = '', phonZy = '', charZy = '';
  for (let i = 0; i < 20; i++) {
    const tag = await js(`(document.getElementById('lessonTag')||{}).textContent || ''`);
    const lines = await js(`document.querySelectorAll('#lessonBody > div').length`);
    const term = await js(`(document.querySelector('#lessonBody .lesson-term')||{}).textContent || ''`);
    const zy = await js(`(document.querySelector('#lessonBody .lesson-zy')||{}).textContent || ''`);
    const kind = tag.replace('📖 教學 · ', '').trim();
    if (kind) seen[kind] = (seen[kind] || 0) + 1;
    if (lines < 2 && !thin) thin = `${kind}「${term}」只有 ${lines} 行`;
    if (kind === '字音辨正' && !phonZy) phonZy = zy;
    if (kind === '字形辨正' && !charZy) charZy = zy;
    const last = await js(`/單元測驗/.test(document.getElementById('lessonNext').textContent)`);
    if (last) break;
    await js(`document.getElementById('lessonNext').click()`);
    await sleep(200);
  }
  check('每一張教學卡都有內容（不只一行詞）', thin === '', thin);
  check('四種類別的教學卡都走到了',
    ['成語', '俚語諺語', '字音辨正', '字形辨正'].every((k) => seen[k]),
    JSON.stringify(seen));
  // 2026-08-29 Tony：「字音練習，但是並沒有注音在上面」——整詞注音那行不能不見
  check('字音辨正的教學卡有整詞注音', /[ㄅ-ㄩ]/.test(phonZy) && phonZy.indexOf('｜') >= 0, phonZy || '(沒有注音行)');
  check('字形辨正的教學卡有注音', /[ㄅ-ㄩ]/.test(charZy), charZy || '(沒有注音行)');
});

/* ---------- 1b. 只考錯題本的錯題測驗 ---------- */
console.log('錯題測驗（只考錯題本）');
await session(8734, 9334, { blockWriter: true, seed: seedWrong(['c001', 'c002', 'c003', 'c004', 'c005', 'c006', 'c007', 'c008']) }, async (js) => {
  await js(`document.querySelector('.card[data-go="review"]').click()`);
  await sleep(300);
  await js(`document.getElementById('rvWrongOnly').click()`);
  await sleep(700);
  check('不挑日期也能出錯題考卷', await js(`!document.getElementById('view-quiz').classList.contains('hidden')`));
  check('題數＝錯題本題數（8 題）',
    /\/ 8/.test(await js(`document.getElementById('quizProgress').textContent`)),
    await js(`document.getElementById('quizProgress').textContent`));
  check('錯題測驗的題目也走手寫', await js(`!document.getElementById('quizHwWrap').classList.contains('hidden')`));
  // 全部答完 → 應記成 📕 錯題測驗
  for (let i = 0; i < 8; i++) {
    await js(`window.__hw.onComplete({ totalMistakes: 0 })`);
    await sleep(250);
    // 有確認題就答對它，沒有就直接解鎖
    await js(`(function(){
      var chk = window.APP_CHECKS[window.QuizDebug.id()];
      if (chk && !document.getElementById('quizChk').classList.contains('hidden')) {
        document.querySelectorAll('#quizChkOpts .q-opt')[chk.a].click();
      }})()`);
    await sleep(250);
    await js(`(function(){window.QuizDebug.unlock();document.getElementById('quizNext').click();})()`);
    await sleep(250);
  }
  check('考完記成錯題測驗成績', await js(`(function () {
    var h = (JSON.parse(localStorage.getItem('chinese-review-v1')).review) || [];
    return h.length === 1 && h[0].wrongOnly === 1 && h[0].n === 8;})()`),
    await js(`JSON.stringify((JSON.parse(localStorage.getItem('chinese-review-v1')).review) || [])`));
  check('結果畫面標示錯題測驗', /錯題測驗結束/.test(await js(`document.getElementById('quizResult').textContent`)),
    await js(`document.getElementById('quizResult').textContent.slice(0, 40)`));
});

/* ---------- 2. 真的 hanzi-writer：筆順資料抓得到、格子畫得出來 ---------- */
console.log('手寫題進測驗（真 hanzi-writer）');
await session(8732, 9332, { blockWriter: false, seed: seedWrong(['c001', 'c002', 'c003', 'c004', 'c005', 'c006']) }, async (js) => {
  await js(`document.querySelector('.card[data-go="review"]').click()`);
  await sleep(300);
  await js(`document.getElementById('rvStart').click()`);
  await sleep(2500);
  check('真 writer 在測驗裡畫出手寫格 svg', await js(`!!document.querySelector('#quizHwPanel svg')`),
    await js(`document.getElementById('quizHwStatus').textContent`));
  check('提示文字是手寫指引', /一筆一筆寫/.test(await js(`document.getElementById('quizHwStatus').textContent`)));
});

/* ---------- 3. 每日練習／自主練習的紀錄歸屬與解析鎖 ---------- */
console.log('每日練習與自主練習');
await session(8733, 9333, { blockWriter: false, seed: seedWrong(['c001']) }, async (js) => {
  await js(`document.querySelector('.card[data-go="wrongbook"]').click()`);
  await sleep(400);
  await js(`document.querySelector('#wrongList .wrong-item').click()`);
  await sleep(2500);
  check('錯題本點手寫錯題仍走手寫練習頁', await js(`!document.getElementById('view-write').classList.contains('hidden')`));
  check('手寫練習畫出 svg', await js(`!!document.querySelector('#writeQuizPanel svg')`));
  await js(`document.getElementById('writeExit').click()`);
  await sleep(300);

  await js(`document.querySelector('.card[data-go="daily"]').click()`);
  await sleep(900);
  check('每日練習開得起來', await js(`!document.getElementById('view-quiz').classList.contains('hidden')`));
  if (!await js(`!document.getElementById('quizHwWrap').classList.contains('hidden')`)) {
    // 這題先拿掉確認題資料，測「沒有確認題 → 退回解析鎖倒數」這條路。
    // 2026-08-27 起沒有手寫確認題會自動從解析生成，所以要連 _noChk 一起標，才走得到解析鎖
    await js(`(function(){ var id = window.QuizDebug.id();
      delete window.APP_CHECKS[id];
      ['idioms','slang','phonics','chars','reading'].forEach(function (k) {
        (window.APP_DATA[k] || []).forEach(function (it) { if (it.id === id) it._noChk = 1; });
      }); })()`);
    await js(`document.querySelector('#quizOptions .q-opt').click()`);
    await sleep(400);
    if (/再想一次/.test(await js(`document.getElementById('quizFeedback').textContent`))) {
      await js(`Array.prototype.slice.call(document.querySelectorAll('#quizOptions .q-opt'))
        .filter(function (b) { return !b.disabled; })[0].click()`);
      await sleep(400);
    }
    check('選擇題沒有確認題資料時退回解析鎖',
      await js(`document.getElementById('quizChk').classList.contains('hidden')`) &&
      await js(`document.getElementById('quizNext').classList.contains('locked')`) &&
      /先看解析/.test(await js(`document.getElementById('quizNext').textContent`)),
      await js(`document.getElementById('quizNext').textContent`));
    await sleep(13000);
    check('選擇題解析鎖會解開', await js(`!document.getElementById('quizNext').classList.contains('locked')
      && document.getElementById('quizNext').disabled === false`));
    await js(`document.getElementById('quizNext').click()`);
    await sleep(400);
    check('每日練習不算成自主練習（state.gen 空的）',
      await js(`Object.keys((JSON.parse(localStorage.getItem('chinese-review-v1')).gen) || {}).length === 0`),
      await js(`JSON.stringify((JSON.parse(localStorage.getItem('chinese-review-v1')).gen) || {})`));

    // 下一題（有確認題資料）→ 公布解析後應該出確認題，答對才放行
    if (await js(`document.getElementById('quizHwWrap').classList.contains('hidden')
      && !!window.APP_CHECKS[window.QuizDebug.id()]`)) {
      await js(`document.querySelector('#quizOptions .q-opt').click()`);
      await sleep(400);
      if (/再想一次/.test(await js(`document.getElementById('quizFeedback').textContent`))) {
        await js(`Array.prototype.slice.call(document.querySelectorAll('#quizOptions .q-opt'))
          .filter(function (b) { return !b.disabled; })[0].click()`);
        await sleep(400);
      }
      check('選擇題有確認題資料時追問確認題',
        await js(`!document.getElementById('quizChk').classList.contains('hidden')`) &&
        await js(`document.getElementById('quizNext').classList.contains('hidden')`),
        await js(`JSON.stringify({chk: document.getElementById('quizChk').className,
          next: document.getElementById('quizNext').className})`));
      await js(`(function(){var a = window.APP_CHECKS[window.QuizDebug.id()].a;
        document.querySelectorAll('#quizChkOpts .q-opt')[a].click();})()`);
      await sleep(300);
      check('確認題答對→放行下一題',
        await js(`!document.getElementById('quizNext').classList.contains('hidden')
          && document.getElementById('quizNext').disabled === false`),
        await js(`document.getElementById('quizChkFb').textContent`));
    }
  }

  await js(`document.getElementById('quizExit').click()`);
  await sleep(300);
  await js(`(function () { var b = document.querySelector('.dlg-ok, .dialog-ok, #dlgOk, .btn-good'); if (b) b.click(); })()`);
  await sleep(300);
  await js(`document.querySelector('.card[data-go="idioms"]').click()`);
  await sleep(700);
  if (await js(`!document.getElementById('view-quiz').classList.contains('hidden')`)) {
    await js(`document.querySelector('#quizOptions .q-opt').click()`);
    await sleep(400);
    await js(`(function () { var b = Array.prototype.slice.call(document.querySelectorAll('#quizOptions .q-opt'))
      .filter(function (x) { return !x.disabled; })[0]; if (b) b.click(); })()`);
    await sleep(400);
    check('成語刷題有記進自主練習 state.gen', await js(`(function () {
      var g = (JSON.parse(localStorage.getItem('chinese-review-v1')).gen) || {};
      var k = Object.keys(g)[0]; return !!k && g[k].n >= 1;})()`));

    /* 手寫練習不重複輪替（Tony 2026-08-28：兒子說一直練同幾個字）*/
  await js(`window.NavDebug.go('home')`);
  await sleep(300);
  await js(`document.querySelector('.card[data-go="write"]').click()`);
  await sleep(600);
  const w1 = await js(`(function(){var m=(JSON.parse(localStorage.getItem('chinese-review-v1')).writeSeen)||{};
    var k=Object.keys(m)[0]; return k? m[k].length : 0;})()`);
  check('手寫第一輪記下練過哪些字', w1 >= 1, String(w1));
  check('練習畫面顯示本輪還剩幾個字',
    await js(`/本輪還剩/.test(document.getElementById('writeTag').textContent)`),
    await js(`document.getElementById('writeTag').textContent`));
  await js(`document.getElementById('writeExit').click()`);
  await sleep(300);
  await js(`(function () { var b = document.querySelector('.dlg-ok, .dialog-ok, #dlgOk, .btn-good'); if (b) b.click(); })()`);
  await sleep(300);
  await js(`window.NavDebug.go('home')`);
  await sleep(300);
  await js(`document.querySelector('.card[data-go="write"]').click()`);
  await sleep(600);
  const w2 = await js(`(function(){var m=(JSON.parse(localStorage.getItem('chinese-review-v1')).writeSeen)||{};
    var k=Object.keys(m)[0]; return k? m[k].length : 0;})()`);
  check('第二輪抽到的是沒練過的字（累計字數增加）', w2 > w1, w1 + ' → ' + w2);
  check('同一輪內不重複（沒有重複的 id）', await js(`(function(){
    var m=(JSON.parse(localStorage.getItem('chinese-review-v1')).writeSeen)||{};
    var k=Object.keys(m)[0]; if(!k) return false;
    var a=m[k]; return a.length === new Set(a).size;})()`));
  await js(`document.getElementById('writeExit').click()`);
  await sleep(300);
  await js(`(function () { var b = document.querySelector('.dlg-ok, .dialog-ok, #dlgOk, .btn-good'); if (b) b.click(); })()`);
  await sleep(300);
  await js(`window.NavDebug.go('home')`);
  await sleep(300);
  await js(`document.querySelector('.card[data-go="idioms"]').click()`);
  await sleep(700);

  /* 逐題作答紀錄（Tony 2026-08-28）：做過的題目要能回頭再看 */
    check('刷題有寫進逐題紀錄 state.wlog', await js(`(function () {
      var w = (JSON.parse(localStorage.getItem('chinese-review-v1')).wlog) || {};
      var k = Object.keys(w)[0];
      return !!k && w[k].length >= 1 && !!w[k][0].e && w[k][0].e.id;})()`),
      await js(`JSON.stringify((JSON.parse(localStorage.getItem('chinese-review-v1')).wlog) || {}).slice(0, 160)`));
    await js(`document.getElementById('quizExit').click()`);
    await sleep(300);
    await js(`(function () { var b = document.querySelector('.dlg-ok, .dialog-ok, #dlgOk, .btn-good'); if (b) b.click(); })()`);
    await sleep(300);
    await js(`document.querySelector('.card[data-go="review"]').click()`);
    await sleep(500);
    check('總結測驗頁有「每天做過的題目」',
      await js(`/每天做過的題目/.test(document.getElementById('rvLog').textContent)`));
    check('列出有紀錄的日期', await js(`document.querySelectorAll('[data-wlog]').length >= 1`));
    await js(`document.querySelector('[data-wlog]').click()`);
    await sleep(400);
    check('點某一天會展開那天做過的題目',
      await js(`document.querySelectorAll('.wlog-detail:not(.hidden) .wlog-item').length >= 1`));
    check('依練習項目分區塊',
      await js(`document.querySelectorAll('.wlog-detail:not(.hidden) details.wlog-group').length >= 1`));
    check('每題都附答案與解析', await js(`(function () {
      var it = document.querySelector('.wlog-detail:not(.hidden) .wlog-item');
      return !!it && /答案/.test(it.textContent) && it.textContent.length > 30;})()`));
    check('答對的題目也列得出來（可以再看）',
      await js(`document.querySelectorAll('.wlog-detail:not(.hidden) .wlog-item.ok').length >= 1`));
  }
});

/* ---------- 4. 社會科（題庫型科目）：依課練習／單元學習／每日練習／錯題本 ---------- */
console.log('社會科');
await session(8734, 9334, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grades: [5], stats: {}, streak: { last: '', days: 0 }, leitner: {}, wrong: [], subject: 'social' }));` },
async (js) => {
  check('社會原創題庫載得到', await js(`(window.APP_DATA.social || []).length >= 50`),
    String(await js(`(window.APP_DATA.social || []).length`)));
  // 匯入題庫（各科題本轉檔）2026-08-27 起改成動態載入：先叫一次載入器再驗，
  // 對應 app.js 的 ensureImportBanks()（進到「匯入題庫」畫面時會走同一條路）
  await js(`window.__ensureImportBanks && window.__ensureImportBanks()`);
  for (let i = 0; i < 60 && !(await js(`(window.APP_DATA.socialCustom || []).length > 0`)); i++) await sleep(250);
  check('社會自創題庫載得到', await js(`(window.APP_DATA.socialCustom || []).length > 500`),
    String(await js(`(window.APP_DATA.socialCustom || []).length`)));
  await sleep(300);
  await js(`window.NavDebug.go('home')`);
  await sleep(300);
  check('國語專屬卡片在社會科隱藏',
    await js(`document.querySelector('.card[data-go="idioms"]').classList.contains('hidden')
      && !document.querySelector('.card[data-go="units"]').classList.contains('hidden')
      && !document.querySelector('.card[data-go="daily"]').classList.contains('hidden')`));
  check('科目內頁沒有匯入題庫的卡（匯入題庫已移到最外層）',
    await js(`!document.querySelector('.card[data-go="custom"]')`));

  // 匯入題庫（最外層）：選科目 → 冊/課列表 → 開始刷題 → 作答
  await js(`document.getElementById('subjectBtn').click()`);
  await sleep(300);
  check('科目頁分組列出科目',
    await js(`document.querySelectorAll('#subjectCards .subj-group').length >= 2
      && document.querySelectorAll('#subjectCards .card').length >= 3`),
    await js(`document.querySelectorAll('#subjectCards .subj-group').length + ' 組 / ' +
      document.querySelectorAll('#subjectCards .card').length + ' 卡'`));
  await js(`(function(){ var cs = Array.prototype.filter.call(
    document.querySelectorAll('#subjectCards .card'),
    function (c) { return (c.textContent || '').indexOf('匯入題庫') >= 0; });
    cs[0].click(); })()`);   // 依卡片名字找，不要用位置（下面還有家長／老師檢視那張）
  await sleep(400);
  check('科目頁最外層有家長／老師檢視入口',
    await js(`Array.prototype.some.call(document.querySelectorAll('#subjectCards .card'),
      function (c) { return (c.textContent || '').indexOf('家長／老師檢視') >= 0; })`));
  check('匯入題庫先出大選單', await js(`
    !document.getElementById('view-imphome').classList.contains('hidden')
    && document.querySelectorAll('#imphomeCards .card').length === 4`),
    String(await js(`document.getElementById('imphomeCards').textContent`)));
  await js(`(function(){ var b = Array.prototype.filter.call(
    document.querySelectorAll('#imphomeCards .card'),
    function (x) { return /做題/.test(x.textContent); })[0]; b.click(); })()`);
  await sleep(500);
  check('匯入題庫開得起來、列出科目列',
    await js(`!document.getElementById('view-custom').classList.contains('hidden')
      && document.querySelectorAll('#customSubjs .chip').length >= 5`),
    await js(`document.querySelectorAll('#customSubjs .chip').length + ' 科'`));
  await js(`(function(){ var b = Array.prototype.filter.call(
    document.querySelectorAll('#customSubjs .chip'),
    function (x) { return x.textContent.indexOf('社會') >= 0; })[0]; b.click(); })()`);
  await sleep(400);
  check('匯入題庫列出冊與課',
    await js(`document.querySelectorAll('#customBooks .chip').length >= 1
      && document.querySelectorAll('#customList .unit-item').length >= 3`),
    await js(`document.querySelectorAll('#customList .unit-item').length + ' 列'`));
  await js(`document.querySelectorAll('#customList .unit-item')[0].click()`);
  await sleep(500);
  check('匯入題庫開得起來（社會題）',
    await js(`!document.getElementById('view-quiz').classList.contains('hidden')
      && document.querySelectorAll('#quizOptions .q-opt').length >= 2`));
  check('匯入題庫出的是匯入的題', await js(`(window.QuizDebug.id() || '').indexOf('oc') === 0`),
    String(await js(`window.QuizDebug.id()`)));
  await js(`(function(){ var id = window.QuizDebug.id();
    var bank = id.indexOf('oc') === 0 ? window.APP_DATA.socialCustom : window.APP_DATA.social;
    var it = bank.filter(function(x){return x.id===id;})[0];
    document.querySelectorAll('#quizOptions .q-opt')[it.answer].click(); })()`);
  await sleep(400);
  check('社會題答對後出現解析',
    /正解/.test(await js(`document.getElementById('quizFeedback').textContent`)),
    (await js(`document.getElementById('quizFeedback').textContent`)).slice(0, 60));
  // 解析夠厚 → 自動生成確認題；太薄（例如只寫「見各選項說明」）→ 退回解析鎖，兩者都算對
  check('匯入題庫的題：追問確認題，解析太薄則退回解析鎖',
    await js(`(!document.getElementById('quizChk').classList.contains('hidden')
        && document.querySelectorAll('#quizChkOpts .q-opt').length === 4)
      || document.getElementById('quizNext').classList.contains('locked')`),
    await js(`document.getElementById('quizChkQ').textContent + ' | lock=' +
      document.getElementById('quizNext').classList.contains('locked')`));

  /* 自動生成的確認題：涵蓋率與格式（Tony 2026-08-27「想要套到所有題目去」） */
  console.log('自動生成的解析確認題');
  await js(`window.__ensureImportBanks(function(){ window.__chkReady = 1; })`);
  for (let i = 0; i < 60 && !(await js(`window.__chkReady`)); i++) await sleep(500);
  const chkStat = await js(`(function(){
    var cats = ['custom','socialCustom','mathCustom','englishCustom','science','social','math'];
    var out = { n: 0, made: 0, hand: 0, bad: 0, marker: 0, mk: '', sample: '' };
    cats.forEach(function (cat) {
      var bank = window.APP_DATA[cat] || [];
      var step = Math.max(1, Math.floor(bank.length / 300));
      for (var i = 0; i < bank.length; i += step) {
        var it = bank[i];
        if (!it) continue;
        out.n++;
        // 2026-08-29：Ｃ型停用後，覆蓋率要看「人工／依解析生成的確認題（APP_CHECKS）＋自動Ａ/Ｂ型」
        var c = (window.APP_CHECKS || {})[it.id];
        if (c) out.hand++;
        else c = window.ChkDebug.of(cat, it);
        if (!c) continue;
        out.made++;
        if (c.o.some(function (x) { return /[✅❌📚💡]/.test(x) || /^(正解|其他選項|課綱重點)[：:]/.test(x); })) {
          out.marker++; if (!out.mk) out.mk = it.id + ' ' + JSON.stringify(c.o);
        }
        var uniq = {}; c.o.forEach(function (x) { uniq[x] = 1; });
        var ok = c.q && c.o.length === 4 && Object.keys(uniq).length === 4 &&
          c.a >= 0 && c.a < 4 && c.o[c.a];
        if (!ok) { out.bad++; if (!out.sample) out.sample = it.id + ' ' + JSON.stringify(c); }
      }
    });
    return out;
  })()`);
  check('自動確認題格式全部合法（4 個不重複選項、答案索引有效）',
    chkStat.bad === 0, JSON.stringify(chkStat).slice(0, 220));
  console.log('    涵蓋率：' + chkStat.made + ' / ' + chkStat.n + ' = ' +
    Math.round(100 * chkStat.made / chkStat.n) + '%（抽樣）');
  check('確認題涵蓋率 ≥ 70%（人工／依解析生成 ＋ 自動Ａ/Ｂ型）',
    chkStat.made / chkStat.n >= 0.7,
    chkStat.made + ' / ' + chkStat.n + ' = ' + Math.round(100 * chkStat.made / chkStat.n) + '%');
  // 2026-08-29 Tony 回報：選項最前面出現 ✅❌📚，還有「✅ 正解：」開頭的選項其實是錯的
  check('選項不會帶著 ✅❌📚 或「正解：」這種排版記號',
    chkStat.marker === 0, chkStat.mk.slice(0, 200));
  // 俚語諺語與閱讀題本來沒有手寫確認題，現在改成自動生成（Tony 2026-08-27「套到所有題目去」）
  check('俚語諺語也生得出確認題（問這句話的意思）',
    await js(`(function(){
      var it = (window.APP_DATA.slang || [])[5];
      var c = it && window.ChkDebug.of('slang', it);
      return !!c && c.o.length === 4 && c.o[c.a] === it.meaning; })()`),
    (await js(`JSON.stringify(window.ChkDebug.of('slang', (window.APP_DATA.slang || [])[5]))`) || '').slice(0, 160));
  check('閱讀子題用該子題的解析生成（同一篇不同子題不會撞題）',
    await js(`(function(){
      var art = (window.APP_DATA.reading || []).filter(function (x) {
        return (x.questions || []).length >= 2 && x.questions[0].exp && x.questions[1].exp; })[0];
      if (!art) return true;
      var a = window.ChkDebug.of('reading', art, art.questions[0].exp, 0);
      var b = window.ChkDebug.of('reading', art, art.questions[1].exp, 1);
      return !a || !b || JSON.stringify(a) !== JSON.stringify(b); })()`));
  check('解析太短的題不硬生（維持解析鎖）',
    await js(`window.ChkDebug.of('custom', { id: '__t1', exp: '解析：見各選項說明。' }) === null
      && window.ChkDebug.of('custom', { id: '__t2', exp: '(Ｂ)被。' }) === null`));
  check('同一題每次生成的確認題都一樣（決定性）',
    await js(`(function(){
      var bank = window.APP_DATA.custom || [];
      var it = bank.filter(function (x) { return (x.exp || '').length > 60; })[3];
      if (!it) return true;
      var a = window.ChkDebug.of('custom', it);
      var b = window.ChkDebug.of('custom', it);
      return !!a && JSON.stringify(a) === JSON.stringify(b); })()`));

  await js(`window.QuizDebug.unlock(); document.getElementById('quizExit').click()`);
  await sleep(300);
  await js(`(function(){ var b = document.querySelector('.dlg-primary'); if (b) b.click(); })()`);
  await sleep(300);

  // 標題＝回最外層的科目選擇頁（Tony 2026-08-27：不然做完選不到其它科目）
  await js(`document.getElementById('homeLink').click()`);
  await sleep(300);
  check('點標題回到最外層的科目選擇頁',
    await js(`!document.getElementById('view-subject').classList.contains('hidden')`));

  // 單元學習：非國語改用「冊」分組，教學卡是重點卡
  await js(`window.NavDebug.go('home')`);
  await sleep(200);
  await js(`document.querySelector('.card[data-go="units"]').click()`);
  await sleep(400);
  check('社會單元學習切得出單元',
    await js(`document.querySelectorAll('#unitList .unit-item').length >= 5`),
    String(await js(`document.querySelectorAll('#unitList .unit-item').length`)));
  await js(`document.querySelectorAll('#unitList .unit-item')[0].click()`);
  await sleep(400);
  // 2026-08-22 起社會單元也有概念卡：有教材走概念卡，沒教材才退回舊的重點卡
  const socialView = await js(`(function(){
    if (!document.getElementById('view-read').classList.contains('hidden')) return 'read';
    if (!document.getElementById('view-concept').classList.contains('hidden')) return 'concept';
    if (!document.getElementById('view-lesson').classList.contains('hidden')) return 'lesson';
    return null; })()`);
  if (socialView === 'read') {
    // 2026-08-29 起：有課文的單元先進「課文帶讀」，讀完才接概念卡
    check('社會有課文的單元先進課文帶讀',
      (await js(`document.getElementById('readBody').textContent`)).length > 20 &&
      await js(`document.querySelectorAll('#readBody .read-s').length`) >= 3,
      '課文段落＋逐句');
    await js(`document.getElementById('readExit').click()`);
  } else if (socialView === 'concept') {
    check('社會有教材的單元進到概念卡',
      (await js(`document.getElementById('conceptBody').textContent`)).length > 10 &&
      await js(`!!document.querySelector('#conceptViz svg')`),
      '概念卡＋互動元件');
    await js(`document.getElementById('conceptExit').click()`);
  } else {
    check('社會教學卡顯示重點',
      /重點/.test(await js(`document.getElementById('lessonTag').textContent`)) &&
      (await js(`document.getElementById('lessonBody').textContent`)).length > 10,
      await js(`document.getElementById('lessonTag').textContent`));
    await js(`document.getElementById('lessonExit').click()`);
  }
  await sleep(300);
  await js(`(function(){ var b = document.querySelector('.dlg-primary'); if (b) b.click(); })()`);
  await sleep(200);

  // 每日練習：同日同科出同一組題，紀錄寫在 <日期>|social
  await js(`window.NavDebug.go('home')`);
  await sleep(200);
  await js(`document.querySelector('.card[data-go="daily"]').click()`);
  await sleep(600);
  check('社會每日練習出的是課綱自編題',
    await js(`!document.getElementById('view-quiz').classList.contains('hidden')
      && /^o\\d/.test(window.QuizDebug.id() || '')`),
    String(await js(`window.QuizDebug.id()`)));
  check('每日紀錄帶科目後綴', await js(`(function(){
    var d = (JSON.parse(localStorage.getItem('chinese-review-v1')).daily) || {};
    return Object.keys(d).some(function (k) { return k.indexOf('|social') > 0; });})()`),
    await js(`JSON.stringify(Object.keys((JSON.parse(localStorage.getItem('chinese-review-v1')).daily) || {}))`));
  // 故意答錯 → 進錯題本，切回國語後錯題本不該出現社會題
  await js(`(function(){ var id = window.QuizDebug.id();
    var bank = id.indexOf('oc') === 0 ? window.APP_DATA.socialCustom : window.APP_DATA.social;
    var it = bank.filter(function(x){return x.id===id;})[0];
    var wrong = it.answer === 0 ? 1 : 0;
    document.querySelectorAll('#quizOptions .q-opt')[wrong].click(); })()`);
  await sleep(400);
  await js(`document.getElementById('quizExit').click(); (function(){ var b = document.querySelector('.dlg-primary'); if (b) b.click(); })()`);
  await sleep(400);
  check('社會答錯進錯題本', await js(`(function(){
    var w = (JSON.parse(localStorage.getItem('chinese-review-v1')).wrong) || [];
    return w.some(function (x) { return x.t === 'social' || x.t === 'socialCustom'; });})()`),
    await js(`JSON.stringify((JSON.parse(localStorage.getItem('chinese-review-v1')).wrong) || [])`));
  await js(`window.NavDebug.go('home')`);
  await sleep(200);
  await js(`document.querySelector('.card[data-go="wrongbook"]').click()`);
  await sleep(400);
  const wbSocial = await js(`document.getElementById('wrongList').textContent.length`);
  check('社會錯題本看得到題目', wbSocial > 10, String(wbSocial));
  // 切回國語 → 錯題本應該是空的（各科分開）
  await js(`(function(){ var s = JSON.parse(localStorage.getItem('chinese-review-v1')); s.subject = 'chinese';
    localStorage.setItem('chinese-review-v1', JSON.stringify(s)); })()`);
  await js(`location.reload()`);
  await sleep(2500);
  await js(`window.NavDebug.go('home')`);
  await sleep(200);
  await js(`document.querySelector('.card[data-go="wrongbook"]').click()`);
  await sleep(400);
  check('切回國語後錯題本不含社會題',
    /沒有錯題/.test(await js(`document.getElementById('wrongList').textContent`)),
    (await js(`document.getElementById('wrongList').textContent`)).slice(0, 60));
});

/* ---------- 6. 題目附圖（img 欄位）：搜尋看得到、做題時也看得到 ---------- */
console.log('題目附圖');
await session(8736, 9336, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grades: [5], stats: {}, streak: { last: '', days: 0 }, leitner: {}, wrong: [], subject: 'science' }));` },
async (js) => {
  await js(`window.__ensureImportBanks && window.__ensureImportBanks()`);
  for (let i = 0; i < 60 && !(await js(`(window.APP_DATA.scienceCustom || []).length > 0`)); i++) await sleep(250);
  const withImg = await js(`(window.APP_DATA.scienceCustom || []).filter(function (x) { return x.img; }).length`);
  check('自然題庫有附圖的題', withImg > 0, String(withImg));
  await js(`window.NavDebug.go('home')`);
  await sleep(200);
  await js(`document.getElementById('homeSearch').click()`);
  await sleep(300);
  await js(`(function(){ var i = document.getElementById('searchInput');
    i.value = '太陽四季運行軌跡圖'; i.dispatchEvent(new Event('input')); })()`);
  // 搜尋範圍內的題庫是動態載入的（2026-08-27 起首頁只載國語核心），
  // 打了關鍵字才開始抓各科與匯入題庫，載完會自動重搜一次 —— 等它就緒再驗。
  for (let i = 0; i < 60 && !(await js(`!!window.__searchBanksReady`)); i++) await sleep(250);
  await sleep(400);
  const hits = await js(`document.querySelectorAll('#searchResults .s-item').length`);
  check('搜尋找得到附圖的題', hits > 0, String(hits));
  await js(`document.querySelector('#searchResults .s-item').click()`);
  await sleep(400);
  check('搜尋結果展開後看得到附圖',
    await js(`!!document.querySelector('#searchResults .q-fig-img')`),
    await js(`document.querySelector('#searchResults .s-detail') ? 'detail 有開但沒圖' : 'detail 沒開'`));
  await js(`(function(){ var b = Array.prototype.slice.call(document.querySelectorAll('#searchResults button'))
    .filter(function (x) { return /做這題/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(500);
  check('做題畫面顯示題目附圖',
    await js(`!document.getElementById('quizFig').classList.contains('hidden')
      && !!document.querySelector('#quizFig .q-fig-img')`));
  await js(`document.querySelector('#quizFig .q-fig-img').click()`);
  await sleep(200);
  check('點圖可放大（lightbox）', await js(`!!document.querySelector('.lightbox img')`));
  await js(`document.querySelector('.lightbox').click()`);
  await sleep(200);
  check('點一下關掉 lightbox', await js(`!document.querySelector('.lightbox')`));
});

/* ---------- 5. 家長儀表板跨科合併（daily key 帶科目後綴也要看得到） ---------- */
console.log('家長儀表板跨科合併');
const SEED_MULTI = `(function(){
  var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
  var t = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  var mk = function (firstOk, total) {
    return { done: true, firstOk: firstOk, total: total, ms: 600000, rounds: 1, grade: 5,
      gradesTxt: '五年級', finishedAt: Date.now(), wrong: [] };
  };
  var daily = {}; daily[t] = mk(18, 20); daily[t + '|social'] = mk(8, 10);
  localStorage.setItem('chinese-review-v1', JSON.stringify({
    phon: 'zhuyin', grades: [5], stats: {}, streak: { last: '', days: 0 },
    leitner: {}, wrong: [], subject: 'chinese', daily: daily }));
})();`;
await session(8735, 9335, { blockWriter: true, seed: SEED_MULTI }, async (js) => {
  await js(`document.querySelector('.card[data-go="progress"]').click()`);
  await sleep(300);
  await js(`document.querySelector('#progBody .pt-open').click()`);
  await sleep(400);
  const head = await js(`document.querySelector('#parentBody .pt-head').textContent`);
  check('家長頁把各科每日練習加總（18+8 / 20+10）', /26 \/ 30/.test(head), head.slice(0, 120));
  check('家長頁認得帶科目的紀錄＝今日已完成', /今日每日練習已完成/.test(head), head.slice(0, 80));
  const ovTxt = await js(`document.querySelector('#parentBody .pt-tbl').textContent`);
  check('學習總覽表列出每一科與全部總計',
    /國語/.test(ovTxt) && /社會/.test(ovTxt) && /全部總計/.test(ovTxt), ovTxt.slice(0, 120));
  check('學習總覽表把每日練習列成獨立一項', /每日練習/.test(ovTxt), ovTxt.slice(0, 120));
  // 點今天那格看細節：應列出國語與社會兩科
  await js(`(function(){ var c = document.querySelectorAll('#parentBody .cal-cell');
    c[c.length - 1].click(); })()`);
  await sleep(300);
  const detail = await js(`document.querySelector('#parentBody .daily-detail').textContent`);
  check('日細節列出當天練了哪幾科', /國語/.test(detail) && /社會/.test(detail), detail.slice(0, 120));
  // 進度頁（單科視角）仍只算目前科目：國語 18/20
  await js(`document.getElementById('parentExit').click()`);
  await sleep(300);
  const cal = await js(`document.querySelector('#progBody .daily-cal').textContent`);
  check('進度頁日曆仍是單科視角（今日有完成）', /✅/.test(cal), cal.slice(-20));
});

/* ---------- 7. 數學／英文（只有原創題庫、自創題庫還空著）：卡片要出得來、每日練習要出原創題 ---------- */
for (const [subj, label, idRe, port] of [['math', '數學', '^m\\d', 8738], ['english', '英文', '^e\\d', 8740]]) {
  console.log(label + '科');
  await session(port, port + 600, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
    phon: 'zhuyin', grades: [5], stats: {}, streak: { last: '', days: 0 }, leitner: [], wrong: [], subject: '${subj}' }));` },
  async (js) => {
    check(label + '原創題庫載得到', await js(`(window.APP_DATA.${subj} || []).length >= 100`),
      String(await js(`(window.APP_DATA.${subj} || []).length`)));
    check(label + '自創題庫是空的（還沒收到題本）',
      await js(`Array.isArray(window.APP_DATA.${subj}Custom) && window.APP_DATA.${subj}Custom.length === 0`));
    await js(`window.NavDebug.go('home')`);
    await sleep(300);
    // 有原創題就不該再顯示「題庫建置中」，功能卡要出得來
    check(label + '首頁不再顯示題庫建置中',
      await js(`document.getElementById('homePlaceholder').classList.contains('hidden')`),
      await js(`document.getElementById('homePlaceholder').textContent.slice(0, 40)`));
    check(label + '功能卡出得來',
      await js(`!document.querySelector('#view-home .cards').classList.contains('hidden')`));
    check(label + '國語專屬卡片有隱藏',
      await js(`Array.prototype.every.call(document.querySelectorAll('#view-home .card[data-cn]'),
        function (c) { return c.classList.contains('hidden'); })`));
    // 每日練習出的必須是原創題庫的題（id 前綴）
    await js(`document.querySelector('.card[data-go="daily"]').click()`);
    await sleep(600);
    check(label + '每日練習出的是課綱自編題',
      await js(`!document.getElementById('view-quiz').classList.contains('hidden')
        && /${idRe}/.test(window.QuizDebug.id() || '')`),
      String(await js(`window.QuizDebug.id()`)));
    check('每日紀錄帶 |' + subj + ' 後綴', await js(`(function(){
      var d = (JSON.parse(localStorage.getItem('chinese-review-v1')).daily) || {};
      return Object.keys(d).some(function (k) { return k.indexOf('|${subj}') > 0; });})()`),
      await js(`JSON.stringify(Object.keys((JSON.parse(localStorage.getItem('chinese-review-v1')).daily) || {}))`));
    // 單元學習：7 個單元都要切得出來
    await js(`window.NavDebug.go('home')`);
    await sleep(200);
    await js(`document.querySelector('.card[data-go="units"]').click()`);
    await sleep(400);
    check(label + '單元學習切得出課綱單元',
      await js(`document.querySelectorAll('#unitList .unit-item').length >= 7`),
      String(await js(`document.querySelectorAll('#unitList .unit-item').length`)));
    check(label + '單元照段考分組（每 3 單元一次段考）',
      await js(`document.querySelectorAll('#unitList .exam-head').length >= 2
        && /段考/.test(document.querySelector('#unitList .exam-head').textContent)`),
      await js(`document.querySelectorAll('#unitList .exam-head').length + ' 個段考標題'`));
    check(label + '單元標題用課綱單元名稱（不是「第 N 單元」而已）',
      await js(`/單元/.test(document.querySelector('#unitList .unit-item b').textContent)
        && document.querySelector('#unitList .unit-item b').textContent.length > 8`),
      await js(`document.querySelector('#unitList .unit-item b').textContent`));
    // 年級過濾：切到還沒有題目的年級，不可以把別的年級的題端出來
    await js(`window.NavDebug.go('home')`);
    await sleep(200);
    const g = await js(`(function(){
      var grades = (window.APP_DATA.${subj} || []).map(function (x) { return x.grade; });
      var other = 0; for (var i = 1; i <= 12; i++) if (grades.indexOf(i) < 0) { other = i; break; }
      if (!other) return -1;                       // 12 個年級都有題了就跳過這項
      document.getElementById('rangeBar').click();     // 開「學習範圍」面板
      var chips = document.querySelectorAll('#gradePanel .gp-quick .chip');
      chips[other - 1].click();                        // 主要年級換成沒題目的那一個
      return other; })()`);
    if (g > 0) {
      await sleep(400);
      check(label + '沒題目的年級不會端出別年級的題',
        await js(`document.getElementById('homePlaceholder')
          && !document.getElementById('homePlaceholder').classList.contains('hidden')`),
        await js(`String((window.APP_DATA.${subj} || []).length) + ' 題但年級不符'`));
    }
  });
}

/* ---------- 8. 返回鍵／科目頁分組與年級（2026-08-20 Tony 回報的 5 點） ---------- */
console.log('返回鍵與科目頁');
await session(8742, 9342, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grades: [5], stats: {}, streak: { last: '', days: 0 }, leitner: {}, wrong: [], subject: 'chinese' }));` },
async (js) => {
  const view = `(function(){ var v = ['subject','home','quiz','units','custom','drill','wrongbook','progress'];
    for (var i = 0; i < v.length; i++) if (!document.getElementById('view-' + v[i]).classList.contains('hidden')) return v[i];
    return null; })()`;
  check('進站停在科目頁', await js(view) === 'subject', String(await js(view)));

  // 科目頁：五年級只列有題的科目，高中分科要被收起來
  check('科目卡分組顯示',
    await js(`document.querySelectorAll('#subjectCards .subj-group').length >= 2`),
    String(await js(`document.querySelectorAll('#subjectCards .subj-group').length`)));
  // 2026-09-01：科目頁最外層多了「歷屆學測」卡，不能再用卡片總數判斷，改看有沒有高中分科出現
  check('五年級看不到高中分科（物理等）',
    await js(`!/物理|化學|生物|地球科學|公民|地理|歷史/.test(
      Array.prototype.map.call(document.querySelectorAll('#subjectCards .card-title'),
        function (x) { return x.textContent; }).join(','))`),
    await js(`Array.prototype.map.call(document.querySelectorAll('#subjectCards .card-title'),
      function (x) { return x.textContent; }).join(',')`));
  check('科目卡題數是「這個年級的題數」，不是全庫題數',
    await js(`(function(){ var c = document.querySelectorAll('#subjectCards .card');
      for (var i = 0; i < c.length; i++) {
        if (c[i].querySelector('.card-title').textContent !== '數學') continue;
        // 數學主題庫已改成點進去才載，卡片題數來自 js/data/counts.js；
        // 清單與真實題庫是否一致由 test/test.js 把關（對不上會直接測試失敗）
        var mc = (window.APP_COUNTS || {}).math || { grades: {} };
        var n = (window.APP_DATA.math || []).length
          ? (window.APP_DATA.math || []).filter(function (x) { return x.grade === 5; }).length
          : ((mc.grades[5] || {})['全'] || 0);
        return c[i].querySelector('.card-sub').textContent.indexOf(n + ' 題') === 0;
      } return false; })()`),
    await js(`Array.prototype.map.call(document.querySelectorAll('#subjectCards .card-sub'),
      function (x) { return x.textContent; }).join(' | ')`));
  // 「顯示全部科目」開關 → 高中分科出現且淡化
  await js(`document.querySelector('#subjectCards .subj-toggle').click()`);
  await sleep(200);
  check('顯示全部科目後高中分科出現且淡化',
    await js(`(function(){ var c = document.querySelectorAll('#subjectCards .card');
      for (var i = 0; i < c.length; i++) {
        if (c[i].querySelector('.card-title').textContent !== '生物') continue;
        return c[i].classList.contains('card-dim');
      } return false; })()`));
  // 點沒題的科目 → 問要不要切年級 → 確定後切到高中並進入該科
  await js(`(function(){ var c = document.querySelectorAll('#subjectCards .card');
    for (var i = 0; i < c.length; i++) {
      if (c[i].querySelector('.card-title').textContent === '生物') { c[i].click(); return; } } })()`);
  await sleep(300);
  check('點本年級沒題的科目會問要不要切年級',
    /生物/.test(await js(`(document.querySelector('.dlg-msg') || {}).textContent || ''`)),
    await js(`(document.querySelector('.dlg-msg') || {}).textContent || '(沒有對話框)'`));
  await js(`document.querySelector('.dlg-primary').click()`);
  await sleep(400);
  check('切年級後進得去生物且不是空白頁',
    await js(view) === 'home' &&
    await js(`document.getElementById('homePlaceholder').classList.contains('hidden')`) &&
    await js(`JSON.parse(localStorage.getItem('chinese-review-v1')).grade === 10`),
    await js(`String(JSON.parse(localStorage.getItem('chinese-review-v1')).grade)`));

  // 返回鍵：首頁 → 單元學習 → 返回應回首頁，再返回回科目頁（不是直接離站）
  await js(`document.querySelector('.card[data-go="units"]').click()`);
  await sleep(400);
  check('進得了單元學習', await js(view) === 'units', String(await js(view)));
  await js(`history.back()`);
  await sleep(400);
  check('按返回退回首頁（不是離站）', await js(view) === 'home', String(await js(view)));
  await js(`history.back()`);
  await sleep(400);
  check('再按返回退回科目頁', await js(view) === 'subject', String(await js(view)));
  // 返回鍵也要能離開測驗（從首頁進測驗，返回就回首頁）
  await js(`window.NavDebug.go('home')`);
  await sleep(300);
  await js(`document.querySelector('.card[data-go="daily"]').click()`);
  await sleep(700);
  check('每日練習開得起來', await js(view) === 'quiz', String(await js(view)));
  await js(`history.back()`);
  await sleep(400);
  check('測驗中按返回退回首頁', await js(view) === 'home', String(await js(view)));
});

/* ---------- 9. 學習範圍：第一次進站選年級、常駐範圍列、主要年級＋加練年級 ---------- */
console.log('學習範圍');
const VIEW = `(function(){ var v = ['welcome','subject','home','quiz','units','custom'];
  for (var i = 0; i < v.length; i++) if (!document.getElementById('view-' + v[i]).classList.contains('hidden')) return v[i];
  return null; })()`;
// 9a. 全新使用者（localStorage 空的）
await session(8744, 9344, { blockWriter: true, seed: `localStorage.removeItem('chinese-review-v1');` },
async (js) => {
  check('第一次進站先問年級', await js(VIEW) === 'welcome', String(await js(VIEW)));
  check('選年級時不顯示學習範圍列',
    await js(`document.getElementById('rangeBar').classList.contains('hidden')`));
  check('先選學段（三個）', await js(`document.querySelectorAll('#wcStages .wc-btn').length === 3`),
    String(await js(`document.querySelectorAll('#wcStages .wc-btn').length`)));
  check('還沒選學段就沒有年級鈕', await js(`document.querySelectorAll('#wcGrades .wc-btn').length === 0`));
  await js(`document.querySelectorAll('#wcStages .wc-btn')[1].click()`);   // 國中
  await sleep(200);
  check('選了國中出現三個年級', await js(`document.querySelectorAll('#wcGrades .wc-btn').length === 3`),
    await js(`Array.prototype.map.call(document.querySelectorAll('#wcGrades .wc-btn'),
      function (x) { return x.textContent; }).join(',')`));
  await js(`document.querySelectorAll('#wcGrades .wc-btn')[0].click()`);   // 國一
  await sleep(400);
  check('選完年級進科目頁', await js(VIEW) === 'subject', String(await js(VIEW)));
  check('主要年級記成國一、範圍只有國一',
    await js(`(function(){ var s = JSON.parse(localStorage.getItem('chinese-review-v1'));
      return s.grade === 7 && s.grades.join(',') === '7' && s.onboarded === true; })()`),
    await js(`JSON.stringify(JSON.parse(localStorage.getItem('chinese-review-v1')).grades)`));
  check('學習範圍列常駐且寫著國一',
    await js(`!document.getElementById('rangeBar').classList.contains('hidden')`) &&
    /國一/.test(await js(`document.getElementById('rangeBar').textContent`)),
    await js(`document.getElementById('rangeBar').textContent`));
  // 範圍列點下去＝開年級面板；改主要年級後科目卡跟著換
  await js(`document.getElementById('rangeBar').click()`);
  await sleep(200);
  check('點範圍列打得開年級面板',
    await js(`!document.getElementById('gradePanel').classList.contains('hidden')
      && document.querySelectorAll('#gradePanel .gp-quick:not(.gp-term) .chip').length === 12`),
    String(await js(`document.querySelectorAll('#gradePanel .gp-quick:not(.gp-term) .chip').length`)));
  await js(`document.querySelectorAll('#gradePanel .gp-quick:not(.gp-term) .chip')[9].click()`);   // 高一
  await sleep(300);
  check('改主要年級後範圍列與科目卡跟著換',
    /高一/.test(await js(`document.getElementById('rangeBar').textContent`)) &&
    await js(`Array.prototype.map.call(document.querySelectorAll('#subjectCards .card-title'),
      function (x) { return x.textContent; }).indexOf('物理') >= 0`),
    await js(`document.getElementById('rangeBar').textContent`));
  /* 學期（2026-08-26 Tony：「沒有分上下學期，例如小五會有五上和五下」）。
     題庫本來就分冊，這裡驗的是「選了學期之後真的只出那一冊」。 */
  await js(`document.getElementById('rangeBar').click()`);
  await sleep(200);
  check('學期有三顆晶片：整年／十上／十下',
    await js(`Array.prototype.map.call(document.querySelectorAll('#gradePanel .gp-term .chip'),
      function (x) { return x.textContent; }).join(',')`) === '整年,十上,十下',
    await js(`Array.prototype.map.call(document.querySelectorAll('#gradePanel .gp-term .chip'),
      function (x) { return x.textContent; }).join(',')`));
  /* 用「物理」這張卡驗：高一物理全是原創題、每一題都有冊，
     所以整年 = 上 + 下，上下各一半。
     ⚠️ 不要拿「所有科目題數相加」來驗：匯入題庫有些題沒有 book，
     那些題在任何學期都會出現，加起來自然不等於整年（實測 全6104 / 上3512 / 下3512）。 */
  const termCounts = await js(`(function () {
    /* 卡片副標長這樣：「576 題 · 高一」，開頭就是數字，
       直接 parseInt 即可。⚠️ 不要在這裡寫 /(\\d+)/ 這種正規表示式：
       這整段是包在樣板字串裡送進瀏覽器的，\\d 會先被樣板字串吃掉變成 d，
       regex 就永遠比對不到（2026-08-26 在這裡踩過一次）。 */
    function physics() {
      var cards = document.querySelectorAll('#subjectCards .card');
      for (var i = 0; i < cards.length; i++) {
        var t = cards[i].querySelector('.card-title');
        var sub = cards[i].querySelector('.card-sub');
        if (t && sub && t.textContent === '物理') {
          var n = parseInt(sub.textContent, 10);
          return isNaN(n) ? ('NONUM:' + sub.textContent) : n;
        }
      }
      return 'NOCARD';
    }
    var out = {};
    ['整年', '十上', '十下'].forEach(function (name) {
      var chips = document.querySelectorAll('#gradePanel .gp-term .chip');
      for (var i = 0; i < chips.length; i++) {
        if (chips[i].textContent === name) { chips[i].click(); break; }
      }
      out[name] = physics();
      document.getElementById('rangeBar').click();
    });
    return JSON.stringify(out);
  })()`);
  const tc = JSON.parse(termCounts);
  check('選上／下學期後物理題數各一半，相加等於整年',
    tc['整年'] > 0 && tc['十上'] > 0 && tc['十下'] > 0 &&
    tc['十上'] === tc['十下'] && (tc['十上'] + tc['十下']) === tc['整年'],
    termCounts);
  /* 切回整年，後面的斷言才不會被學期過濾影響 */
  await js(`(function () {
    var chips = document.querySelectorAll('#gradePanel .gp-term .chip');
    for (var i = 0; i < chips.length; i++) if (chips[i].textContent === '整年') { chips[i].click(); return; }
  })()`);
  await sleep(250);
  check('學期預設回到整年', await js(`JSON.parse(localStorage.getItem('chinese-review-v1')).term`) === '全',
    String(await js(`JSON.parse(localStorage.getItem('chinese-review-v1')).term`)));
  await js(`document.getElementById('rangeBar').click()`);
  await sleep(200);

  // 加練年級：多勾一個年級，範圍要含兩個年級，但主要年級不變
  await js(`document.querySelector('#gradePanel .gp-more').click()`);
  await sleep(200);
  await js(`(function(){ var cb = document.querySelectorAll('#gradePanel .gp-grid input');
    cb[10].checked = true; cb[10].dispatchEvent(new Event('change')); })()`);   // 加練高二
  await sleep(300);
  check('加練年級加得進去、主要年級不變',
    await js(`(function(){ var s = JSON.parse(localStorage.getItem('chinese-review-v1'));
      return s.grade === 10 && s.grades.join(',') === '10,11'; })()`),
    await js(`JSON.stringify([JSON.parse(localStorage.getItem('chinese-review-v1')).grade,
      JSON.parse(localStorage.getItem('chinese-review-v1')).grades])`));
  check('範圍列標出加練的年級', /加練/.test(await js(`document.getElementById('rangeBar').textContent`)),
    await js(`document.getElementById('rangeBar').textContent`));
  check('主要年級那格不能取消（一定在範圍內）',
    await js(`document.querySelectorAll('#gradePanel .gp-grid input')[9].disabled === true`));
});
// 9b. 舊使用者（多選年級的舊資料）：不再被問年級，範圍照舊
await session(8745, 9345, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grades: [3, 4, 5], stats: {}, streak: { last: '', days: 0 },
  leitner: {}, wrong: [], subject: 'chinese' }));` },
async (js) => {
  check('舊使用者不會被重問年級', await js(VIEW) === 'subject', String(await js(VIEW)));
  check('舊的多選年級轉成「主要小五＋加練小三小四」，過濾範圍不變',
    await js(`(function(){ var s = JSON.parse(localStorage.getItem('chinese-review-v1'));
      return s.grade === 5 && s.extra.slice().sort().join(',') === '3,4' && s.grades.join(',') === '3,4,5'; })()`),
    await js(`JSON.stringify(JSON.parse(localStorage.getItem('chinese-review-v1')).grades)`));
  check('範圍列同時寫出主要年級與加練年級',
    /小五/.test(await js(`document.getElementById('rangeBar').textContent`)) &&
    /加練/.test(await js(`document.getElementById('rangeBar').textContent`)),
    await js(`document.getElementById('rangeBar').textContent`));
  // 測驗中不顯示範圍列
  await js(`window.NavDebug.go('home')`);
  await sleep(300);
  await js(`document.querySelector('.card[data-go="daily"]').click()`);
  await sleep(700);
  check('測驗中不顯示學習範圍列',
    await js(VIEW) === 'quiz' && await js(`document.getElementById('rangeBar').classList.contains('hidden')`),
    String(await js(VIEW)));
  await js(`history.back()`);
  await sleep(400);
  check('離開測驗後範圍列回來',
    await js(`!document.getElementById('rangeBar').classList.contains('hidden')`));
});

/* ---------- 10. 概念卡：有教材的單元走「教學→立即檢核→測驗」 ---------- */
console.log('概念卡（單元教學層）');
const VIEW2 = `(function(){ var v = ['welcome','subject','home','quiz','units','concept','lesson'];
  for (var i = 0; i < v.length; i++) if (!document.getElementById('view-' + v[i]).classList.contains('hidden')) return v[i];
  return null; })()`;
// 全新使用者（一個單元都沒做過）：2026-08-21 起單元不上鎖，第 8 單元要能直接點進去
await session(8746, 9346, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grade: 3, extra: [], grades: [3], onboarded: true, subject: 'math',
  unitGrade: 3, unitBook: '三上', stats: {}, streak: { last: '', days: 0 }, leitner: {}, wrong: [],
  units: {} }));` },
async (js) => {
  await js(`window.NavDebug.go('home')`);
  await sleep(300);
  await js(`document.querySelector('.card[data-go="units"]').click()`);
  await sleep(600);
  check('數學三上進得了單元學習', await js(VIEW2) === 'units', String(await js(VIEW2)));
  const badged = await js(`(function(){ var n = 0;
    document.querySelectorAll('#unitList .unit-item').forEach(function (b) { if (b.querySelector('.unit-badge')) n++; });
    return n; })()`);
  // 期望值從 APP_LESSONS 讀，不要寫死——每補一冊概念卡這個數字就會變
  const decks = await js(`Object.keys(window.APP_LESSONS || {})
    .filter(function (k) { return k.indexOf('math|三上|') === 0; }).length`);
  check('有教材的單元都標出「教材」徽章', badged === decks && badged > 0,
    '有徽章 ' + badged + ' 個 / 有教材 ' + decks + ' 個');
  // Tony 2026-08-21：「全部都不要鎖，以後不用再鎖」——一個都沒做過時也不能有鎖頭
  check('單元一律不上鎖（沒有 🔒、沒有 locked）', await js(`(function(){
    var bad = 0;
    document.querySelectorAll('#unitList .unit-item').forEach(function (b) {
      if (b.classList.contains('locked') || /🔒/.test(b.textContent)) bad++; });
    return bad; })()`) === 0);
  // 記下點的是哪一個單元，後面的期望值（卡數、正解位置）都從它的資料算，不寫死
  await js(`(function(){ var t = null;
    document.querySelectorAll('#unitList .unit-item').forEach(function (b) {
      if (b.querySelector('.unit-badge')) t = b; });
    if (t) {
      var name = t.querySelector('b').textContent.replace(/^[✅▶️]+\\s*/, '').replace(/\\s*教材\\s*$/, '').trim();
      window.__smokeDeck = window.APP_LESSONS['math|三上|' + name] || null;
      window.__smokeText = (window.APP_TEXTS || {})['math|三上|' + name] || null;
      t.click();
    } })()`);
  await sleep(500);
  // 2026-08-30 起數學也有課文帶讀：有課文的單元先讀完課文才接概念卡
  if (await js(`!document.getElementById('view-read').classList.contains('hidden')`)) {
    const rsegs = await js(`(window.__smokeText ? window.__smokeText.segs.length : 0)`);
    check('數學有課文的單元先進課文帶讀',
      rsegs > 0 && await js(`document.querySelectorAll('#readDots .cdot').length`) === rsegs &&
      await js(`document.querySelectorAll('#readBody .read-s').length`) >= 3, '段數 ' + rsegs);
    for (let i = 0; i < rsegs; i++) {
      await js(`(function(){ var a = window.__smokeText.segs[${i}].q.answer;
        var o = document.querySelectorAll('#readCheck .ck-opt'); if (o[a]) o[a].click(); })()`);
      await sleep(180);
      await js(`document.getElementById('readNext').click()`);
      await sleep(320);
    }
  }
  check('點有教材的單元進到概念卡（不是題目劇透）', await js(VIEW2) === 'concept', String(await js(VIEW2)));
  check('概念卡畫出互動元件（SVG）',
    await js(`!!document.querySelector('#conceptViz svg')`));
  check('第一張卡有立即檢核題',
    await js(`document.querySelectorAll('#conceptCheck .ck-opt').length`) === 4);
  check('還沒答對前「下一個」不是主要按鈕',
    await js(`document.getElementById('conceptNext').className`) === 'btn-ghost');
  // 答錯 → 出現針對該迷思的說明（正解是第幾個從資料讀，不寫死）
  await js(`(function(){ var a = window.__smokeDeck.cards[0].check.answer;
    var o = document.querySelectorAll('#conceptCheck .ck-opt');
    for (var i = 0; i < o.length; i++) if (i !== a) { o[i].click(); return; } })()`);
  await sleep(200);
  const ngText = await js(`(document.querySelector('#conceptCheck .ck-fb') || {}).textContent || ''`);
  check('答錯給的是針對迷思的解釋，不是只說錯', /❌/.test(ngText) && ngText.length > 12, ngText.slice(0, 40));
  // 答對 → 綠燈、可以往下
  await js(`document.querySelectorAll('#conceptCheck .ck-opt')[window.__smokeDeck.cards[0].check.answer].click()`);
  await sleep(200);
  check('答對後標綠並解鎖下一步',
    await js(`/✅/.test((document.querySelector('#conceptCheck .ck-fb') || {}).textContent || '')`) &&
    await js(`document.getElementById('conceptNext').className`) === 'btn-primary');
  const nCards = await js(`document.querySelectorAll('#conceptDots .cdot').length`);
  const wantCards = await js(`window.__smokeDeck.cards.length`);
  check('概念卡張數與資料一致', nCards === wantCards, nCards + ' / 應為 ' + wantCards);
  for (let i = 0; i < nCards - 1; i++) { await js(`document.getElementById('conceptNext').click()`); await sleep(150); }
  check('最後一張的按鈕變成進測驗',
    /測驗/.test(await js(`document.getElementById('conceptNext').textContent`)),
    await js(`document.getElementById('conceptNext').textContent`));
  await js(`document.getElementById('conceptNext').click()`);
  await sleep(600);
  check('概念卡看完接單元測驗', await js(VIEW2) === 'quiz', String(await js(VIEW2)));
});

/* ---------- 11. 課文帶讀：讀懂一段才解鎖下一段 ---------- */
console.log('課文帶讀（教材層第一段）');
await session(8749, 9349, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grade: 8, extra: [], grades: [8], onboarded: true, subject: 'social',
  unitGrade: 8, unitBook: '八上', stats: {}, streak: { last: '', days: 0 }, leitner: {}, wrong: [],
  units: {} }));` },
async (js) => {
  await js(`window.NavDebug.go('home')`);
  await sleep(300);
  await js(`document.querySelector('.card[data-go="units"]').click()`);
  await sleep(900);
  const picked = await js(`(function(){ var t = null;
    document.querySelectorAll('#unitList .unit-item').forEach(function (b) {
      if (/自然環境/.test(b.textContent)) t = b; });
    if (!t) return false;
    window.__smokeText = window.APP_TEXTS['social|八上|第1單元 地理：中國的自然環境'];
    t.click(); return true; })()`);
  const inRead = await js(`!document.getElementById('view-read').classList.contains('hidden')`);
  check('有課文的單元先進「課文帶讀」', picked === true && inRead === true);
  const segs = await js(`window.__smokeText.segs.length`);
  check('段落數與資料一致', await js(`document.querySelectorAll('#readDots .cdot').length`) === segs);
  check('句子是一句一句可點的', await js(`document.querySelectorAll('#readBody .read-s').length`) ===
    await js(`window.__smokeText.segs[0].s.length`));
  check('還沒讀懂前「下一段」是鎖住的',
    await js(`document.getElementById('readNext').disabled`) === true);
  // 答錯 → 就地說明；答對 → 解鎖
  await js(`(function(){ var a = window.__smokeText.segs[0].q.answer;
    var o = document.querySelectorAll('#readCheck .ck-opt');
    for (var i = 0; i < o.length; i++) if (i !== a) { o[i].click(); return; } })()`);
  await sleep(200);
  check('答錯有針對性的說明', /❌/.test(await js(`(document.querySelector('#readCheck .ck-fb')||{}).textContent||''`)));
  check('答錯後仍然鎖住', await js(`document.getElementById('readNext').disabled`) === true);
  await js(`document.querySelectorAll('#readCheck .ck-opt')[window.__smokeText.segs[0].q.answer].click()`);
  await sleep(200);
  check('答對後解鎖下一段', await js(`document.getElementById('readNext').disabled`) === false);
  // 詞語解釋不會跟著翻到下一段
  await js(`(function(){ var t = document.querySelectorAll('#readTerms .read-term'); if (t[0]) t[0].click(); })()`);
  await sleep(150);
  check('點詞看得到解釋', await js(`document.querySelectorAll('.read-termd').length`) >= 1);
  await js(`document.getElementById('readNext').click()`);
  await sleep(400);
  check('翻到下一段時上一段的詞語解釋會收掉',
    await js(`document.querySelectorAll('.read-termd').length`) === 0);
  // 全部讀完 → 進概念卡
  for (let i = 1; i < segs; i++) {
    await js(`(function(){ var a = window.__smokeText.segs[${i}].q.answer;
      var o = document.querySelectorAll('#readCheck .ck-opt'); if (o[a]) o[a].click(); })()`);
    await sleep(180);
    await js(`document.getElementById('readNext').click()`);
    await sleep(320);
  }
  check('課文讀完接概念卡',
    await js(`!document.getElementById('view-concept').classList.contains('hidden')`));
  check('這一段流程沒有未捕捉的 JS 錯誤', (await js(`(window.__errs || []).join(' | ')`)) === '',
    await js(`(window.__errs || []).join(' | ')`));
});

/* ---------- 12. 匯入題庫：自己的錯題本與進度分析 ---------- */
console.log('匯入題庫（獨立區）');
await session(8751, 9351, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grade: 8, extra: [], grades: [8], onboarded: true, subject: 'social',
  unitGrade: 8, unitBook: '八上', streak: { last: '', days: 0 }, leitner: {},
  stats: { socialCustom: { n: 40, ok: 31 } },
  drillPos: { 'socialCustom|五上': 60 },
  wrong: [{ t: 'socialCustom', id: 'oc1505000242', n: 2, added: Date.now(), lastWrong: Date.now() }],
  units: {} }));` },
async (js) => {
  await js(`window.NavDebug.go('subject')`);
  await sleep(400);
  await js(`(function(){ var b = [].slice.call(document.querySelectorAll('#view-subject button, #view-subject .card'))
    .filter(function(x){ return /匯入題庫/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(3500);
  check('匯入題庫先出大選單（做題／錯題本／進度分析／補習複習）',
    await js(`document.querySelectorAll('#imphomeCards .card').length`) === 4,
    String(await js(`document.getElementById('imphomeCards').textContent`)));
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('#imphomeCards .card'))
    .filter(function(x){ return /錯題本/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(900);
  check('進得了匯入題庫的錯題本',
    /匯入題庫/.test(await js(`document.getElementById('wrongTitle').textContent`)));
  const wbLabel = await js(`(function(){
    var b = document.querySelector('#wrongList .wrong-item b');
    return b ? b.textContent : ''; })()`);
  check('錯題本列出匯入題庫的錯題（不是 undefined）',
    !!wbLabel && wbLabel.indexOf('undefined') < 0, wbLabel);
  check('錯題本有科目篩選', await js(`(function(){
    return /全部科目/.test(document.getElementById('wrongFilters').textContent); })()`));
  await js(`document.getElementById('wrongExit').click()`);
  await sleep(900);
  check('錯題本返回會回到匯入題庫大選單',
    await js(`!document.getElementById('view-imphome').classList.contains('hidden')`));
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('#imphomeCards .card'))
    .filter(function(x){ return /進度/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(900);
  check('進得了匯入題庫的進度分析',
    /匯入題庫/.test(await js(`document.getElementById('progTitle').textContent`)));
  check('進度分析看得到做過幾題與正確率',
    /做過\s*40\s*題/.test(await js(`document.getElementById('progBody').textContent`)),
    (await js(`document.getElementById('progBody').textContent`)).slice(0, 60));
  await js(`document.getElementById('progExit').click()`);
  await sleep(700);
  check('進度分析返回會回到匯入題庫大選單',
    await js(`!document.getElementById('view-imphome').classList.contains('hidden')`));
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('#imphomeCards .card'))
    .filter(function(x){ return /做題/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(900);
  check('做題進得了依冊依課的畫面',
    await js(`!document.getElementById('view-custom').classList.contains('hidden')`));
  check('冊的晶片列出全部 12 冊（含還沒載進來的）',
    await js(`document.querySelectorAll('#customBooks .chip').length`) === 12,
    await js(`document.getElementById('customBooks').textContent`));
  await js(`document.getElementById('customExit').click()`);
  await sleep(700);
  check('依課練習返回會回到匯入題庫大選單',
    await js(`!document.getElementById('view-imphome').classList.contains('hidden')`));

  /* 補習複習：日曆 → 一段一段複習（每段一題，答對才能往下）→ 解鎖總測驗 → 精熟度
     （2026-09-04 Tony：「有點像單元學習的模式才對」） */
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('#imphomeCards .card'))
    .filter(function(x){ return /補習及學校複習/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(700);
  check('補習複習進得去，而且是日曆',
    await js(`!document.getElementById('view-tutorcal').classList.contains('hidden')
      && document.querySelectorAll('#tutorCalGrid .cal-day').length >= 28`),
    String(await js(`document.getElementById('tutorCalTitle').textContent`)));
  check('日曆上有補習的那一天會亮起來',
    await js(`document.querySelectorAll('#tutorCalGrid .cal-day.has').length >= 1`));
  await js(`Array.from(document.querySelectorAll('#tutorCalList .card')).find(
    b => b.textContent.includes('2026-12-04')).click()`);
  // 日曆預設停在本月，點到的不一定是 APP_TUTOR[0]；照標題找出畫面上那一堂（2026-10-04：本月只有新加的那堂時測試會對錯堂）
  await js(`window.__TT = window.APP_TUTOR.filter(function(t){
    return document.getElementById('tutorTitle').textContent.indexOf(t.title) >= 0; })[0] || window.APP_TUTOR[0]; true`);
  await sleep(700);
  check('點日期進得了那一堂',
    await js(`!document.getElementById('view-tutor').classList.contains('hidden')`),
    String(await js(`document.getElementById('tutorTitle').textContent`)));
  check('列出每一段複習內容',
    await js(`document.querySelectorAll('#tutorBody .unit-item').length >= 3`),
    String(await js(`document.querySelectorAll('#tutorBody .unit-item').length`)) + ' 段');
  check('還沒複習完，總測驗是鎖住的',
    await js(`document.getElementById('tutorStart').disabled === true`),
    String(await js(`document.getElementById('tutorStart').textContent`)));
  await js(`document.getElementById('tutorRead').click()`);
  await sleep(700);
  check('按開始複習會進帶讀畫面',
    await js(`!document.getElementById('view-read').classList.contains('hidden')`));
  check('重點有上色（【】會變成 highlight）',
    await js(`document.querySelectorAll('#readBody .read-hl').length >= 1`),
    String(await js(`document.querySelectorAll('#readBody .read-hl').length`)) + ' 處');
  check('段落有互動元件或插圖',
    await js(`document.getElementById('readViz').children.length >= 1
      || document.getElementById('readPic').children.length >= 1`));
  check('沒答對練習題之前不能往下一段',
    await js(`document.getElementById('readNext').disabled === true`),
    String(await js(`document.getElementById('readNext').textContent`)));
  check('詞語點得開解釋',
    await js(`(function(){ var b = document.querySelector('#readTerms .read-term');
      if (!b) return true; b.click();
      return !!document.querySelector('.read-termd'); })()`));

  // 先故意答錯一次，看有沒有解析
  await js(`(function(){ var t = window.__TT.segs[0].q;
    var opts = document.querySelectorAll('#readCheck .ck-opt');
    var w = t.answer === 0 ? 1 : 0; opts[w].click(); })()`);
  await sleep(300);
  check('答錯有解析',
    /❌/.test(await js(`document.querySelector('#readCheck .ck-fb').textContent`)),
    (await js(`document.querySelector('#readCheck .ck-fb').textContent`)).slice(0, 40));
  // 一段一段照正解走完
  const segN = await js(`window.__TT.segs.length`);
  let origOK = true, origSeen = 0;
  for (let i = 0; i < segN; i++) {
    // 2026-09-04 Tony：「文言文和閱讀測驗都要有原文，文言文最好一句一句講解」
    const want = await js(`(function(){ var g = window.__TT.segs[` + i + `];
      return ((g.orig||[]).length ? 'wy' : '') + ((g.passage||[]).length ? 'p' : ''); })()`);
    if (want) {
      origSeen++;
      const got = await js(`(function(){ var o = document.getElementById('readOrig');
        return (o.querySelectorAll('.wy-row').length ? 'wy' : '')
             + (o.querySelectorAll('.read-para').length ? 'p' : ''); })()`);
      if (got !== want) origOK = false;
      if (/wy/.test(String(want)) && !/語譯/.test(String(
        await js(`document.getElementById('readOrig').textContent`)))) origOK = false;
    }
    await js(`(function(){ var i = ` + i + `; var t = window.__TT.segs[i].q;
      var opts = document.querySelectorAll('#readCheck .ck-opt');
      if (opts[t.answer]) opts[t.answer].click(); })()`);
    await sleep(250);
    await js(`document.getElementById('readNext').click()`);
    await sleep(350);
  }
  await sleep(500);
  check('每答對一段就存進度（重載也接得回去）',
    await js(`(function(){ var s = JSON.parse(localStorage.getItem('chinese-review-v1') || '{}');
      var L = s.tutorLog || {}; var k = Object.keys(L)[0];
      return !!(k && L[k].seg >= 1); })()`));
  check('文言文與閱讀測驗都附了原文（文言文還逐句附語譯）',
    origOK && origSeen >= 1, origSeen + ' 段有原文');
  check('走完所有段落會回到那一堂',
    await js(`!document.getElementById('view-tutor').classList.contains('hidden')`));
  check('複習完之後總測驗解鎖',
    await js(`document.getElementById('tutorStart').disabled === false`),
    String(await js(`document.getElementById('tutorStart').textContent`)));
  await js(`document.getElementById('tutorStart').click()`);
  await sleep(800);
  check('按了開始測驗會進測驗畫面',
    await js(`!document.getElementById('view-quiz').classList.contains('hidden')`));
  // 全部照正解作答，跑完整堂（作答後若跳出解析確認題，隨便選一個過關）
  const tutorTotal = await js(`window.__TT.qs.length`);
  for (let i = 0; i < tutorTotal; i++) {
    await js(`(function(){ var id = window.QuizDebug.id();
      var it = window.APP_DATA.tutorCustom.filter(function(x){ return x.id === id; })[0];
      if (it.t === 'write') {
        if (document.getElementById('quizHwWrap').classList.contains('hidden') ||
            !document.getElementById('quizOptions').classList.contains('hidden') ||
            window.__hw.char !== it.ch || document.getElementById('quizQuestion').textContent.includes(it.ch))
          throw new Error('手寫格或題幹錯誤：' + it.id);
        window.__hw.onComplete({ totalMistakes: 0 });
      } else document.querySelectorAll('#quizOptions .q-opt')[it.answer].click(); })()`);
    await sleep(200);
    await js(`(function(){ var c = document.getElementById('quizChk');
      if (c && !c.classList.contains('hidden')) {
        var o = document.querySelector('#quizChkOpts .q-opt'); if (o) o.click(); } })()`);
    await sleep(200);
    await js(`window.QuizDebug.unlock(); document.getElementById('quizNext').click()`);
    await sleep(220);
  }
  await sleep(600);
  check('測驗完會算出精熟度',
    /精熟/.test(await js(`document.getElementById('quizResult').textContent`)),
    (await js(`document.getElementById('quizResult').textContent`)).slice(0, 60));
  check('精熟度有存起來',
    await js(`(function(){ var s = JSON.parse(localStorage.getItem('chinese-review-v1') || '{}');
      var L = s.tutorLog || {}; var k = Object.keys(L)[0];
      return !!(k && L[k].total && L[k].best === L[k].total && L[k].read); })()`));
  await js(`document.getElementById('quizAgain').click()`);
  await sleep(700);
  check('測驗完的按鈕會回到那一堂',
    await js(`!document.getElementById('view-tutor').classList.contains('hidden')`));
  check('回到那一堂看得到精熟度',
    /精熟/.test(await js(`document.getElementById('tutorMeta').textContent`)),
    String(await js(`document.getElementById('tutorMeta').textContent`)));
  await js(`document.getElementById('tutorExit').click()`);
  await sleep(600);
  check('補習複習返回會回到日曆',
    await js(`!document.getElementById('view-tutorcal').classList.contains('hidden')`));
  check('中文課的頁面維持中文介面', await js(`!window.UIEn.on()`));
  /* 學校英文課（subject:'english'）整頁英文介面（2026-12-06 Tony：「國外課本，不要有中文」）。
     失敗時印出還看得到的中文：照抄進 js/ui-en.js 的 DICT／RULES */
  const enMiss = [];
  const enLog = async () => { for (const x of JSON.parse(await js(`JSON.stringify(window.UIEn.missing())`))) if (!enMiss.includes(x)) enMiss.push(x); };
  await js(`(Array.from(document.querySelectorAll('#tutorCalList .card')).find(b => b.textContent.includes('2026-12-06')) || {click(){}}).click()`);
  await sleep(700);
  check('英文課的複習頁換成英文介面', await js(`window.UIEn.on() && document.documentElement.lang === 'en'`));
  await enLog();
  await js(`document.getElementById('tutorRead').click()`);
  await sleep(700);
  await enLog();
  await js(`(function(){ var b=document.querySelector('#readViz button'); if (b) b.click(); var t=document.querySelector('#readTerms .read-term'); if (t) t.click();
    var T=window.APP_TUTOR.filter(function(t){return t.id==='school-en-20261206'})[0]; var o=document.querySelectorAll('#readCheck .ck-opt');
    var q=T.segs[0].q; if (o[(q.answer+1)%4]) o[(q.answer+1)%4].click(); })()`);
  await sleep(300);
  await enLog();
  // 走完全部段落 → 總測驗（每 4 題故意答錯一題、答錯後再錯一次、開完整解析、往回看一題）→ 結果頁
  const ST = `JSON.parse(localStorage.getItem('chinese-review-v1') || '{}')`;
  const EN = `window.APP_TUTOR.filter(function(t){return t.id==='school-en-20261206'})[0]`;
  const closeDlg = async () => { await js(`(function(){ var o=document.querySelector('.dlg-overlay .dlg-primary') || document.querySelector('.dlg-overlay button'); if (o) o.click(); })()`); await sleep(60); };
  const enSegs = await js(`${EN}.segs.length`);
  for (let i = 0; i < enSegs; i++) {
    await js(`(function(){ var q=${EN}.segs[${i}].q; var o=document.querySelectorAll('#readCheck .ck-opt'); if (o[q.answer]) o[q.answer].click(); })()`);
    await sleep(120); await enLog();
    await js(`document.querySelectorAll('#readViz button').forEach(function(b){ b.click(); })`);
    await sleep(80); await enLog();
    await js(`document.getElementById('readNext').click()`);
    await sleep(200); await enLog();
  }
  await sleep(400); await enLog();
  check('英文課十段走完，回到這一堂且測驗解鎖',
    await js(`!document.getElementById('view-tutor').classList.contains('hidden') && !document.getElementById('tutorStart').disabled`));
  const enTotal = await js(`${EN}.qs.length`);
  const enAnswer = async (i) => {
    const wrong = i % 4 === 0;
    const pick = (off) => js(`(function(){ var id=window.QuizDebug.id(); var it=window.APP_DATA.tutorCustom.filter(function(x){return x.id===id})[0];
      var o=document.querySelectorAll('#quizOptions .q-opt'); o[(it.answer+${off})%o.length].click(); return id; })()`);
    const id = await pick(wrong ? 1 : 0);
    await sleep(50); await enLog();
    if (wrong) { await pick(i % 8 === 0 ? 2 : 0); await sleep(50); await enLog(); }
    if (await js(`!document.getElementById('quizChk').classList.contains('hidden')`)) {
      await js(`document.querySelectorAll('#quizChkOpts .q-opt')[${i % 2}].click()`); await sleep(50); await enLog();
    } else if (i < 2) {
      await js(`document.getElementById('quizNext').click()`); await sleep(100); await enLog(); await closeDlg();
    }
    if (i === 1) { await js(`document.getElementById('quizGuess').click()`); await sleep(50); await enLog(); }
    return id;
  };
  const enNext = async () => { await js(`window.QuizDebug.unlock(); document.getElementById('quizNext').click()`); await sleep(80); await enLog(); };
  await js(`document.getElementById('tutorStart').click()`);
  await sleep(500); await enLog();
  const doneIds = [];
  for (let i = 0; i < 5; i++) { doneIds.push(await enAnswer(i)); if (i < 4) await enNext(); }
  await js(`document.getElementById('quizPrev').click()`); await sleep(80); await enLog();
  await js(`window.QuizDebug.unlock(); document.getElementById('quizNext').click()`); await sleep(80); await enLog();
  await js(`document.getElementById('quizExit').click()`);
  await sleep(500); await enLog();
  check('測驗做到一半退出：已答的存起來，按鈕變成接著做',
    await js(`Object.keys(${ST}.tutorLog['school-en-20261206'].cur.a).length === 5 && /5\\/${enTotal}/.test(document.getElementById('tutorStart').textContent)`),
    String(await js(`document.getElementById('tutorStart').textContent`)));
  await js(`document.getElementById('tutorStart').click()`);
  await sleep(500); await enLog();
  check('再進來從第 6 題接著做，答過的不重考',
    new RegExp('^6 / ' + enTotal).test(await js(`document.getElementById('quizProgress').textContent`)) && !doneIds.includes(await js(`window.QuizDebug.id()`)),
    String(await js(`document.getElementById('quizProgress').textContent`)));
  for (let i = 5; i < enTotal; i++) { await enAnswer(i); await enNext(); }
  await sleep(400); await enLog();
  const enRight = Array.from({ length: enTotal }, (_, i) => i).filter((i) => i % 4).length;
  const enRec = JSON.parse(await js(`JSON.stringify(${ST}.tutorLog['school-en-20261206'])`));
  check('首次成績照每題第一次作答算（中途退出沒有灌高）',
    enRec.first && enRec.first.ok === enRight && enRec.first.total === enTotal && enRec.runs === 1 && !enRec.cur, JSON.stringify(enRec));
  await js(`document.getElementById('quizAgain').click()`);
  await sleep(500); await enLog();
  check('英文課從帶讀、26 題測驗到結果頁都沒有中文介面字', enMiss.length === 0, enMiss.slice(0, 12).join(' ｜ '));
  check('英文課的作答記在英文',
    await js(`(function(){ var t=${ST}.tlog, d=t[Object.keys(t).sort().pop()]; return d.english && d.english.import && d.english.import.n === ${enTotal}; })()`));
  // 剛開過英文課，再做國文課：科目要算國文、介面要回中文、手寫題要進逐題紀錄
  await js(`document.getElementById('tutorExit').click()`); await sleep(500);
  const before = JSON.parse(await js(`(function(){ var s=${ST}, t=s.tlog, d=Object.keys(t).sort().pop(); return JSON.stringify({ cn: ((t[d].chinese||{}).import||{}).n||0, en: t[d].english.import.n, w: s.wlog[d].length }); })()`));
  await js(`Array.from(document.querySelectorAll('#tutorCalList .card')).find(b => b.textContent.includes('2026-12-04')).click()`); await sleep(500);
  await js(`document.getElementById('tutorStart').click()`); await sleep(600);
  const cnBtns = await js(`['quizExit','quizPrev'].map(function(i){ return document.getElementById(i).textContent.trim(); }).join('|')`);
  check('英文課之後開國文課，固定按鈕還原成中文', !(await js(`window.UIEn.on()`)) && /離開/.test(cnBtns) && /上一題/.test(cnBtns), cnBtns);
  let cnN = 0, hwN = 0;
  for (let i = 0; i < 14; i++) {
    const hw = await js(`(function(){ var id=window.QuizDebug.id(); var it=window.APP_DATA.tutorCustom.filter(function(x){return x.id===id})[0];
      if (it.t==='write') { window.__hw.onComplete({ totalMistakes: 0 }); return 1; }
      document.querySelectorAll('#quizOptions .q-opt')[it.answer].click(); return 0; })()`);
    cnN++; hwN += hw;
    await sleep(150);
    if (hwN && cnN > 2) break;
    await js(`(function(){ var c=document.getElementById('quizChk'); if (c && !c.classList.contains('hidden')) document.querySelector('#quizChkOpts .q-opt').click(); window.QuizDebug.unlock(); document.getElementById('quizNext').click(); })()`);
    await sleep(250);
  }
  const after = JSON.parse(await js(`(function(){ var s=${ST}, t=s.tlog, d=Object.keys(t).sort().pop(); return JSON.stringify({ cn: t[d].chinese.import.n, en: t[d].english.import.n, w: s.wlog[d].length, hw: s.wlog[d].filter(function(x){return x.e.hw}).length, id: s.answers.slice(-${cnN}).every(function(a){return !!a.id}) }); })()`));
  check('先開英文課，國文作答仍算國文', after.cn === before.cn + cnN && after.en === before.en, JSON.stringify({ before, after, cnN }));
  check('手寫題也進逐題紀錄，答對的紀錄也有題目 id', hwN >= 1 && after.w === before.w + cnN && after.hw >= 1 && after.id, JSON.stringify(after));
  await js(`document.getElementById('quizExit').click()`); await sleep(500);
  await js(`document.getElementById('tutorExit').click()`); await sleep(500);
  check('離開英文課回到日曆就換回中文介面',
    await js(`!window.UIEn.on() && !document.getElementById('view-tutorcal').classList.contains('hidden') && /補習/.test(document.getElementById('view-tutorcal').textContent)`));
  // 今天先複習 10 題：直接把錯題設成到期（國文 13、英文 4），走中途離開 → 接著做 → 做完
  await js(`(function(){ var S='chinese-review-v1', s=JSON.parse(localStorage.getItem(S)); s.wrong=(s.wrong||[]).filter(function(w){return w.t!=='tutorCustom'}); delete s.tutorDue;
    var pick=function(sub,n){ var k=0; window.APP_TUTOR.forEach(function(t){ if ((t.subject||'chinese')===sub) t.qs.forEach(function(q){ if (q.t!=='write' && k<n) { k++; s.wrong.push({t:'tutorCustom',id:q.id,n:1,ok:0,due:'2026-01-01'}); } }); }); };
    pick('chinese',12); pick('english',4); var hw=[].concat.apply([],window.APP_TUTOR.map(function(t){return t.qs})).filter(function(q){return q.t==='write'})[0]; s.wrong.push({t:'tutorCustom',id:hw.id,n:1,ok:0,due:'2025-12-01'}); window.DueDebug.load(s); })()`);
  await sleep(200);
  const dueTxt = (k) => js(`(document.querySelector('#tutorDue [data-due="${k}"]') || {}).textContent || ''`);
  check('日曆最上面有「今天先複習」，國文英文分開', /國文：今天先複習 10 題/.test(await dueTxt('chinese')) && /英文：今天先複習 4 題/.test(await dueTxt('english')), await dueTxt('chinese') + await dueTxt('english'));
  let dueHw = '', dueBad = '', dueMoved = 0, badLeft = 1;
  const dueGo = async (k, n, box = 'tutorDue') => {
    await js(`document.querySelector('#${box} [data-due="${k}"]').click()`); await sleep(400);
    const head = await js(`document.getElementById('quizProgress').textContent`);
    for (let i = 0; i < n; i++) {
      // 選項會洗牌，依文字找正解。第一題選擇題故意答錯一次，手寫題用手寫完成
      const r = JSON.parse(await js(`(function(){ var id=window.QuizDebug.id(); var it=window.APP_DATA.tutorCustom.filter(function(x){return x.id===id})[0];
        if (it.t==='write') { window.__hw.onComplete({ totalMistakes: 0 }); return JSON.stringify({ id:id, hw:1 }); }
        var b=[].slice.call(document.querySelectorAll('#quizOptions .q-opt')), txt=function(x){ return x.replace(/\\s+/g,''); };
        var at=b.findIndex(function(x){ return txt(x.textContent).slice(-txt(it.options[it.answer]).length)===txt(it.options[it.answer]); });
        var bad=${badLeft} && ${JSON.stringify(k)}==='chinese';
        if (bad) b[(at+1)%b.length].click();
        document.querySelectorAll('#quizOptions .q-opt')[at].click();
        return JSON.stringify({ id:id, bad:bad?1:0, moved:at!==it.answer, at:at }); })()`)); await sleep(r.hw ? 300 : 60);
      if (r.hw) dueHw = r.id;
      if (r.bad) { dueBad = r.id; badLeft = 0; }
      if (r.moved) dueMoved++;
      if (k === 'english') await enLog();
      await js(`(function(){ var c=document.getElementById('quizChk'); if (!c.classList.contains('hidden')) document.querySelector('#quizChkOpts .q-opt').click(); window.QuizDebug.unlock(); document.getElementById('quizNext').click(); })()`); await sleep(80);
      if (k === 'english') await enLog();
    }
    return head;
  };
  const h1 = await dueGo('chinese', 4);
  await js(`document.getElementById('quizExit').click()`); await sleep(500);
  check('做 4 題離開回到日曆，顯示還有 6 題', /^1 \/ 10/.test(h1) && /還有 6 題/.test(await dueTxt('chinese')) && /到期錯題 9 題/.test(await dueTxt('chinese')), h1 + await dueTxt('chinese'));
  const h2 = await dueGo('chinese', 6);
  check('接著做剩下 6 題，結果頁說還剩幾題到期', /^1 \/ 6/.test(h2) && /到期錯題還有 3 題/.test(await js(`document.getElementById('quizResult').textContent`)), h2);
  const dueRec = JSON.parse(await js(`(function(){ var s=${ST}, f=function(id){ return s.wrong.filter(function(w){return w.t==='tutorCustom'&&w.id===id})[0]||{}; };
    var d=function(n){ var x=new Date(); x.setDate(x.getDate()+n); return x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2)+'-'+('0'+x.getDate()).slice(-2); };
    return JSON.stringify({ hw:f(${JSON.stringify(dueHw)}), bad:f(${JSON.stringify(dueBad)}), d1:d(1), d3:d(3), n:s.tutorDue.chinese.n }); })()`));
  check('手寫答對延 3 天、答錯明天再考，都算進今天 10 題', dueHw && dueBad && dueRec.n === 10 && dueRec.hw.ok === 1 && dueRec.hw.due === dueRec.d3 && dueRec.bad.n === 2 && dueRec.bad.ok === 0 && dueRec.bad.due === dueRec.d1, JSON.stringify(dueRec));
  check('重考時選項順序會換', dueMoved > 0, String(dueMoved));
  await js(`document.getElementById('quizAgain').click()`); await sleep(500);
  check('做完顯示完成，還能多練', /國文：今天的複習做完了/.test(await dueTxt('chinese')) && /再做 3 題/.test(await dueTxt('chinese')), await dueTxt('chinese'));
  enMiss.length = 0;
  await dueGo('english', 4);
  check('英文的今天先複習整頁英文', await js(`window.UIEn.on()`) && enMiss.length === 0, enMiss.slice(0, 8).join(' ｜ '));
  await js(`document.getElementById('quizAgain').click()`); await sleep(500);
  check('回日曆換回中文，英文清空後按鈕停用', !(await js(`window.UIEn.on()`)) && await js(`document.querySelector('#tutorDue [data-due="english"]').disabled`), await dueTxt('english'));
  await js(`document.getElementById('tutorCalExit').click()`);
  await sleep(600);
  check('日曆返回會回到匯入題庫大選單',
    await js(`!document.getElementById('view-imphome').classList.contains('hidden')`));
  // 選科目頁的「今天先複習」卡（2026-12-09 Tony 選 A）：今天還沒做完才出現，離開回選科目、換回中文
  await js(`(function(){ var s=JSON.parse(localStorage.getItem('chinese-review-v1')); s.wrong.forEach(function(w){ if (w.t==='tutorCustom') { w.due='2026-01-01'; w.ok=0; } }); delete s.tutorDue; s.tutorDueLog={}; for (var i=0;i<35;i++) s.tutorDueLog['2025-0'+(1+(i>>4))+'-'+String(10+(i%16))]={chinese:{n:1,ok:1}}; (s.tlog=s.tlog||{})[(function(){ var d=new Date(); d.setDate(d.getDate()-1); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); })()]={chinese:{daily:{ms:1,n:1,ok:1}}}; window.DueDebug.load(s); })()`);
  await js(`window.NavDebug.go('subject')`); await sleep(500);
  const sdTxt = (k) => js(`(document.querySelector('#subjDue [data-due="${k}"]') || {}).textContent || ''`);
  check('選科目頁有國文、英文的今天先複習卡', /國文：今天先複習 10 題/.test(await sdTxt('chinese')) && /英文：今天先複習 4 題/.test(await sdTxt('english')), await sdTxt('chinese') + await sdTxt('english'));
  await dueGo('chinese', 3, 'subjDue');
  await js(`document.getElementById('quizExit').click()`); await sleep(500);
  check('中途離開回到選科目頁，卡片顯示還有 7 題', await js(`!document.getElementById('view-subject').classList.contains('hidden')`) && /還有 7 題/.test(await sdTxt('chinese')), await sdTxt('chinese'));
  enMiss.length = 0;
  await dueGo('english', 4, 'subjDue');
  await enLog();
  check('從選科目頁做英文也是整頁英文（含結果頁，沒有漏翻）', await js(`window.UIEn.on()`) && enMiss.length === 0, enMiss.slice(0, 8).join(' ｜ '));
  check('英文結果頁的按鈕寫 Back to subjects', /Back to subjects/.test(await js(`document.getElementById('quizAgain').textContent`)), await js(`document.getElementById('quizAgain').textContent`));
  const tdl = JSON.parse(await js(`JSON.stringify((JSON.parse(localStorage.getItem('chinese-review-v1')).tutorDueLog || {}))`));
  const tdlDay = tdl[Object.keys(tdl).sort().pop()] || {};
  check('tutorDueLog 本機寫入就只留 30 天', Object.keys(tdl).length === 30, Object.keys(tdl).length);
  check('今天先複習每天每科記題數與答對數（#W7HN）', tdlDay.english && tdlDay.english.n === 4 && tdlDay.chinese && tdlDay.chinese.n === 3 && tdlDay.english.ok <= tdlDay.english.n, JSON.stringify(tdlDay));
  await js(`document.getElementById('quizAgain').click()`); await sleep(500);
  check('英文做完回選科目頁、換回中文、英文卡收起來', await js(`!document.getElementById('view-subject').classList.contains('hidden')`) && !(await js(`window.UIEn.on()`)) && (await sdTxt('english')) === '', await sdTxt('english'));
  // 久沒練（2026-12-16 Tony 選 A）：隔 8 天回來先出 5 題、挑錯最多次的，做完卡片留著問要不要再 5 題，滿 10 題才收
  await js(`(function(){ var s=JSON.parse(localStorage.getItem('chinese-review-v1')), d=new Date(); d.setDate(d.getDate()-8);
    var k=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
    s.tlog={}; s.tlog[k]={chinese:{daily:{ms:1,n:1,ok:1}}}; s.answers=[]; s.daily={}; s.gen={}; s.tutorDueLog={}; delete s.tutorDue;
    s.wrong=s.wrong.filter(function(w){return w.t!=='tutorCustom'}); var i=0;
    window.APP_TUTOR.forEach(function(t){ if ((t.subject||'chinese')==='chinese') t.qs.forEach(function(q){ if (q.t!=='write' && i<14) { i++; s.wrong.push({t:'tutorCustom',id:q.id,n:i>9?7:1,ok:0,due:'2026-01-01'}); } }); });
    window.DueDebug.load(s); window.NavDebug.go('subject'); })()`); await sleep(500);
  check('隔 8 天沒練，今天先複習只出 5 題', /國文：今天先複習 5 題/.test(await sdTxt('chinese')), await sdTxt('chinese'));
  await js.shot('back5');
  const b5 = await dueGo('chinese', 5, 'subjDue');
  const b5n = await js(`JSON.parse(localStorage.getItem('chinese-review-v1')).wrong.filter(function(w){return w.t==='tutorCustom'&&w.ok===1&&w.n===7}).length`);
  check('先出的 5 題都是錯最多次的', /^1 \/ 5/.test(b5) && b5n === 5, b5 + ' ' + b5n);
  await js(`document.getElementById('quizAgain').click()`); await sleep(500);
  check('做完 5 題，卡片寫做完了、想多練再做 5 題', /今天的複習做完了，想多練再做 5 題/.test(await sdTxt('chinese')), await sdTxt('chinese'));
  await js.shot('back5-done');
  const b6 = await dueGo('chinese', 5, 'subjDue');
  await js(`document.getElementById('quizAgain').click()`); await sleep(500);
  check('再做 5 題，滿 10 題卡片就收起來', /^1 \/ 5/.test(b6) && (await sdTxt('chinese')) === '', b6 + await sdTxt('chinese'));
  // 錯題都沒到期：今天先複習卡不出現；留 4 題給家長頁「已連對 2 次」（國文 2/3、英文 0/1）
  // 平常份量 10 題、今天已做 12 題再開：補到下一個 10 的倍數＝8 題，畫面寫 1 / 8（夜檢 12/16）
  await js(`(function(){ var s=JSON.parse(localStorage.getItem('chinese-review-v1')), f=function(n){ var d=new Date(); d.setDate(d.getDate()-n); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); };
    s.tlog={}; s.tlog[f(1)]={chinese:{daily:{ms:1,n:1,ok:1}}}; s.tutorDue={chinese:{d:f(0),n:12}}; s.tutorDueLog={};
    s.wrong=s.wrong.filter(function(w){return w.t!=='tutorCustom'}); var i=0;
    window.APP_TUTOR.forEach(function(t){ if ((t.subject||'chinese')==='chinese') t.qs.forEach(function(q){ if (q.t!=='write' && i<14) { i++; s.wrong.push({t:'tutorCustom',id:q.id,n:1,ok:0,due:'2026-01-01'}); } }); });
    window.DueDebug.load(s); })()`); await sleep(300);
  const b8 = await dueGo('chinese', 1);
  check('今天做過 12 題再開，出 8 題（1 / 8）', /^1 \/ 8/.test(b8), b8);
  await js.shot('due-1of8');
  await js(`document.getElementById('quizExit').click()`); await sleep(400);
  await js(`(function(){ var s=JSON.parse(localStorage.getItem('chinese-review-v1')); s.wrong=s.wrong.filter(function(w){return w.t!=='tutorCustom'});
    var qs=function(sub){ return [].concat.apply([],window.APP_TUTOR.filter(function(t){return (t.subject||'chinese')===sub}).map(function(t){return t.qs})); };
    var c=qs('chinese'), e=qs('english'); [[c[0],2],[c[1],0],[c[2],3],[e[0],0]].forEach(function(x){ s.wrong.push({t:'tutorCustom',id:x[0].id,n:1,ok:x[1],due:'2099-01-01'}); });
    window.DueDebug.load(s); })()`);
  await js(`window.NavDebug.go('subject')`); await sleep(400);
  check('沒有到期錯題就不出現今天先複習卡', await js(`document.querySelectorAll('#subjDue [data-due]').length === 0`));
  // 最近一堂還沒做完的課（2026-12-11 Tony 選 A）：選科目頁一張卡，點了直接開那堂
  const todoWant = await js(`(function(){ var tl=JSON.parse(localStorage.getItem('chinese-review-v1')).tutorLog||{}, d=new Date(), td=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
    var l=window.APP_TUTOR.filter(function(t){ var r=tl[t.id]; return t.date<=td && !(r&&r.runs&&r.total); }).sort(function(a,b){return a.date<b.date?1:-1}); return l.length?l[0].id:''; })()`);
  const todoCards = await js(`[].map.call(document.querySelectorAll('#subjDue [data-todo]'), function(c){return c.dataset.todo}).join(',')`);
  check('選科目頁有一張「還沒做完的課」卡，是日期最近、還沒測驗的那堂', !!todoWant && todoCards === todoWant, todoWant + ' vs ' + todoCards);
  await js(`document.querySelector('#subjDue [data-todo]').click()`); await sleep(500);
  const todoTitle = await js(`(window.APP_TUTOR.filter(function(t){return t.id===${JSON.stringify(todoWant)}})[0]||{}).title`);
  check('點了直接打開那一堂', await js(`!document.getElementById('view-tutor').classList.contains('hidden')`) && (await js(`document.getElementById('tutorTitle').textContent`)).includes(todoTitle), todoTitle);
  const todoEn = await js(`(window.APP_TUTOR.filter(function(t){return t.id===${JSON.stringify(todoWant)}})[0]||{}).subject === 'english'`);
  if (todoEn) { enMiss.length = 0; await enLog(); check('從卡片開英文課也是整頁英文、沒有漏翻', await js(`window.UIEn.on()`) && enMiss.length === 0, enMiss.slice(0, 8).join(' ｜ ')); }
  await js(`document.getElementById('tutorExit').click()`); await sleep(400);
  check('從卡片開的課，離開回到選科目頁（夜檢 12/11）', await js(`!document.getElementById('view-subject').classList.contains('hidden')`));
  check('回選科目頁介面換回中文', !(await js(`window.UIEn.on()`)));
  // 三種狀態（夜檢 12/11）：沒有補習紀錄不出卡；有未完成的課出卡＋另有 N 堂；全部做完不出卡；點開測驗沒答題不算做到一半
  const todoSet = (fn) => js(`(function(){ var s=JSON.parse(localStorage.getItem('chinese-review-v1')); var d=new Date(), td=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
    var past=window.APP_TUTOR.filter(function(t){return t.date<=td}).sort(function(a,b){return a.date<b.date?1:-1}); s.tutorLog=(${fn})(past); window.DueDebug.load(s); window.NavDebug.go('subject'); return past.length; })()`);
  const todoTxt = () => js(`[].map.call(document.querySelectorAll('#subjDue [data-todo]'), function(c){return c.textContent}).join('|')`);
  await todoSet(`function(){ return {}; }`); await sleep(400);
  check('沒有補習紀錄的帳號不出「還沒做完的課」卡', (await todoTxt()) === '', await todoTxt());
  await todoSet(`function(p){ var L={}; L[p[1].id]={skip:1,skipAt:5}; return L; }`); await sleep(400);
  check('只有家長標「不用補」的空紀錄也不出卡（夜檢 12/16）', (await todoTxt()) === '', await todoTxt());
  const pastN = await todoSet(`function(p){ var L={}; L[p[0].id]={runs:0,best:0,last:0,total:0,ts:'',read:true,seg:99,cur:{o:['x'],a:{}}}; return L; }`); await sleep(400);
  const tt2 = await todoTxt();
  check('有未完成的課出卡、寫另有幾堂未完', tt2 !== '' && (pastN < 2 || tt2.includes('另有 ' + (pastN - 1) + ' 堂未完')), tt2);
  check('點開測驗沒答題不算「測驗做到一半」', /複習完了，還沒測驗/.test(tt2) && !/做到一半/.test(tt2), tt2);
  check('標題已有日期就不再前綴日期', !/\d\d\/\d\d (吳敏男國文\d{8}|School English \d{4}-)/.test(tt2), tt2);
  await todoSet(`function(p){ var L={}; p.forEach(function(t){ L[t.id]={runs:1,best:1,last:1,total:1,ts:'2026-12-01'}; }); return L; }`); await sleep(400);
  check('全部做完就不出卡', (await todoTxt()) === '', await todoTxt());
  // 家長標「這堂不用補」→ 提醒卡換下一堂；恢復就回來（2026-12-16 Tony 選 A）
  await todoSet(`function(p){ var L={}; L[p[0].id]={runs:0,best:0,last:0,total:0,ts:'',seg:1,skip:1,skipAt:5}; return L; }`); await sleep(400);
  const skId = await js(`window.APP_TUTOR.filter(function(t){ return t.date<=new Date(Date.now()+288e5).toISOString().slice(0,10); }).sort(function(a,b){return a.date<b.date?1:-1})[0].id`);
  const todoId = () => js(`(document.querySelector('#subjDue [data-todo]') || {dataset:{}}).dataset.todo || ''`);
  check('標了不用補的課不出現在提醒卡', (await todoId()) !== '' && (await todoId()) !== skId, await todoId());
  // 只剩英文課沒做：從卡片開也要整頁英文、離開回選科目頁並還原中文
  await todoSet(`function(p){ var L={}; p.forEach(function(t){ if (t.subject!=='english') L[t.id]={runs:1,best:1,last:1,total:1,ts:'2026-12-01'}; }); return L; }`); await sleep(400);
  if (await js(`!!document.querySelector('#subjDue [data-todo^="school-en"]')`)) {
    enMiss.length = 0;
    await js(`document.querySelector('#subjDue [data-todo]').click()`); await sleep(500); await enLog();
    check('從卡片開英文課是整頁英文、沒有漏翻', await js(`window.UIEn.on()`) && enMiss.length === 0, enMiss.slice(0, 8).join(' ｜ '));
    await js(`document.getElementById('tutorExit').click()`); await sleep(400);
    check('英文課離開回選科目頁、換回中文', await js(`!document.getElementById('view-subject').classList.contains('hidden')`) && !(await js(`window.UIEn.on()`)));
  } else check('只剩英文課時卡片是英文課', false, await todoTxt());

  await js(`window.NavDebug.go('home')`);
  await sleep(400);
  await js(`document.querySelector('.card[data-go="progress"]').click()`);
  await sleep(800);
  await js(`(function(){ var b = document.querySelector('#progBody .pt-open'); if (b) b.click(); })()`);
  await sleep(1400);
  check('家長／老師檢視看得到匯入題庫那一區',
    /匯入題庫/.test(await js(`document.getElementById('parentBody').textContent`)));
  const okRow = await js(`(document.querySelector('#parentBody [data-tutor-ok]') || {}).textContent || ''`);
  check('家長檢視有「補習錯題已連對 2 次」國文 2/3、英文 0/1', /國文 2\/3 題/.test(okRow) && /英文 0\/1 題/.test(okRow), okRow);
  // 家長頁的按鈕：自己的帳號直接存；看孩子的帳號走 /api/tutor-skip，失敗要講、按鈕要復原
  const sk = (p) => js(`(function(){ var b=document.querySelector('#parentBody [data-skip]'); return ${p}; })()`);
  const skLog = () => js(`JSON.stringify((JSON.parse(localStorage.getItem('chinese-review-v1')).tutorLog||{})[document.querySelector('#parentBody [data-skip]').dataset.skip]||{})`);
  check('做完的課沒有「這堂不用補」鈕', await js(`(function(){ var L=JSON.parse(localStorage.getItem('chinese-review-v1')).tutorLog; return [].every.call(document.querySelectorAll('#parentBody [data-skip]'), function(b){ var r=L[b.dataset.skip]; return !(r&&r.runs&&r.total); }); })()`));
  const t0 = await sk('b.textContent');
  if (t0 === '恢復') { await sk('b.click()'); await sleep(100); }
  await sk(`b.closest('.prog-row').scrollIntoView({block:'center'})`); await js.shot('skip-before');
  await sk('b.click()'); await sleep(150);
  check('按「這堂不用補」存進紀錄、鈕變「恢復」', (await sk('b.textContent')) === '恢復' && /"skip":1/.test(await skLog()), await skLog());
  await js.shot('skip-after');
  await sk('b.click()'); await sleep(150);
  check('按「恢復」就取消', (await sk('b.textContent')) === '這堂不用補' && /"skip":0/.test(await skLog()), await skLog());
  // 家長看孩子的帳號（唯讀授權）：標記走 /api/tutor-skip，不碰自己的紀錄；失敗要講、鈕要復原
  await js(`(function(){ var mine=JSON.parse(localStorage.getItem('chinese-review-v1')); var kid=JSON.parse(JSON.stringify(mine)); kid.tutorLog={}; window.__kid=kid;
    window.__calls=[]; window.__skipFail=0; window.__realXHR=window.XMLHttpRequest;
    window.CloudSync=Object.assign({}, window.CloudSync||{}, { signedIn:function(){return true}, token:function(){return 't'}, apiBase:'https://x.test' });
    window.XMLHttpRequest=function(){ var me=this; me.open=function(m,u){me.m=m;me.u=u}; me.setRequestHeader=function(){}; me.send=function(b){ window.__calls.push([me.m,me.u,b]); var r, st=200;
      if (/api\\/grants/.test(me.u)) r={granted:[],received:[{ownerEmail:'kid@example.com',role:'viewer'}]};
      else if (/tutor-skip/.test(me.u)) { if (window.__skipFail) { st=500; r={error:'boom'}; } else r={skip:JSON.parse(b).skip?1:0,skipAt:9}; }
      else r={blob:{'chinese-review-v1':JSON.stringify(kid)}};
      me.status=st; me.responseText=JSON.stringify(r); setTimeout(function(){me.onload()},20); }; };
    window.NavDebug.go('home'); document.querySelector('.card[data-go="progress"]').click(); })()`); await sleep(600);
  await js(`document.querySelector('#progBody .pt-open').click()`); await sleep(500);
  await js(`[].filter.call(document.querySelectorAll('#parentBody button'), function(b){ return /kid@example/.test(b.textContent); })[0].click()`); await sleep(600);
  check('孩子沒用過補習複習就不畫「這堂不用補」鈕（夜檢 12/16）', await js(`!document.querySelector('#parentBody [data-skip]') && /kid@example/.test(document.getElementById('parentBody').textContent)`));
  await js.shot('skip-unused');
  await js(`(function(){ window.__kid.tutorLog[window.APP_TUTOR[0].id]={runs:0,best:0,last:0,total:0,ts:'',seg:1,act:5}; window.NavDebug.go('home'); document.querySelector('.card[data-go="progress"]').click(); })()`); await sleep(600);
  await js(`document.querySelector('#progBody .pt-open').click()`); await sleep(500);
  await js(`[].filter.call(document.querySelectorAll('#parentBody button'), function(b){ return /kid@example/.test(b.textContent); })[0].click()`); await sleep(600);
  const own = await js(`localStorage.getItem('chinese-review-v1')`);
  await sk('b.click()'); await sleep(200);
  const call = JSON.parse(await js(`JSON.stringify(window.__calls.filter(function(c){return /tutor-skip/.test(c[1])}).pop()||[])`));
  check('看孩子的帳號按「這堂不用補」走後端、鈕變「恢復」', call[0] === 'POST' && /owner=kid%40example\.com/.test(call[1]) && JSON.parse(call[2]).skip === true && (await sk('b.textContent')) === '恢復', JSON.stringify(call));
  const tl0 = (x) => JSON.stringify(JSON.parse(x).tutorLog);
  check('家長自己的紀錄沒被動到', tl0(own) === tl0(await js(`localStorage.getItem('chinese-review-v1')`)));
  await js(`window.__skipFail=1`); await sk('b.click()'); await sleep(300);
  check('存失敗會講、鈕維持原狀', (await sk('b.textContent')) === '恢復' && !(await sk('b.disabled')) && /沒有存成功/.test(await js(`document.body.textContent`)));
  await js(`window.XMLHttpRequest=window.__realXHR`);
  check('這一段流程沒有未捕捉的 JS 錯誤', (await js(`(window.__errs || []).join(' | ')`)) === '',
    await js(`(window.__errs || []).join(' | ')`));
});

/* ---------- 13. 手寫練習：換年級之後舊的「依課練習」範圍不能把題目濾成空 ---------- */
console.log('手寫練習（換年級）');
await session(8757, 9357, { seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grade: 6, extra: [], grades: [6], onboarded: true, subject: 'chinese',
  writeLesson: '四上|第1課', term: '全',
  streak: { last: '', days: 0 }, leitner: {}, wrong: [], units: {} }));` },
async (js) => {
  await js(`window.NavDebug.go('home')`);
  await sleep(400);
  await js(`document.querySelector('.card[data-go="write"]').click()`);
  await sleep(900);
  check('六年級進得了手寫練習（不會被舊的課次篩成空）',
    await js(`!document.getElementById('view-write').classList.contains('hidden')`),
    String(await js(`(document.querySelector('.ui-dialog') || {}).textContent || ''`)).slice(0, 60));
  check('舊的課次選擇已自動清掉',
    await js(`(JSON.parse(localStorage.getItem('chinese-review-v1')).writeLesson || '') === ''`));
  check('這一段流程沒有未捕捉的 JS 錯誤', (await js(`(window.__errs || []).join(' | ')`)) === '',
    await js(`(window.__errs || []).join(' | ')`));
});

/* ---------- 14. 字級調整（主題面板） ---------- */
console.log('字級調整');
await session(8761, 9361, {}, async (js) => {
  await js(`window.NavDebug.go('home')`);
  await sleep(300);
  await js(`document.getElementById('themeBtn').click()`);
  await sleep(300);
  check('主題面板有字級調整列', await js(`!!document.getElementById('fsPlus')`));
  await js(`document.getElementById('fsPlus').click()`);
  await sleep(200);
  check('按 Ａ＋ 之後整站字級變大',
    await js(`document.documentElement.style.fontSize`) === '110%',
    String(await js(`document.documentElement.style.fontSize`)));
  check('字級有存起來',
    await js(`localStorage.getItem('chinese-fontsize')`) === '110');
  await js(`document.getElementById('fsMinus').click()`);
  await sleep(200);
  check('按 Ａ− 回得到 100%（不會偏掉級距）',
    await js(`document.getElementById('fsVal').textContent`) === '100%',
    String(await js(`document.getElementById('fsVal').textContent`)));
  check('這一段流程沒有未捕捉的 JS 錯誤', (await js(`(window.__errs || []).join(' | ')`)) === '',
    await js(`(window.__errs || []).join(' | ')`));
});

/* ---------- 15. 語文常識帶讀（國語專屬獨立一區） ---------- */
console.log('語文常識帶讀（國語）');
await session(8762, 9362, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grade: 1, extra: [], grades: [1], onboarded: true, subject: 'chinese',
  stats: {}, streak: { last: '', days: 0 }, leitner: {}, wrong: [], units: {}, lit: {} }));` },
async (js) => {
  await js(`window.NavDebug.go('home')`);
  await sleep(300);
  check('國語首頁看得到語文常識帶讀', await js(`!!document.querySelector('.card[data-go="lit"]')`));
  await js(`document.querySelector('.card[data-go="lit"]').click()`);
  await sleep(700);
  const n = await js(`document.querySelectorAll('#litList .unit-item').length`);
  check('列出這個年級的語文常識篇目', n >= 5, String(n));
  await js(`document.querySelectorAll('#litList .unit-item')[0].click()`);
  await sleep(400);
  check('點進去就是帶讀畫面',
    await js(`!document.getElementById('view-read').classList.contains('hidden')`));
  const segs = await js(`(function(){ var T = window.APP_TEXTS, k = Object.keys(T).filter(function(x){
    return x.indexOf('chinese|1|') === 0; }).sort()[0]; window.__litKey = k; return T[k].segs.length; })()`);
  check('段落數與資料一致',
    await js(`document.querySelectorAll('#readDots .cdot').length`) === segs, String(segs));
  for (let i = 0; i < segs; i++) {
    await js(`(function(){ var a = window.APP_TEXTS[window.__litKey].segs[${i}].q.answer;
      var o = document.querySelectorAll('#readCheck .ck-opt'); if (o[a]) o[a].click(); })()`);
    await sleep(180);
    await js(`document.getElementById('readNext').click()`);
    await sleep(300);
  }
  check('讀完回到語文常識列表（不是概念卡也不是測驗）',
    await js(`!document.getElementById('view-lit').classList.contains('hidden')`));
  check('讀完的那一篇打勾',
    await js(`document.querySelectorAll('#litList .unit-item.done').length`) >= 1);
  check('這一段流程沒有未捕捉的 JS 錯誤', (await js(`(window.__errs || []).join(' | ')`)) === '',
    await js(`(window.__errs || []).join(' | ')`));
});

/* ---------- 17. 歷屆學測：整卷作答 → 交卷 → 成績單（2026-08-31 Tony 指定的新大項） ---------- */
console.log('歷屆試題（整卷作答）');
await session(8763, 9363, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grade: 12, extra: [], grades: [12], onboarded: true, subject: 'chinese',
  stats: {}, streak: { last: '', days: 0 }, leitner: {}, wrong: [], units: {} }));` },
async (js) => {
  await js(`window.NavDebug.go('subject')`);
  await sleep(400);
  check('科目頁有「歷屆試題」這個大項',
    await js(`!![].slice.call(document.querySelectorAll('#subjectCards .card'))
      .filter(function(x){ return /歷屆試題/.test(x.textContent); })[0]`));
  await js(`(function(){ var b = [].slice.call(document.querySelectorAll('#subjectCards .card'))
    .filter(function(x){ return /歷屆試題/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(1500);
  check('進得了歷屆試題，列得出年份與卷子',
    await js(`document.querySelectorAll('#examYears .chip').length`) >= 1 &&
    await js(`document.querySelectorAll('#examList .card').length`) >= 1,
    await js(`document.getElementById('examList').textContent`));
  check('進去可以選升高中或升大學（2026-09-01 Tony）',
    await js(`document.querySelectorAll('#examStages .chip').length`) === 2,
    await js(`document.getElementById('examStages').textContent`));
  check('高中生預設在升大學那一區',
    await js(`!!document.querySelector('#examStages .chip.active') &&
      /升大學/.test(document.querySelector('#examStages .chip.active').textContent)`),
    await js(`(document.querySelector('#examStages .chip.active')||{}).textContent`));
  check('列表頁有作答時限的設定', await js(`document.querySelectorAll('#examLimitRow .chip').length`) >= 3,
    await js(`document.getElementById('examLimitRow').textContent`));
  await js(`(function(){ var b = [].slice.call(document.querySelectorAll('#examLimitRow .chip'))
    .filter(function(x){ return /30 分/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(300);
  check('選了時限會存進 state', await js(`(function(){
    var s = JSON.parse(localStorage.getItem('chinese-review-v1')); return String(s.examLimit); })()`) === '30');
  // 直接開卷（openExam 會跳確認框，測試改用 UIDialog 的自動確認）
  await js(`(function(){ window.__oldConfirm = window.UIDialog.confirm;
    window.UIDialog.confirm = function(msg, cb){ cb(); }; })()`);
  await js(`document.querySelectorAll('#examList .card')[0].click()`);
  await sleep(1500);
  check('開卷後進入整卷作答畫面',
    await js(`!document.getElementById('view-exam').classList.contains('hidden')`));
  check('限時模式是倒數計時', /剩/.test(await js(`document.getElementById('examClock').textContent`)),
    await js(`document.getElementById('examClock').textContent`));
  check('還沒寫完時看不到交卷鍵',
    await js(`document.getElementById('examSubmit').classList.contains('hidden')`) === true,
    await js(`document.getElementById('examSubmitHint').textContent`));
  const cells = await js(`document.querySelectorAll('#examNav .exam-cell').length`);
  check('題號導覽列出整卷題目', cells >= 30, String(cells));
  check('作答中不顯示解析與對錯',
    await js(`document.getElementById('examOpts').querySelectorAll('.correct, .wrongpick').length`) === 0);
  // 每題都照正解作答（多選題要把每個正確選項都點下去），交卷應該滿分
  await js(`(function(){
    var p = window.APP_EXAM_PAPERS['115-chinese'];
    window.__total = p.qs.length;
    return p.qs.length; })()`);
  const total = await js(`window.__total`);
  for (let i = 0; i < total; i++) {
    await js(`(function(){
      var cells = document.querySelectorAll('#examNav .exam-cell');
      if (cells[${i}]) cells[${i}].click(); })()`);
    await sleep(60);
    await js(`(function(){
      var p = window.APP_EXAM_PAPERS['115-chinese'], q = p.qs[${i}];
      var opts = document.querySelectorAll('#examOpts .q-opt');
      var want = Array.isArray(q.a) ? q.a : [q.a];
      want.forEach(function(k){ if (opts[k]) opts[k].click(); }); })()`);
    await sleep(60);
  }
  check('全部寫完後交卷鍵才出現',
    await js(`document.getElementById('examSubmit').classList.contains('hidden')`) === false);
  check('全部作答後交卷鍵不再提示未作答',
    !/沒作答/.test(await js(`document.getElementById('examSubmit').textContent`)),
    await js(`document.getElementById('examSubmit').textContent`));
  await js(`document.getElementById('examSubmit').click()`);
  await sleep(900);
  const res = await js(`document.getElementById('examResult').textContent`);
  check('交卷後出現成績單', /成績單/.test(res), res.slice(0, 60));
  check('照正解作答＝滿分 80 分', /80\s*／\s*80/.test(res.replace(/\s+/g, ' ')), res.slice(0, 80));
  const rv = await js(`document.getElementById('examReview').textContent`);
  check('成績單附逐題檢討與解析', /逐題檢討/.test(rv) && /正解/.test(rv), rv.slice(0, 60));
  check('成績存進 state，回列表看得到最佳成績', await js(`(function(){
    var s = JSON.parse(localStorage.getItem('chinese-review-v1'));
    return !!(s.examRuns && s.examRuns['115-chinese'] && s.examRuns['115-chinese'].best); })()`));
  await js(`(function(){ if (window.__oldConfirm) window.UIDialog.confirm = window.__oldConfirm; })()`);
  check('這一段流程沒有未捕捉的 JS 錯誤', (await js(`(window.__errs || []).join(' | ')`)) === '',
    await js(`(window.__errs || []).join(' | ')`));
});

/* ---------- 17b. 數學卷的選填題（2026-09-01 新增 type:'fill'） ---------- */
console.log('歷屆試題：數學卷的選填題');
await session(8765, 9365, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grade: 12, extra: [], grades: [12], onboarded: true, subject: 'chinese',
  examLimit: 'none', stats: {}, streak: { last: '', days: 0 }, leitner: {}, wrong: [], units: {} }));` },
async (js) => {
  await js(`window.NavDebug.go('subject')`);
  await sleep(400);
  await js(`(function(){ var b = [].slice.call(document.querySelectorAll('#subjectCards .card'))
    .filter(function(x){ return /歷屆試題/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(1800);
  await js(`(function(){ window.__oldConfirm = window.UIDialog.confirm;
    window.UIDialog.confirm = function(msg, cb){ cb(); }; })()`);
  // 直接開 115 數學A（選填題最多的一卷）
  check('列表裡找得到數學卷',
    await js(`[].slice.call(document.querySelectorAll('#examList .card'))
      .filter(function(x){ return /數學/.test(x.textContent); }).length`) >= 1,
    await js(`document.getElementById('examList').textContent.slice(0, 120)`));
  await js(`(function(){ var b = [].slice.call(document.querySelectorAll('#examList .card'))
    .filter(function(x){ return /數學Ａ/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(1800);
  check('開得了數學卷', await js(`!document.getElementById('view-exam').classList.contains('hidden')`) &&
    await js(`(window.APP_EXAM_PAPERS['115-matha']||{}).id`) === '115-matha');
  // 跳到第 13 題（選填題）
  await js(`(function(){
    var p = window.APP_EXAM_PAPERS['115-matha'];
    var k = 0; p.qs.forEach(function(q, i){ if (q.n === 13) k = i; });
    document.querySelectorAll('#examNav .exam-cell')[k].click(); })()`);
  await sleep(300);
  const cellN = await js(`document.querySelectorAll('#examOpts .exam-fill-cell input').length`);
  check('選填題畫出填答格（不是選項按鈕）', cellN === 3 &&
    await js(`document.querySelectorAll('#examOpts .q-opt').length`) === 0, String(cellN));
  check('題型標籤顯示選填題', /選填題/.test(await js(`document.getElementById('examTag').textContent`)),
    await js(`document.getElementById('examTag').textContent`));
  // 每一題都照正解作答（選填題把每一格填進去），交卷應該滿分
  await js(`(function(){ window.__total = window.APP_EXAM_PAPERS['115-matha'].qs.length; })()`);
  const totalM = await js(`window.__total`);
  for (let i = 0; i < totalM; i++) {
    await js(`(function(){ document.querySelectorAll('#examNav .exam-cell')[${i}].click(); })()`);
    await sleep(50);
    await js(`(function(){
      var q = window.APP_EXAM_PAPERS['115-matha'].qs[${i}];
      if (q.type === 'fill') {
        var ins = document.querySelectorAll('#examOpts .exam-fill-cell input');
        q.a.forEach(function(v, k){
          if (!ins[k]) return;
          ins[k].value = v;
          ins[k].dispatchEvent(new Event('input', { bubbles: true }));
        });
      } else {
        var opts = document.querySelectorAll('#examOpts .q-opt');
        var want = Array.isArray(q.a) ? q.a : [q.a];
        want.forEach(function(k){ if (opts[k]) opts[k].click(); });
      } })()`);
    await sleep(50);
  }
  check('選填題也算進「全部寫完」，交卷鍵才出現',
    await js(`document.getElementById('examSubmit').classList.contains('hidden')`) === false,
    await js(`document.getElementById('examSubmitHint').textContent`));
  await js(`document.getElementById('examSubmit').click()`);
  await sleep(900);
  const resM = await js(`document.getElementById('examResult').textContent`);
  check('照正解作答＝滿分 88 分（含 5 題選填）',
    /88\s*／\s*88/.test(resM.replace(/\s+/g, ' ')), resM.slice(0, 80));
  const rvM = await js(`document.getElementById('examReview').textContent`);
  check('逐題檢討看得到選填題的正解', /9 1 0/.test(rvM), rvM.slice(0, 200));
  await js(`(function(){ if (window.__oldConfirm) window.UIDialog.confirm = window.__oldConfirm; })()`);
  check('數學卷這一段沒有未捕捉的 JS 錯誤', (await js(`(window.__errs || []).join(' | ')`)) === '',
    await js(`(window.__errs || []).join(' | ')`));
});

/* ---------- 18. 康軒版：選版本 → 系列 → 課 → 單元 → 重點整理 → 20 題練習（2026-09-12 Tony 交辦） ---------- */
console.log('康軒版單元式練習');
await session(8765, 9365, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grade: 5, extra: [], grades: [5], onboarded: true, subject: 'chinese',
  stats: {}, streak: { last: '', days: 0 }, leitner: {}, wrong: [], units: {} }));` },
async (js) => {
  await js(`window.NavDebug.go('subject')`);
  await sleep(400);
  // 點國語 → 應該先問版本，而不是直接進首頁
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('#subjectCards .card'))
    .filter(function(x){ return /國語/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(900);
  check('點科目後先出現「選擇版本」這一層',
    await js(`!document.getElementById('view-edition').classList.contains('hidden')`),
    await js(`document.getElementById('editionTitle').textContent`));
  check('版本有「課綱自編版」與「康軒版」',
    /課綱自編版/.test(await js(`document.getElementById('editionCards').textContent`)) &&
    /康軒版/.test(await js(`document.getElementById('editionCards').textContent`)));
  // 課綱自編版＝原本的首頁，行為不能被動到
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('#editionCards .card'))
    .filter(function(x){ return /課綱自編版/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(600);
  check('選「課綱自編版」會進原本的首頁',
    await js(`!document.getElementById('view-home').classList.contains('hidden')`));
  // 2026-09-13 Tony：「進入課綱自編版後沒有返回鍵」
  check('首頁有「回版本選擇」的返回列',
    await js(`!document.getElementById('homeEditionBar').classList.contains('hidden')`) &&
    /換版本/.test(await js(`document.getElementById('homeEditionBar').textContent`)),
    await js(`document.getElementById('homeEditionBar').textContent`));
  await js(`document.getElementById('homeEditionBar').click()`);
  await sleep(500);
  check('按了會回到版本選擇頁',
    await js(`!document.getElementById('view-edition').classList.contains('hidden')`));
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('#editionCards .card'))
    .filter(function(x){ return /課綱自編版/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(500);
  await js(`window.NavDebug.go('edition')`);
  await sleep(400);
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('#editionCards .card'))
    .filter(function(x){ return /康軒版/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(1500);          // 教材是動態載入的
  check('選「康軒版」會進康軒版首頁',
    await js(`!document.getElementById('view-eduhome').classList.contains('hidden')`),
    await js(`document.getElementById('eduhomeTitle').textContent`));
  const homeTxt = await js(`document.getElementById('eduhomeCards').textContent`);
  check('康軒版首頁有三組系列＋錯題本＋總結測驗',
    /生字表/.test(homeTxt) && /成語加油站/.test(homeTxt) && /挑戰小學堂/.test(homeTxt) &&
    /錯題本/.test(homeTxt) && /總結測驗/.test(homeTxt), homeTxt.slice(0, 120));
  check('三組系列都有題目，沒有一組還是「建置中」',
    !/建置中/.test(homeTxt), homeTxt.slice(0, 200));
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('#eduhomeCards .card'))
    .filter(function(x){ return /成語加油站/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(700);
  check('進得了成語加油站的課次列表',
    await js(`!document.getElementById('view-edulessons').classList.contains('hidden')`));
  check('課次列表看得到第1課與課名',
    /第1課/.test(await js(`document.getElementById('eduLessonList').textContent`)) &&
    /蚊帳大使/.test(await js(`document.getElementById('eduLessonList').textContent`)));
  // 2026-09-13 Tony：「標題顏色看不清楚」「移到那課上面不會出現手的形狀」
  check('課次卡的文字顏色看得清楚、游標會變手', await js(`(function(){
    var b = document.querySelector('#eduLessonList .wrong-item');
    if (!b) return false;
    var cs = getComputedStyle(b);
    var main = b.querySelector('.wi-main');
    var mc = main ? getComputedStyle(main).color : cs.color;
    function lum(c){ var n = String(c).split('(')[1]; if (!n) return 0;
      var p = n.split(')')[0].split(',').map(Number);
      return (0.299*p[0] + 0.587*p[1] + 0.114*p[2]) / 255; }
    return cs.cursor === 'pointer' && lum(mc) > 0.6;
  })()`), await js(`(function(){var b=document.querySelector('#eduLessonList .wrong-item');
    var m=b&&b.querySelector('.wi-main');
    return b ? getComputedStyle(b).cursor + ' / ' + (m?getComputedStyle(m).color:'?') : 'no-item';})()`));
  await js(`document.querySelector('#eduLessonList .wrong-item').click()`);
  await sleep(700);
  check('一課有 5 個單元',
    await js(`document.querySelectorAll('#eduUnitList .wrong-item').length`) === 5,
    await js(`document.getElementById('eduUnitList').textContent`));
  await js(`document.querySelector('#eduUnitList .wrong-item').click()`);
  await sleep(700);
  check('點單元先出現重點整理，不是直接考試',
    await js(`!document.getElementById('view-edubrief').classList.contains('hidden')`));
  const brief = await js(`document.getElementById('eduBriefBody').textContent`);
  check('重點整理列出這一課的成語與意思',
    /聚蚊成雷/.test(brief) && /赴湯蹈火/.test(brief), brief.slice(0, 80));
  await js(`document.getElementById('eduBriefStart').click()`);
  await sleep(700);
  check('按「開始練習」才進測驗',
    await js(`!document.getElementById('view-quiz').classList.contains('hidden')`));
  check('這個單元是 20 題',
    await js(`(window.APP_EDU || []).filter(function(u){ return u.id === 'kx-c5a-idiom-01-1'; })
      .map(function(u){ return u.qs.length; })[0]`) === 20);
  // 照正解作答，走完 20 題
  let answered = 0;
  for (let i = 0; i < 40; i++) {
    const inQuiz = await js(`!document.getElementById('view-quiz').classList.contains('hidden')`);
    if (!inQuiz) break;
    const done = await js(`!document.getElementById('quizResult').classList.contains('hidden')`);
    if (done) break;
    const ok = await js(`(function(){
      var id = window.QuizDebug.id();
      var q = null;
      (window.APP_EDU || []).forEach(function(u){
        (u.qs || []).forEach(function(x){ if (x.id === id) q = x; });
      });
      if (!q) return 'no-item:' + id;
      var opts = document.querySelectorAll('#quizOptions .q-opt');
      if (!opts.length) return 'no-opts';
      opts[q.answer].click();
      return 'ok'; })()`);
    if (ok !== 'ok') { check('作答時找得到題目與選項', false, String(ok)); break; }
    answered++;
    await sleep(120);
    await js(`window.QuizDebug.unlock()`);
    await js(`document.getElementById('quizNext').click()`);
    await sleep(150);
  }
  check('走得完 20 題', answered === 20, '實際作答 ' + answered + ' 題');
  const res = await js(`document.getElementById('quizResult').textContent`);
  check('全對後成績單顯示 20 / 20', /20\s*\/\s*20/.test(res.replace(/\s+/g, ' ')), res.slice(0, 80));
  check('成績單顯示康軒版的精熟度', /精熟/.test(res), res.slice(0, 120));
  check('精熟度存進 state.eduLog', await js(`(function(){
    var s = JSON.parse(localStorage.getItem('chinese-review-v1'));
    var r = s.eduLog && s.eduLog['kx-c5a-idiom-01-1'];
    return !!(r && r.best === 100); })()`));
  await js(`document.getElementById('quizAgain').click()`);
  await sleep(700);
  check('做完回到單元列表，看得到最佳成績',
    await js(`!document.getElementById('view-eduunits').classList.contains('hidden')`) &&
    /100％/.test(await js(`document.getElementById('eduUnitList').textContent`)),
    await js(`document.getElementById('eduUnitList').textContent`));
  // 總結測驗
  await js(`window.NavDebug.go('eduhome')`);
  await sleep(500);
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('#eduhomeCards .card'))
    .filter(function(x){ return /總結測驗/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(700);
  check('總結測驗可以挑系列、課次與題數',
    /要考哪一組/.test(await js(`document.getElementById('eduTestBody').textContent`)) &&
    /要考哪幾課/.test(await js(`document.getElementById('eduTestBody').textContent`)));
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('#eduTestBody button'))
    .filter(function(x){ return /出題/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(800);
  check('總結測驗出得了卷',
    await js(`!document.getElementById('view-quiz').classList.contains('hidden')`));
  check('這一段流程沒有未捕捉的 JS 錯誤', (await js(`(window.__errs || []).join(' | ')`)) === '',
    await js(`(window.__errs || []).join(' | ')`));
});

/* ---------- 19. 康軒版：生字表・字音字形的手寫題（假 writer） ---------- */
console.log('康軒版生字手寫題');
await session(8765, 9365, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grade: 5, extra: [], grades: [5], onboarded: true, subject: 'chinese',
  stats: {}, streak: { last: '', days: 0 }, leitner: {}, wrong: [], units: {} }));` },
async (js) => {
  await js(`window.NavDebug.go('subject')`);
  await sleep(400);
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('#subjectCards .card'))
    .filter(function(x){ return /國語/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(700);
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('#editionCards .card'))
    .filter(function(x){ return /康軒版/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(1800);
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('#eduhomeCards .card'))
    .filter(function(x){ return /生字表/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(700);
  check('進得了生字表・字音字形的課次列表',
    await js(`!document.getElementById('view-edulessons').classList.contains('hidden')`));
  await js(`document.querySelector('#eduLessonList .wrong-item').click()`);
  await sleep(600);
  // 第 4 單元＝手寫
  await js(`(function(){ var xs=document.querySelectorAll('#eduUnitList .wrong-item');
    for (var i=0;i<xs.length;i++) if (/手寫/.test(xs[i].textContent)) { xs[i].click(); return; } })()`);
  await sleep(600);
  check('手寫單元也是先讀重點整理',
    await js(`!document.getElementById('view-edubrief').classList.contains('hidden')`) &&
    /手寫/.test(await js(`document.getElementById('eduBriefTitle').textContent + document.getElementById('eduBriefBody').textContent`)));
  await js(`document.getElementById('eduBriefStart').click()`);
  await sleep(800);
  check('手寫題開的是手寫格，不是選項按鈕',
    await js(`!document.getElementById('quizHwWrap').classList.contains('hidden') &&
              document.getElementById('quizOptions').classList.contains('hidden')`),
    await js(`document.getElementById('quizQuestion').textContent`));
  const qt = await js(`document.getElementById('quizQuestion').textContent`);
  check('題目給了注音與詞語提示', /讀「[ㄅ-ㄯˇˊˋ˙]+」/.test(qt) && /手寫這個字/.test(qt), qt);
  // 提示詞要把要寫的字挖掉，不然孩子照抄就好（2026-09-13 Tony 回報）
  check('提示詞把要寫的字挖成□，沒有把答案寫在題目上', await js(`(function(){
    var q = document.getElementById('quizQuestion').textContent;
    var ans = (window.QuizDebug.id() || '');
    var ch = null;
    (window.APP_EDU || []).forEach(function(u){ (u.qs||[]).forEach(function(x){ if (x.id === ans) ch = x.ch; }); });
    return !!ch && q.indexOf('□') >= 0 && q.indexOf(ch) < 0;
  })()`), qt);
  check('題目標籤不是 undefined',
    !/undefined/.test(await js(`document.getElementById('quizTag').textContent`)),
    await js(`document.getElementById('quizTag').textContent`));
  await js(`window.__hw.onComplete({ totalMistakes: 0 })`);
  await sleep(400);
  const fb2 = await js(`document.getElementById('quizFeedback').textContent`);
  check('一次寫對→公布解析，解析寫得出正確的字與詞例',
    /正確答案/.test(fb2) && /讀/.test(fb2), fb2.slice(0, 80));
  check('答完在格子裡顯示正解',
    await js(`(function(){ var p = document.getElementById('quizHwPanel');
      return !!p.querySelector('svg') || p.textContent.length === 1; })()`));
  check('這一段流程沒有未捕捉的 JS 錯誤', (await js(`(window.__errs || []).join(' | ')`)) === '',
    await js(`(window.__errs || []).join(' | ')`));
});

/* ---------- 20. 匯入題庫按冊拆檔：只載選到的那一冊（2026-09-13 手機載不動的修正） ---------- */
console.log('匯入題庫只載選到的那一冊');
await session(8765, 9365, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grade: 5, extra: [], grades: [5], onboarded: true, subject: 'chinese',
  stats: {}, streak: { last: '', days: 0 }, leitner: {}, wrong: [], units: {} }));` },
async (js) => {
  check('冊／課索引隨頁面載好了', await js(`(window.APP_CUSTOM_INDEX || []).length`) === 12);
  check('一開始完全沒載題庫本體', await js(`(window.APP_DATA.custom || []).length`) === 0,
    'custom 題數=' + await js(`(window.APP_DATA.custom||[]).length`));
  await js(`window.NavDebug.go('subject')`);
  await sleep(400);
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('button'))
    .filter(function(x){ return /匯入題庫/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(600);
  check('匯入題庫首頁不必載題庫就開得起來',
    await js(`!document.getElementById('view-imphome').classList.contains('hidden')`) &&
    await js(`(window.APP_DATA.custom || []).length`) === 0);
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('#imphomeCards .card'))
    .filter(function(x){ return /做題/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  for (let i = 0; i < 40; i++) {
    await sleep(300);
    if (await js(`!document.getElementById('view-custom').classList.contains('hidden')`)) break;
  }
  check('做題畫面開得起來',
    await js(`!document.getElementById('view-custom').classList.contains('hidden')`));
  const n = await js(`(window.APP_DATA.custom || []).length`);
  check('只載了一冊，不是整包 38,390 題', n > 0 && n < 20000, 'custom 題數=' + n);
  check('冊的晶片仍然列得出全部 12 冊',
    await js(`document.querySelectorAll('#customBooks .chip').length`) === 12);
  check('列得出該冊的課', await js(`document.getElementById('customList').textContent.length > 4`),
    (await js(`document.getElementById('customList').textContent`)).slice(0, 60));
  // 換一冊：那一冊才被載進來
  const before = await js(`(window.APP_DATA.custom || []).length`);
  await js(`(function(){ var bs=[].slice.call(document.querySelectorAll('#customBooks .chip'));
    var b = bs.filter(function(x){ return !x.classList.contains('active'); })[0]; if (b) b.click(); })()`);
  for (let i = 0; i < 40; i++) {
    await sleep(300);
    if ((await js(`(window.APP_DATA.custom || []).length`)) > before) break;
  }
  const after = await js(`(window.APP_DATA.custom || []).length`);
  check('換冊會把那一冊補載進來', after > before, before + ' → ' + after);
  check('換完仍然不是整包', after < 20000, 'custom 題數=' + after);
  check('這一段流程沒有未捕捉的 JS 錯誤', (await js(`(window.__errs || []).join(' | ')`)) === '',
    await js(`(window.__errs || []).join(' | ')`));
});

/* ---------- 21. 家長／老師儀表板看得到康軒版；返回鍵要退回上一頁（2026-09-13 Tony 回報） ---------- */
console.log('儀表板的康軒版區塊與返回鍵');
await session(8765, 9365, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grade: 5, extra: [], grades: [5], onboarded: true, subject: 'chinese',
  stats: {}, streak: { last: '', days: 0 }, leitner: {}, wrong: [
    { t: 'eduKx', id: 'kx5a-i01u1q01', n: 1, ok: 0, added: Date.now(), lastWrong: Date.now(), due: '2026-09-13', box: 1 }
  ], units: {},
  eduLog: { 'kx-c5a-idiom-01-1': { runs: 2, best: 95, last: 90, total: 20, ts: Date.now(), read: 1 },
            'kx-c5a-words-03-4': { runs: 1, best: 60, last: 60, total: 20, ts: Date.now(), read: 1 } } }));` },
async (js) => {
  check('康軒版索引隨頁面載好了', await js(`Object.keys(window.APP_EDU_INDEX || {}).length`) === 1);
  await js(`window.NavDebug.go('subject')`);
  await sleep(400);
  await js(`(function(){ var b=[].slice.call(document.querySelectorAll('button'))
    .filter(function(x){ return /家長.*檢視|家長.*老師/.test(x.textContent); })[0]; if (b) b.click(); })()`);
  await sleep(900);
  const inParent = await js(`!document.getElementById('view-parent').classList.contains('hidden')`);
  if (!inParent) {            // 有些版面是先進學習進度再點儀表板
    await js(`(function(){ var b=[].slice.call(document.querySelectorAll('button'))
      .filter(function(x){ return /儀表板/.test(x.textContent); })[0]; if (b) b.click(); })()`);
    await sleep(900);
  }
  check('進得了家長／老師儀表板',
    await js(`!document.getElementById('view-parent').classList.contains('hidden')`));
  const t = await js(`document.getElementById('view-parent').textContent`);
  check('儀表板有康軒版區塊', /康軒版/.test(t), t.slice(0, 120));
  check('列得出三組系列的完成度',
    /成語加油站/.test(t) && /生字表/.test(t) && /挑戰小學堂/.test(t));
  check('看得到做過的單元與精熟度', /完成 1／60 單元/.test(t.replace(/\s+/g, '')) || /精熟/.test(t), t.slice(0, 200));
  check('看得到康軒版錯題本的題數', /康軒版錯題本還有 1 題/.test(t.replace(/\s+/g, ' ')), t.slice(-260));
  // 返回鍵要退回「進來的那一頁」，不是寫死跳學習進度再跳首頁
  await js(`document.getElementById('parentExit').click()`);
  await sleep(700);
  const back1 = await js(`[].slice.call(document.querySelectorAll('.view')).filter(v=>!v.classList.contains('hidden')).map(v=>v.id).join(',')`);
  check('儀表板按返回會退回進來時的那一頁（不是學習進度）', back1 !== 'view-progress', back1);
  check('這一段流程沒有未捕捉的 JS 錯誤', (await js(`(window.__errs || []).join(' | ')`)) === '',
    await js(`(window.__errs || []).join(' | ')`));
});

/* ---------- 22. 文言文專練與逐句語譯（2026-09-13 Tony：女兒需要單獨練文言文） ---------- */
console.log('文言文專練');
await session(8765, 9365, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grade: 7, extra: [1,2,3,4,5,6], grades: [1,2,3,4,5,6,7], onboarded: true, subject: 'chinese',
  stats: {}, streak: { last: '', days: 0 }, leitner: {}, wrong: [], units: {} }));` },
async (js) => {
  await js(`window.NavDebug.go('home')`);
  await sleep(500);
  check('首頁有「文言文專練」的卡', await js(`(function(){
    return [].slice.call(document.querySelectorAll('#view-home .card'))
      .some(function(c){ return /文言文專練/.test(c.textContent); }); })()`),
    await js(`document.getElementById('cnt-classical') ? document.getElementById('cnt-classical').textContent : 'no-el'`));
  check('卡片標示可練篇數', /\d+\s*篇/.test(await js(`document.getElementById('cnt-classical').textContent`)),
    await js(`document.getElementById('cnt-classical').textContent`));
  await js(`(function(){ var c=[].slice.call(document.querySelectorAll('#view-home .card'))
    .filter(function(x){ return /文言文專練/.test(x.textContent); })[0]; if (c) c.click(); })()`);
  await sleep(900);
  check('開得起來，而且是閱讀題',
    await js(`!document.getElementById('view-quiz').classList.contains('hidden')`));
  check('抽到的是文言文篇章', await js(`(function(){
    var id = window.QuizDebug.id();
    var r = (window.APP_DATA.reading || []).filter(function(x){ return x.id === id; })[0];
    return !!r && r.genre === '文言';
  })()`), '目前這一題的篇章 id=' + await js(`window.QuizDebug.id()`));
  const pas = await js(`document.getElementById('quizPassage').textContent`);
  check('看得到文章本文', pas.length > 30, pas.slice(0, 40));
  // 附逐句語譯的篇章：按鈕在、點開有內容
  const hasToggle = await js(`!!document.querySelector('#quizPassage .orig-toggle')`);
  if (hasToggle) {
    check('文章下面有「逐句語譯與注釋」按鈕', true);
    check('預設是收起來的', await js(`document.querySelector('#quizPassage .orig-body').classList.contains('hidden')`));
    await js(`document.querySelector('#quizPassage .orig-toggle').click()`);
    await sleep(300);
    check('點開之後看得到語譯與注釋', await js(`(function(){
      var b = document.querySelector('#quizPassage .orig-body');
      return !b.classList.contains('hidden') && /語譯：/.test(b.textContent); })()`),
      (await js(`document.querySelector('#quizPassage .orig-body').textContent`)).slice(0, 60));
    check('每一句都有原文', await js(`document.querySelectorAll('#quizPassage .orig-row .orig-c').length > 0`));
  } else {
    check('這一篇還沒補逐句語譯（補完後這裡會自動測到）', true);
  }
  check('這一段流程沒有未捕捉的 JS 錯誤', (await js(`(window.__errs || []).join(' | ')`)) === '',
    await js(`(window.__errs || []).join(' | ')`));
});

/* ---------- 23. 首頁「📖 閱讀測驗」真的打得開（2026-09-14 體檢：被同名函式蓋掉，壞了半個月） ---------- */
console.log('首頁閱讀測驗與康軒版錯題本');
await session(9366, 9966, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grade: 7, extra: [1,2,3,4,5,6], grades: [1,2,3,4,5,6,7], onboarded: true, subject: 'chinese',
  stats: {}, streak: { last: '', days: 0 }, leitner: {},
  wrong: [{ t: 'eduKx', id: 'kx5a-i01u1q03', n: 1, ok: 0, added: Date.now(), due: '2020-01-01' }],
  units: {} }));` },
async (js) => {
  await js(`window.NavDebug.go('home')`);
  await sleep(500);
  await js(`(function(){ var c=[].slice.call(document.querySelectorAll('#view-home .card'))
    .filter(function(x){ return x.getAttribute('data-go') === 'reading'; })[0]; if (c) c.click(); })()`);
  await sleep(900);
  check('點首頁的閱讀測驗會進到作答畫面',
    await js(`!document.getElementById('view-quiz').classList.contains('hidden')`),
    '目前顯示的畫面＝' + await js(`(document.querySelector('.view:not(.hidden)')||{}).id`));
  check('出的是閱讀題', await js(`window.QuizDebug.cat() === 'reading'`), await js(`window.QuizDebug.cat()`));
  check('看得到文章本文', (await js(`document.getElementById('quizPassage').textContent`)).length > 30);
  check('閱讀測驗沒有未捕捉的 JS 錯誤', (await js(`(window.__errs || []).join(' | ')`)) === '',
    await js(`(window.__errs || []).join(' | ')`));

  // 康軒版錯題：教材是動態載入的，錯題本要自己把它補上，否則清單會整片空白
  await js(`window.NavDebug.go('home')`);
  await sleep(300);
  await js(`window.WbDebug ? window.WbDebug.open('edu') : (function(){})()`);
  await sleep(1200);
  const shown = await js(`document.querySelectorAll('#wrongList .wrong-item').length`);
  check('康軒版錯題本列得出題目（不是空白）', shown > 0, '列出 ' + shown + ' 題');
  check('康軒版教材有被補載進來', await js(`(window.APP_DATA.eduKx || []).length > 0`),
    '題數＝' + await js(`(window.APP_DATA.eduKx || []).length`));
  check('這一段流程沒有未捕捉的 JS 錯誤', (await js(`(window.__errs || []).join(' | ')`)) === '',
    await js(`(window.__errs || []).join(' | ')`));
});

/* ---------- 24. 已停用的題號：錯題本留著舊紀錄也不出題、不計數（2026-12-09） ---------- */
console.log('停用題號的舊錯題');
await session(9367, 9967, { blockWriter: true, seed: `localStorage.setItem('chinese-review-v1', JSON.stringify({
  phon: 'zhuyin', grade: 10, extra: [], grades: [10], onboarded: true, subject: 'chinese',
  stats: {}, streak: { last: '', days: 0 }, leitner: {},
  wrong: ['r305','r309','r543','r579','r085'].map(function (id) { return { t: 'reading', id: id, n: 1, ok: 0, added: Date.now(), due: '2020-01-01' }; }),
  units: {} }));` },
async (js) => {
  await js(`window.NavDebug.go('home')`);
  await sleep(600);
  const cnt = await js(`document.getElementById('cnt-wrong').textContent`);
  check('首頁只算還在的那一題', /^1 題待複習 · 1 題到期/.test(cnt), cnt);
  await js(`document.querySelector('.card[data-go="wrongbook"]').click()`);
  await sleep(900);
  check('錯題本只列還在的那一題', await js(`document.querySelectorAll('#wrongList .wrong-item').length`) === 1);
  check('舊紀錄沒有被刪掉', await js(`JSON.parse(localStorage.getItem('chinese-review-v1')).wrong.length`) === 5);
  check('這一段流程沒有未捕捉的 JS 錯誤', (await js(`(window.__errs || []).join(' | ')`)) === '', await js(`(window.__errs || []).join(' | ')`));
});

console.log(fails.length ? `\n${fails.length} 項失敗：` + fails.join('、') : '\n瀏覽器 smoke test 全部通過');
process.exit(fails.length ? 1 : 0);

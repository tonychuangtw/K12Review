#!/usr/bin/env node
/* 家長週報 — 每週日台北 20:00 由 systemd timer 觸發（brain 系統層 chinese-weekly-report.timer）
 * 從 LanExamMock 後端的 progress.db 撈 app=chinese 的雲端同步資料，
 * 彙整一週練習，透過 @Tonychinesereviewbot 發到 Tony 的 Telegram。
 * 沒有任何資料也會發「本週未練習」，不靜默。
 *
 *   node tools/weekly-report.js              真的發送
 *   node tools/weekly-report.js --dry-run    只印出來，不發送、不讀 bot token
 *   加 --end 2026-12-06                      指定週報的那個週日（預設：最近一個週日，今天是週日就是今天）
 *
 * 資料來源（2026-12-08 改版，之前只讀 daily／gen，補習複習有練也顯示「未完成」）：
 *   tlog[日期][科目][項目]={ms,n,ok}  每天練了什麼、幾題、幾分鐘（所有練習都會寫）
 *   answers[]={ts,t,ok,id,q,chosen,correct}  逐題作答，答錯的有題幹／他選／正解
 *   tutorLog[堂id]  補習及學校複習每一堂的複習進度與測驗成績
 *   wrong[]  錯題本；補習題（t=tutorCustom）另列到期題數與累計最常錯的 3 題
 *   劍橋英檢（同一個資料庫 app=lanexammock，<級別>.tlog[日期][項目]={ms,n,ok}）：每人一行
 *   eduLog 不用：按下「開始」就會更新 ts，不代表有做；做了的題目 tlog 已經有。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');

const BACKEND = path.join(os.homedir(), 'TelegramClaude', 'claude-shared', 'projects', 'LanExamMock', 'backend');
const DB_PATH = path.join(BACKEND, 'progress.db');
const CHAT_ID = process.env.REPORT_CHAT_ID || '711631512';

const DAY = 86400000;
const TPE = 8 * 3600000;        // 台北固定 UTC+8、沒有日光節約；不靠機器時區，手動補跑也不會錯日
const REPORT_HOUR = 20;         // 週日幾點發（上週日這個時間之後的練習，併進下一份）
const IDLE_DAYS = 30;           // 這麼多天沒作答的帳號收成末尾一行

function tgToken() {
  const envPath = path.join(os.homedir(), '.claude', 'channels', 'telegram-chinese', '.env');
  const m = fs.readFileSync(envPath, 'utf8').match(/^TELEGRAM_BOT_TOKEN=(.+)$/m);
  if (!m) throw new Error('TELEGRAM_BOT_TOKEN not found in telegram-chinese/.env');
  return m[1].trim();
}

/* ---------- 日期（一律台北） ---------- */
function dateOf(ms) { return new Date(ms + TPE).toISOString().slice(0, 10); }
function startOf(date) { return Date.parse(date + 'T00:00:00Z') - TPE; }   // 台北當天 00:00
function weekday(date) { return new Date(date + 'T00:00:00Z').getUTCDay(); }

// 一份週報涵蓋：上週日 20:00 → 本週日 20:00。days 是週一到週日 7 天，prevSun 是上週日。
function weekWindow(now, endDate) {
  let end = endDate;
  if (!end) {
    const t = dateOf(now);
    end = dateOf(startOf(t) - weekday(t) * DAY);
  }
  const days = [];
  for (let i = 6; i >= 0; i--) days.push(dateOf(startOf(end) - i * DAY));
  const prevSun = dateOf(startOf(end) - 7 * DAY);
  return { end, days, prevSun, from: startOf(prevSun) + REPORT_HOUR * 3600000, to: startOf(end) + REPORT_HOUR * 3600000 };
}

/* ---------- 名稱（test.js 會比對 js/app.js，漏一個就失敗） ---------- */
const SUBJ = {
  chinese: '國語', english: '英文', math: '數學', science: '自然', social: '社會',
  physics: '物理', chemistry: '化學', biology: '生物', earth: '地球科學',
  history: '歷史', geography: '地理', civics: '公民與社會',
};
const CAT_NAME = Object.assign({
  idioms: '成語', slang: '俚語諺語', phonics: '字音', chars: '字形', reading: '閱讀', write: '手寫',
  custom: '國語匯入題庫', eduKx: '康軒版', tutorCustom: '補習及學校複習',
}, SUBJ);
Object.keys(SUBJ).forEach((k) => { if (k !== 'chinese') CAT_NAME[k + 'Custom'] = SUBJ[k] + '匯入題庫'; });
const ACT_NAME = {
  daily: '每日練習', review: '總結測驗', drill: '依序刷題', unit: '單元學習',
  retry: '錯題重練', normal: '分類練習', import: '匯入題庫／補習複習', write: '手寫練習',
  search: '搜尋練題', flash: '字卡複習', lesson: '單元教學', concept: '概念卡', writing: '寫作素材',
};

// 補習堂次：題目 id → 那一堂
function loadTutor() {
  const w = {};
  try {
    new Function('window', fs.readFileSync(path.join(__dirname, '..', 'js', 'data', 'tutor.js'), 'utf8'))(w);
  } catch (e) { console.error('tutor.js 讀不到，補習堂次只顯示代號：' + e.message); }
  return w.APP_TUTOR || [];
}

// 各科的每日練習紀錄 key 是「日期|科目」（國語沿用純日期），家長週報一律跨科合併看。
// rec.subjs 記當天練了哪幾科，數字加總。（2026-08-18）
function mergeDaily(map) {
  const out = {};
  Object.keys(map || {}).forEach((k) => {
    // key 形如 日期 / 日期|科目 / 日期|科目|學期 / 日期|學期（國語）。
    // 沒有這層判斷時，國語的「日期|上」會被當成一個叫「上」的科目（2026-08-27 codex 體檢）。
    const parts = k.split('|');
    const date = parts[0];
    const subj = (parts[1] && ['全', '上', '下'].indexOf(parts[1]) < 0) ? parts[1] : 'chinese';
    const r = map[k];
    if (!r) return;
    const m = out[date] || (out[date] = { done: false, firstOk: 0, total: 0, ms: 0, rounds: 1, wrong: [], subjs: [] });
    if (!r.done) return;
    m.done = true;
    m.subjs.push(subj);
    m.firstOk += r.firstOk || 0;
    m.total += r.total || 0;
    m.ms += r.ms || 0;
    m.rounds = Math.max(m.rounds, r.rounds || 1);
    (r.wrong || []).forEach((w) => m.wrong.push(w));
  });
  return out;
}

const mins = (ms) => Math.max(1, Math.round(ms / 60000));
const short = (s, n) => { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };

// 某一天各項練習：[{subj, act, n, ok, ms}]，只留真的有做的（有作答，或停留滿 1 分鐘）
function dayActs(state, d) {
  const out = [];
  const t = (state.tlog || {})[d] || {};
  Object.keys(t).forEach((subj) => Object.keys(t[subj] || {}).forEach((act) => {
    const r = t[subj][act] || {};
    if ((r.n || 0) > 0 || (r.ms || 0) >= 60000) out.push({ subj, act, n: r.n || 0, ok: r.ok || 0, ms: r.ms || 0 });
  }));
  return out;
}

// 最後一次真的有練習的日期（不看 updated_at：只是開過網站也會更新）
function lastActive(state) {
  let last = '';
  const see = (d) => { if (d && d > last) last = d; };
  (state.answers || []).forEach((a) => { if (a && a.ts) see(dateOf(a.ts)); });
  Object.keys(state.tlog || {}).forEach((d) => { if (dayActs(state, d).some((x) => x.n > 0)) see(d); });
  const daily = mergeDaily(state.daily);
  Object.keys(daily).forEach((d) => { if (daily[d].done) see(d); });
  Object.keys(state.gen || {}).forEach((d) => { if ((state.gen[d] || {}).n) see(d); });
  return last;
}

/* ---------- 劍橋英檢 ----------
 * eng = { fce: {日期: {項目: {ms,n,ok}}}, … }。只有每天的合計、沒有時刻，週報又在週日 20:00 發，
 * 所以英檢固定算「上週日到本週六」7 個完整的日子：週日晚上練的不會漏，也不會算兩次。 */
const ENG_LEVELS = ['ket', 'pet', 'fce', 'cae', 'cpe'];
const engActs = (day) => Object.values(day || {}).filter((r) => r && ((r.n || 0) > 0 || (r.ms || 0) >= 60000));
function engLine(eng, win) {
  const days = [win.prevSun].concat(win.days.slice(0, 6));
  const parts = [];
  ENG_LEVELS.forEach((lv) => {
    let n = 0, ok = 0, ms = 0;
    days.forEach((d) => engActs(((eng || {})[lv] || {})[d]).forEach((r) => { n += r.n || 0; ok += r.ok || 0; ms += r.ms || 0; }));
    if (!n && !ms) return;
    parts.push(lv.toUpperCase() + ' ' + [n ? `${n} 題，答對 ${Math.round(100 * ok / n)}%` : '沒有計分的題目', ms ? `約 ${mins(ms)} 分鐘` : ''].filter(Boolean).join('，'));
  });
  if (!parts.length) return '';
  const md = (d) => d.slice(5).replace('-', '/');
  return `🔤 劍橋英檢（${md(days[0])}～${md(days[6])}）：${parts.join('；')}`;
}

// 補習錯題：今天到期幾題（國文、英文分開）＋累計最常錯的 3 題。只錯過一次的不算「常錯」。
function tutorWrongLines(book, tutor, today) {
  const at = {};
  tutor.forEach((s) => (s.qs || []).forEach((q) => { at[q.id] = { s, q }; }));
  const list = book.filter((w) => w && w.t === 'tutorCustom' && at[w.id]);
  if (!list.length) return [];
  const bySubj = {};
  const due = list.filter((w) => !w.due || w.due <= today);
  due.forEach((w) => { const k = at[w.id].s.subject || 'chinese'; bySubj[k] = (bySubj[k] || 0) + 1; });
  const split = Object.keys(bySubj).map((k) => `${k === 'chinese' ? '國文' : SUBJ[k] || k} ${bySubj[k]}`).join('、');
  const out = [`  到期錯題 ${due.length} 題${split ? `（${split}）` : ''}`];
  const top = list.filter((w) => w.n >= 2).sort((a, b) => b.n - a.n || (b.lastWrong || 0) - (a.lastWrong || 0)).slice(0, 3);
  if (top.length) out.push(`  最常錯的 ${top.length} 題（累計）：`);
  top.forEach((w) => {
    const { s, q } = at[w.id];
    const ans = q.t === 'write' ? q.ch : (q.options || [])[q.answer];
    const text = q.t === 'write' ? `手寫 ${q.zhuyin || ''} ${q.hint || ''}` : String(q.q || '').replace(/^【[^】]*】\s*/, '');
    out.push(`  · [${s.title}] 錯 ${w.n} 次：${short(text, 60)}`, `    正解：${short(ans, 30)}`);
  });
  return out;
}

function reportForUser(state, label, total, opt) {
  const { win, tutor } = opt;
  const now = opt.now == null ? win.to : opt.now;
  const days = win.days;
  const daily = mergeDaily(state.daily || {});
  const gen = state.gen || {};
  const reviews = state.review || [];   // 總結測驗歷次成績
  const answers = (state.answers || []).filter((a) => a && a.ts >= win.from && a.ts < win.to);
  const sessOfQ = {};
  tutor.forEach((s) => (s.qs || []).forEach((q) => { sessOfQ[q.id] = s; }));
  const catOf = (a) => (a.t === 'tutorCustom' && sessOfQ[a.id] ? sessOfQ[a.id].title : (CAT_NAME[a.t] || a.t));

  let practised = 0, dailyDone = 0, sumN = 0, sumOk = 0, sumMs = 0;
  const dayLines = [];

  // 上週日 20:00 之後：上一份已經發出去了，這裡補列。tlog 沒有時刻，只能用逐題紀錄算題數。
  const late = answers.filter((a) => a.ts < startOf(days[0]));
  if (late.length) {
    const ok = late.filter((a) => a.ok).length;
    sumN += late.length; sumOk += ok;
    dayLines.push(`  ${win.prevSun.slice(5)}(日) ${REPORT_HOUR}:00 後補列：${late.length} 題對 ${ok}`);
  }

  days.forEach((d) => {
    const r = daily[d];
    let acts = dayActs(state, d);
    // 晚了才補跑：本週日 20:00 後的題目會列進下一份，這裡改用逐題紀錄只算 20:00 前的，免得重複
    if (d === win.end && now >= win.to + 600000 && acts.length &&
        (state.answers || []).some((a) => a && a.ts >= win.to && dateOf(a.ts) === d)) {
      const before = answers.filter((a) => a.ts >= startOf(d));
      acts = before.length ? [{ label: '20:00 前', n: before.length, ok: before.filter((a) => a.ok).length, ms: 0 }] : [];
    }
    // tlog 上線前的舊資料（或沒記到）退回 daily／gen
    if (!acts.length && r && r.done) acts.push({ label: '每日練習', n: r.total, ok: r.firstOk, ms: r.ms });
    if (!acts.length && gen[d] && gen[d].n) acts.push({ label: '自主練習', n: gen[d].n, ok: gen[d].ok || 0, ms: 0 });
    const head = `  ${d.slice(5)}(${'日一二三四五六'[weekday(d)]}) `;
    if (r && r.done) dailyDone++;
    const rv = reviews.filter((h) => h.date === d);
    if (!acts.length && !rv.length) { dayLines.push(head + '—'); return; }
    practised++;
    const txt = acts.map((x) => {
      sumN += x.n; sumOk += x.ok; sumMs += x.ms || 0;
      const name = x.label || `${SUBJ[x.subj] || x.subj}${ACT_NAME[x.act] || x.act}`;
      return name + (x.n ? ` ${x.n} 題對 ${x.ok}` : '') + (x.ms ? `・${mins(x.ms)} 分` : '');
    });
    if (rv.length) txt.push(`總結測驗 ${rv.map((h) => h.score + ' 分').join('、')}`);
    if (r && r.done && r.rounds > 1) txt.push(`每日練習重做 ${r.rounds - 1} 輪`);
    dayLines.push(head + txt.join('；'));
  });

  // 補習及學校複習：本週碰過的堂次
  const tl = state.tutorLog || {};
  // ts 是日期字串（2026-12-06），12/08 起多存毫秒 at；只有日期的當那天中午算
  const tutorAt = (v) => (v && (v.at || (v.ts && Date.parse(v.ts + 'T12:00:00+08:00')))) || 0;
  const tutorLines = Object.keys(tl).filter((id) => { const at = tutorAt(tl[id]); return at >= win.from && at < win.to; })
    .map((id) => {
      const s = tutor.find((x) => x.id === id), v = tl[id];
      const segN = s ? (s.segs || []).length : 0;
      const read = v.read ? '複習完成' : `複習到第 ${Math.min((v.seg || 0) + 1, segN || 99)}${segN ? '/' + segN : ''} 段`;
      const first = v.first && v.first.total ? `首次 ${v.first.pct}%、` : '';
      const noFirst = first ? '' : '（無首次資料）';
      // best 是答對題數不是百分比
      const test = !v.runs || !v.total ? '測驗還沒做完' : `測驗 ${first}最佳 ${Math.round(100 * v.best / v.total)}%${noFirst}`;
      return `  · ${s ? s.title : id}：${read}，${test}`;
    });

  // 本週答錯的題：次數只算本週的筆數（錯題本的 n 是累計，不能拿來當本週）
  const wrongs = answers.filter((a) => !a.ok);
  const byQ = {}, byCat = {};
  wrongs.forEach((a) => {
    const k = a.t + ':' + a.id + ':' + (a.q || '');
    const w = byQ[k] || (byQ[k] = { n: 0, ts: 0 });
    w.n++;
    if (a.ts >= w.ts) { w.ts = a.ts; w.a = a; }
    byCat[catOf(a)] = (byCat[catOf(a)] || 0) + 1;
  });
  const topWrong = Object.values(byQ).sort((x, y) => y.n - x.n || y.ts - x.ts).slice(0, 5);
  const topCat = Object.entries(byCat).sort((x, y) => y[1] - x[1])[0];
  const book = Array.isArray(state.wrong) ? state.wrong : [];
  const due = book.filter((w) => w && w.due && w.due <= win.end).length;

  const active = practised > 0 || late.length > 0 || tutorLines.length > 0;
  const lines = [];
  if (total > 1) lines.push(`👤 ${label}`);
  // 開頭兩行重點：練幾天、這週該陪看什麼（規則產生，不叫 AI）
  lines.push(`⭐ 本週練 ${practised}/7 天` +
    (sumN ? `，共 ${sumN} 題，答對 ${Math.round(100 * sumOk / sumN)}%` : '') + (sumMs ? `，約 ${mins(sumMs)} 分鐘` : ''));
  lines.push('⭐ ' + [topCat ? `錯最多：${topCat[0]}（${topCat[1]} 題）` : (active ? '本週沒有答錯紀錄' : ''),
    `錯題本今天該複習 ${due} 題（共 ${book.length} 題）`].filter(Boolean).join('；'));
  const eng = engLine(opt.eng, win);
  if (eng) lines.push(eng);
  if (active) {
    lines.push('', `每日練習完成 ${dailyDone}/7 天。每天做了什麼：`, ...dayLines);
  }
  const tw = tutorWrongLines(book, tutor, win.end);
  if (tutorLines.length || tw.length) lines.push('', '補習及學校複習：', ...tutorLines, ...tw);
  if (topWrong.length) {
    lines.push('', `本週答錯的題目（${Object.keys(byQ).length} 題，列 ${topWrong.length} 題）：`);
    topWrong.forEach(({ n, a }) => {
      const q = String(a.q || '').replace(/^【[^】]*】\s*/, '').replace(/——請在下面的格子裡手.*$/, '（手寫）');   // 題幹開頭的【堂次】已印在前面
      lines.push(`  · [${catOf(a)}]${n > 1 ? `（錯 ${n} 次）` : ''}${short(q, 60) || a.id}`);
      lines.push(`    他選：${short(a.chosen, 30) || '（沒有紀錄）'}｜正解：${short(a.correct, 30) || '（沒有紀錄）'}`);
    });
  }

  if (active) {
    const tail = [];
    // 看解析的專心度（做太快＝沒看解析，2026-08-17 Tony 要求）
    const sumOf = (map, f) => days.reduce((n, d) => n + (((map || {})[d] || {})[f] || 0), 0);
    const ckN = sumOf(state.chk, 'n'), dwN = sumOf(state.dwell, 'n');
    if (ckN) {
      const ckOk = sumOf(state.chk, 'ok'), pct = Math.round(100 * ckOk / ckN);
      tail.push(`解析確認題：答對 ${ckOk}/${ckN}（${pct}%）` + (pct < 60 ? '（解析多半沒讀懂，建議陪讀）' : ''));
    }
    if (dwN) {
      const sec = Math.round(sumOf(state.dwell, 'ms') / dwN / 100) / 10;
      tail.push(`看解析平均停留：${sec} 秒／題` + (sec < 4 ? '（偏快，建議陪著看一次解析）' : ''));
    }
    const wDays = days.filter((d) => (state.writingLog || {})[d]);
    if (wDays.length) tail.push(`寫作仿寫：完成 ${wDays.length} 天`);
    const statLine = Object.entries(state.stats || {}).filter(([, s]) => s && s.n > 0)
      .map(([c, s]) => `${CAT_NAME[c] || c} ${Math.round(100 * s.ok / s.n)}%`).join(' · ');
    if (statLine) tail.push('累計正確率：' + statLine);
    if (tail.length) lines.push('', ...tail);
  }
  return { text: lines.join('\n'), active: active || !!eng };
}

// users：[{label, state, eng}] → 整份週報文字（state 空的＝只有英檢站帳號）
function buildReport(users, opt) {
  const { win } = opt;
  if (!users.length) {
    return '📚 K12學霸養成週報\n\n目前還沒有任何雲端同步資料。\n請確認孩子的裝置已用 Google 登入網站（右上角登入鈕），登入後練習紀錄才會同步上來。';
  }
  const idleBefore = dateOf(startOf(win.end) - IDLE_DAYS * DAY);
  const parts = [], idle = [];
  let anyActive = false;
  users.forEach((u) => {
    const last = lastActive(u.state || {});
    if (last < idleBefore) {
      // K12 很久沒練、但這週有練英檢：只列英檢那一行，不歸到「沒練習」
      const eng = engLine(u.eng, win);
      if (eng) { anyActive = true; parts.push(`👤 ${u.label}\n${eng}`); return; }
      if (!u.state) return;
      idle.push(`${u.label}（${last ? '最後 ' + last.slice(5).replace('-', '/') : '沒有紀錄'}）`); return; }
    const r = reportForUser(u.state, u.label, users.length, Object.assign({}, opt, { eng: u.eng }));
    anyActive = anyActive || r.active;
    parts.push(r.text);
  });
  let body = `📚 K12學霸養成週報（${win.days[0]} ~ ${win.end}）\n\n` + parts.join('\n\n──────────\n\n');
  if (!anyActive) body = body.trimEnd() + '\n\n⚠️ 本週完全沒有任何練習紀錄，提醒孩子每天做一回！';
  if (idle.length) body += `\n\n──────────\n\n💤 ${IDLE_DAYS} 天以上沒練習：${idle.join('、')}`;
  return body;
}

function loadUsers() {
  const Database = require(path.join(BACKEND, 'node_modules', 'better-sqlite3'));
  const db = new Database(DB_PATH, { readonly: true });
  const rows = db.prepare("SELECT user_id, blob FROM progress WHERE app='chinese' AND level='main'").all();
  const engBy = {};
  db.prepare("SELECT user_id, level, blob FROM progress WHERE app='lanexammock'").all().forEach((r) => {
    try {
      const t = JSON.parse(JSON.parse(r.blob)[r.level + '.tlog'] || 'null');
      if (t) (engBy[r.user_id] = engBy[r.user_id] || {})[r.level] = t;
    } catch (e) { /* 壞資料跳過 */ }
  });
  // user_id(Google sub) → email：優先 users 表（同步時記錄），退而求其次用 grants 的 owner_email
  const emails = {};
  try {
    db.prepare('SELECT user_id, email FROM users').all().forEach((u) => { emails[u.user_id] = u.email; });
  } catch (e) { /* users 表尚未建立（後端還沒跑過新版）*/ }
  try {
    db.prepare('SELECT DISTINCT owner_id, owner_email FROM grants').all().forEach((g) => {
      if (!emails[g.owner_id]) emails[g.owner_id] = g.owner_email;
    });
  } catch (e) { /* ignore */ }
  db.close();
  const users = [];
  rows.forEach((row, i) => {
    let state = null;
    try { state = JSON.parse(JSON.parse(row.blob)['chinese-review-v1'] || 'null'); } catch (e) { /* 壞資料跳過 */ }
    if (state) users.push({ label: emails[row.user_id] || `帳號 ${i + 1}（尚未取得 email，該裝置下次同步後自動補上）`, state, eng: engBy[row.user_id] });
    if (state) delete engBy[row.user_id];
  });
  Object.keys(engBy).forEach((id) => users.push({ label: emails[id] || '英檢帳號（尚未取得 email）', state: null, eng: engBy[id] }));
  return users;
}

/* ---------- 發送 ----------
 * 2026-11-15 20:00 連 Telegram 逾時（ETIMEDOUT）整份沒送出、當天才手動補。
 * 每一則自己重試：10 秒逾時、最多再試 3 次，已經送出的前幾則不重送。 */
const RETRY_WAIT = [5000, 20000, 60000];
async function sendChunk(url, text, deps) {
  const doFetch = (deps && deps.fetch) || fetch;
  const wait = (deps && deps.wait) || ((ms) => new Promise((r) => setTimeout(r, ms)));
  for (let i = 0; ; i++) {
    let err, after = 0, fatal = false;
    try {
      const res = await doFetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: CHAT_ID, text }),
        signal: AbortSignal.timeout(10000),
      });
      const j = await res.json();
      if (j.ok) return;
      err = new Error('telegram send failed: ' + JSON.stringify(j).slice(0, 200));
      after = ((j.parameters || {}).retry_after || 0) * 1000;
      fatal = j.error_code >= 400 && j.error_code < 500 && j.error_code !== 429;   // 內容或權限錯，重試沒用
    } catch (e) {
      err = new Error('telegram send failed: ' + (e.cause && e.cause.code || e.name));   // 不印網址（裡面有 bot token）
    }
    if (fatal || i >= RETRY_WAIT.length) throw err;
    console.error(`${err.message}，第 ${i + 1} 次重試`);
    await wait(Math.max(after, RETRY_WAIT[i]));
  }
}

async function main(argv) {
  argv = argv || [];
  const at = argv.indexOf('--end');
  const end = at >= 0 ? argv[at + 1] : '';
  if (at >= 0 && !(/^\d{4}-\d{2}-\d{2}$/.test(end || '') && weekday(end) === 0)) throw new Error('--end 要給一個週日，例 2026-12-06');
  const now = Date.now();
  const body = buildReport(loadUsers(), { now, win: weekWindow(now, end), tutor: loadTutor() });
  // Telegram 單則訊息上限 4096 字元：人一多整份週報就會超過，整份發送失敗
  // （沒有任何一段送出去，等於整週沒有回報）。切段送，段落界線優先切在空行上。
  const chunks = splitForTelegram(body, 3900);
  const texts = chunks.map((c, i) => (chunks.length > 1 ? `（${i + 1}/${chunks.length}）\n${c}` : c));
  if (argv.includes('--dry-run')) {
    console.log(texts.join('\n\n=====（下一則）=====\n\n'));
    console.log(`\n[dry-run] ${texts.length} 則，沒有發送`);
    return;
  }
  const url = `https://api.telegram.org/bot${tgToken()}/sendMessage`;
  for (const t of texts) await sendChunk(url, t);
  console.log(`weekly report sent（${texts.length} 則）`);
}

function splitForTelegram(text, limit) {
  const out = [];
  let rest = String(text);
  while (rest.length > limit) {
    let cut = rest.lastIndexOf('\n\n', limit);
    if (cut < limit * 0.5) cut = rest.lastIndexOf('\n', limit);
    if (cut < limit * 0.5) cut = limit;
    out.push(rest.slice(0, cut).trimEnd());
    rest = rest.slice(cut).trimStart();
  }
  if (rest) out.push(rest);
  return out;
}

// 只有直接執行才會發送；require 進來只拿到函式（test/weekly-report.js 就是這樣用）。
if (require.main === module) {
  main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exit(1); });
}
module.exports = { main, splitForTelegram, mergeDaily, weekWindow, lastActive, reportForUser, buildReport, engLine, tutorWrongLines, sendChunk, CAT_NAME, ACT_NAME, SUBJ };

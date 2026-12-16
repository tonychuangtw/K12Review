#!/usr/bin/env node
/* 家長週報 — 每週日台北 20:00 由 systemd timer 觸發（brain 系統層 chinese-weekly-report.timer）
 * 從 LanExamMock 後端的 progress.db 撈 app=chinese 的雲端同步資料，
 * 彙整一週練習，透過 @Tonychinesereviewbot 發到 Tony 的 Telegram。
 * 沒有任何資料也會發「本週未練習」，不靜默。
 *
 *   node tools/weekly-report.js              真的發送
 *   node tools/weekly-report.js --dry-run    只印出來，不發送、不讀 bot token
 *   node tools/weekly-report.js --check      驗收已送出的那一期：送滿、格式、複習行與英檢行對 due.json 和資料庫
 *   加 --resend                              這一期已經發完還要整份重發（平常重跑只送沒送出的那幾則）
 *   加 --end 2026-12-06                      指定週報的那個週日（預設：最近一個週日，今天是週日就是今天）
 *
 * 資料來源（2026-12-08 改版，之前只讀 daily／gen，補習複習有練也顯示「未完成」）：
 *   tlog[日期][科目][項目]={ms,n,ok}  每天練了什麼、幾題、幾分鐘（所有練習都會寫）
 *   answers[]={ts,t,ok,id,q,chosen,correct}  逐題作答，答錯的有題幹／他選／正解
 *   tutorLog[堂id]  補習及學校複習每一堂的複習進度與測驗成績
 *   wrong[]  錯題本；補習題（t=tutorCustom）另列到期題數與累計最常錯的 3 題
 *   劍橋英檢（同一個資料庫 app=lanexammock，<級別>.tlog[日期][項目]={ms,n,ok}）：每人一行
 *     <級別>.vbcheck_log[日期]={n,ok}＝單字卡確認題，接在該級後面
 *   ~/.local/state/chinese-weekly-report/（本機，不進 git）：sent-<期別>.json 整份訊息與已送則數、
 *     due.json 每期每人的到期題數（下一期拿來比「比上週多幾題」）
 *   eduLog 不用：按下「開始」就會更新 ts，不代表有做；做了的題目 tlog 已經有。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');

const BACKEND = path.join(os.homedir(), 'TelegramClaude', 'claude-shared', 'projects', 'LanExamMock', 'backend');
const DB_PATH = path.join(BACKEND, 'progress.db');
const STATE_DIR = process.env.REPORT_STATE_DIR || path.join(os.homedir(), '.local', 'state', 'chinese-weekly-report');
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
  Object.values(state.tutorLog || {}).forEach((v) => { if (v && v.act) see(dateOf(v.act)); });
  return last;
}

/* ---------- 劍橋英檢 ----------
 * eng = { fce: {日期: {項目: {ms,n,ok}}}, … }。只有每天的合計、沒有時刻，週報又在週日 20:00 發，
 * 所以英檢固定算「上週日到本週六」7 個完整的日子：週日晚上練的不會漏，也不會算兩次。 */
const ENG_LEVELS = ['ket', 'pet', 'fce', 'cae', 'cpe'];
const engActs = (day) => Object.values(day || {}).filter((r) => r && ((r.n || 0) > 0 || (r.ms || 0) >= 60000));
const md = (d) => d.slice(5).replace('-', '/');
// 最後一次練英檢的日期（只看這一期結束以前）
function lastEng(eng, win) {
  let last = '';
  ENG_LEVELS.forEach((lv) => Object.keys((eng || {})[lv] || {}).forEach((d) => {
    if (d > last && d <= win.end && engActs(eng[lv][d]).length) last = d;
  }));
  return last;
}
// 最近有在練、只是這一期沒練：講一聲，免得看起來像沒有這回事
function engIdleLine(eng, win, idleBefore) {
  const last = lastEng(eng, win);
  if (!last || last < idleBefore) return '';
  return last === win.end ? '🔤 劍橋英檢：今天有練，列進下一份' : `🔤 英檢本週沒練，最後 ${md(last)}`;
}
const ENG_ACT = { daily: '每日練習', spell: '拼字', uoe: '語言運用', reading: '閱讀', listening: '聽力', vocab: '單字卡', writing: '寫作', speaking: '口說', review: '模擬測驗', chk: '解析確認題' };
const ENG_WEAK_N = 5, ENG_WEAK_PCT = 65;   // 一項題型本週 ≥5 題、答對率低於 65% 才點名（12/13 夜檢）
function engSum(lvData, days) {
  let n = 0, ok = 0, ms = 0;
  const by = {};
  days.forEach((d) => Object.entries((lvData || {})[d] || {}).forEach(([act, r]) => {
    if (!r || !((r.n || 0) > 0 || (r.ms || 0) >= 60000)) return;
    n += r.n || 0; ok += r.ok || 0; ms += r.ms || 0;
    const b = by[act] || (by[act] = { n: 0, ok: 0 });
    b.n += r.n || 0; b.ok += r.ok || 0;
  }));
  return { n, ok, ms, by };
}
function engLine(eng, win) {
  const days = [win.prevSun].concat(win.days.slice(0, 6));
  const prevDays = days.map((d) => dateOf(startOf(d) - 7 * DAY));
  const parts = [];
  ENG_LEVELS.forEach((lv) => {
    const cur = engSum((eng || {})[lv], days), prev = engSum((eng || {})[lv], prevDays);
    const { n, ok, ms } = cur;
    if (!n && !ms) return;
    const bits = [n ? `${n} 題，答對 ${Math.round(100 * ok / n)}%` : '沒有計分的題目', ms ? `約 ${mins(ms)} 分鐘` : ''];
    if (prev.n || prev.ms) bits.push(`上週 ${prev.n} 題`);
    const weak = Object.entries(cur.by).filter(([, b]) => b.n >= ENG_WEAK_N && 100 * b.ok / b.n < ENG_WEAK_PCT)
      .sort((x, y) => x[1].ok / x[1].n - y[1].ok / y[1].n)[0];
    if (weak) bits.push(`最弱：${ENG_ACT[weak[0]] || weak[0]} ${Math.round(100 * weak[1].ok / weak[1].n)}%`);
    // 單字卡按 Know it 後的確認題（12/14 夜檢）：看得出按 Know it 是不是真的會
    const vc = days.reduce((a, d) => { const r = ((((eng || {}).vbcheck || {})[lv]) || {})[d] || {}; return { n: a.n + (+r.n || 0), ok: a.ok + (+r.ok || 0) }; }, { n: 0, ok: 0 });
    if (vc.n) bits.push(`單字確認題 ${vc.n} 題、答對 ${Math.round(100 * vc.ok / vc.n)}%`);
    parts.push(lv.toUpperCase() + ' ' + bits.filter(Boolean).join('，'));
  });
  if (!parts.length) return '';
  return `🔤 劍橋英檢（${md(days[0])}～${md(days[6])}）：${parts.join('；')}`;
}

// 已停用的題號（題目換掉了）不算進錯題本
const RETIRED = (() => {
  const w = {};
  try { new Function('window', fs.readFileSync(path.join(__dirname, '..', 'js', 'data', 'subjects.js'), 'utf8'))(w); } catch (e) { console.error('subjects.js 讀不到：' + e.message); }
  return w.APP_RETIRED || {};
})();
const isDue = (w, today) => !w.due || w.due <= today;   // 沒有到期日的一律算到期，全份同一個算法
// 錯題本：到期幾題、共幾題，到期的分成補習國文／補習英文／其他
function wrongTotals(state, tutor, today) {
  const book = (Array.isArray((state || {}).wrong) ? state.wrong : []).filter((w) => w && !RETIRED[w.t + ':' + w.id]);
  const subj = {};
  tutor.forEach((s) => (s.qs || []).forEach((q) => { subj[q.id] = s.subject || 'chinese'; }));
  const by = {}, bySubj = {};
  tutor.forEach((s) => { bySubj[s.subject || 'chinese'] = 0; });   // 0 題的科目也要列，下一期才比得出「到期 A→B」（12/13 夜檢）
  const due = book.filter((w) => isDue(w, today));
  due.forEach((w) => {
    const k = w.t === 'tutorCustom' && subj[w.id];
    if (k) bySubj[k] = (bySubj[k] || 0) + 1;
    const name = k ? '補習' + (k === 'chinese' ? '國文' : SUBJ[k] || k) : '其他';
    by[name] = (by[name] || 0) + 1;
  });
  const names = Object.keys(by).sort((a, b) => (a === '其他') - (b === '其他'));
  return { due: due.length, total: book.length, bySubj, split: names.some((n) => n !== '其他') ? names.map((n) => `${n} ${by[n]}`).join('、') : '' };
}
function dueText(t, prev) {
  const diff = prev ? t.due - prev.due : null;
  return `錯題本到期 ${t.due} 題` + (t.split ? `（${t.split}）` : '') +
    (diff == null ? '' : diff ? `，比上週${diff > 0 ? '多' : '少'} ${Math.abs(diff)} 題` : '，和上週一樣') + `；全部 ${t.total} 題`;
}

// 補習最常錯的 3 題（累計）。只錯過一次的不算「常錯」；之後已經連對 2 次的算學會了，不再列。
function tutorWrongLines(book, tutor) {
  const at = {};
  tutor.forEach((s) => (s.qs || []).forEach((q) => { at[q.id] = { s, q }; }));
  const list = book.filter((w) => w && w.t === 'tutorCustom' && at[w.id]);
  const out = [];
  const top = list.filter((w) => w.n >= 2 && (w.ok || 0) < 2).sort((a, b) => b.n - a.n || (b.lastWrong || 0) - (a.lastWrong || 0)).slice(0, 3);
  if (top.length) out.push(`  最常錯的 ${top.length} 題（累計）：`);
  top.forEach((w) => {
    const { s, q } = at[w.id];
    const ans = q.t === 'write' ? q.ch : (q.options || [])[q.answer];
    const text = q.t === 'write' ? `手寫 ${q.zhuyin || ''} ${q.hint || ''}` : String(q.q || '').replace(/^【[^】]*】\s*/, '');
    out.push(`  · [${s.title}] 錯 ${w.n} 次：${short(text, 60)}`, `    正解：${short(ans, 30)}`);
  });
  return out;
}

// #W7HN「今天先複習」用量：tutorDueLog[日期][科]={n,ok}，算上週日到本週六（跟英檢同一段，週日晚上做的不會漏也不重複）。
// 到期 A→B：A＝上一期 due.json 存的分科到期數，B＝這期；上期沒這科當 0、整期沒基準就只寫「到期 B 題」。
function tutorDueLines(log, win, prevSubj, curSubj) {
  const days = [win.prevSun].concat(win.days.slice(0, 6));
  const subjs = new Set(Object.keys(curSubj || {}));
  const use = {};
  days.forEach((d) => Object.entries((log || {})[d] || {}).forEach(([k, r]) => {
    if (!r || !r.n) return;
    const u = use[k] || (use[k] = { days: 0, n: 0, ok: 0 });
    u.days++; u.n += r.n; u.ok += r.ok || 0; subjs.add(k);
  }));
  const out = [];
  [...subjs].sort((a, b) => (a !== 'chinese') - (b !== 'chinese') || (a < b ? -1 : 1)).forEach((k) => {
    const u = use[k], B = (curSubj || {})[k] || 0;
    if (!u && !B && !(prevSubj && prevSubj[k])) return;   // 沒做、也沒到期：不列
    const A = prevSubj ? prevSubj[k] || 0 : null;
    const name = k === 'chinese' ? '國文' : SUBJ[k] || k;
    out.push(`  · 今天先複習（${name}）：` + (u ? `本週做 ${u.days} 天、${u.n} 題，答對 ${u.ok} 題` : '本週沒做') +
      `；到期 ${A == null ? '' : A + ' → '}${B} 題`);
  });
  return out;
}

// 一堂課的複習進度：本週清單與「還沒做完」共用這支，段數口徑才會一致（2026-12-09 夜檢）。
// seg＝已答對的段數；段數讀滿但沒按結束，跟 app.js tutorReadDone 一樣當作讀完。
function tutorProgress(v, s) {
  const segN = s ? (s.segs || []).length : 0, seg = (v && v.seg) || 0;
  const read = !!(v && v.read) || (segN > 0 && seg >= segN);
  return { read, seg, segN, text: read ? '複習完成' : `已讀 ${seg}${segN ? '/' + segN : ''} 段` };
}

// 這帳號有沒有真的用過補習複習（跟 app.js tutorUsed 同一判法）：只有家長標「不用補」的空紀錄不算（12/16 夜檢）
function tutorUsed(tl) {
  return Object.values(tl || {}).some((r) => !!(r && (r.runs || r.seg || r.read || r.cur || r.act)));
}
// 還沒做完的補習課（2026-12-09 Tony 選 A）：只看有補習紀錄的帳號；本週已列進度的不重複列。
// 最近的先列，最多 3 堂，其餘只講幾堂。
function tutorTodoLines(tl, tutor, end, listed) {
  if (!tutorUsed(tl)) return [];
  const todo = tutor.filter((s) => s.date && s.date <= end && !listed.has(s.id)).map((s) => {
    const v = tl[s.id];
    if (v && v.runs && v.total) return null;
    if (v && v.skip) return null;   // 家長標了「這堂不用補」
    if (v && v.cur && Object.keys(v.cur.a || {}).length) return { s, st: '測驗沒交卷' };   // 點開沒答題不算
    const pg = tutorProgress(v, s);
    if (pg.read) return { s, st: '讀完未測' };
    if (pg.seg) return { s, st: pg.text };
    return { s, st: '未開始' };
  }).filter(Boolean).sort((a, b) => (a.s.date < b.s.date ? 1 : a.s.date > b.s.date ? -1 : 0));
  if (!todo.length) return [];
  const out = [`  還沒做完的課（${todo.length} 堂）：`];
  const hasDate = (s) => s.title.includes(s.date) || s.title.includes(s.date.replace(/-/g, ''));
  todo.slice(0, 3).forEach(({ s, st }) => out.push(`  · ${hasDate(s) ? '' : s.date.slice(5).replace('-', '/') + ' '}${s.title}：${st}`));
  if (todo.length > 3) out.push(`  · 另有 ${todo.length - 3} 堂較早的`);
  return out;
}

// 一期的合計與每天做了什麼。本週、上週都走這支，兩邊算法才會一樣。
function weekTotals(state, win, now) {
  const days = win.days;
  const daily = mergeDaily(state.daily || {});
  const gen = state.gen || {};
  const reviews = state.review || [];   // 總結測驗歷次成績
  const answers = (state.answers || []).filter((a) => a && a.ts >= win.from && a.ts < win.to);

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
  return { answers, late, practised, dailyDone, sumN, sumOk, sumMs, dayLines };
}

// 跟上週比：題數與答對率。任一週少於 10 題，答對率會亂跳，不比。
function compareLine(cur, prev) {
  if (!cur.sumN && !prev.sumN) return '';
  const sign = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n);
  const pct = (t) => Math.round(100 * t.sumOk / t.sumN);
  let s = `📈 跟上週比：題數 ${prev.sumN} → ${cur.sumN}（${sign(cur.sumN - prev.sumN)}）`;
  if (cur.sumN >= 10 && prev.sumN >= 10) s += `，答對率 ${pct(prev)}% → ${pct(cur)}%（${sign(pct(cur) - pct(prev))}）`;
  return s;
}

function reportForUser(state, label, total, opt) {
  const { win, tutor } = opt;
  const now = opt.now == null ? win.to : opt.now;
  const days = win.days;
  const sessOfQ = {};
  tutor.forEach((s) => (s.qs || []).forEach((q) => { sessOfQ[q.id] = s; }));
  const catOf = (a) => (a.t === 'tutorCustom' && sessOfQ[a.id] ? sessOfQ[a.id].title : (CAT_NAME[a.t] || a.t));
  const cur = weekTotals(state, win, now);
  const { answers, late, practised, dailyDone, sumN, sumOk, sumMs, dayLines } = cur;
  const compare = compareLine(cur, weekTotals(state, weekWindow(0, win.prevSun), now));

  // 補習及學校複習：本週碰過的堂次
  const tl = state.tutorLog || {};
  // act＝最後一次讀段落或作答（v148 起）；at／ts 只在測驗交卷時更新。ts 是日期字串，當那天中午算
  const tutorAt = (v) => (v && (v.act || v.at || (v.ts && Date.parse(v.ts + 'T12:00:00+08:00')))) || 0;
  const tutorLines = Object.keys(tl).filter((id) => { const at = tutorAt(tl[id]); return at >= win.from && at < win.to; })
    .map((id) => {
      const s = tutor.find((x) => x.id === id), v = tl[id];
      const pg = tutorProgress(v, s), read = pg.text;
      const first = v.first && v.first.total ? `首次 ${v.first.pct}%、` : '';
      const noFirst = first ? '' : '（無首次資料）';
      // best 是答對題數不是百分比；點開沒答不算做到一半（跟 tutorTodoLines 同一判法，12/13 夜檢）
      const doing = v.cur && (v.cur.o || []).length && Object.keys(v.cur.a || {}).length ? `做到 ${Object.keys(v.cur.a || {}).length}/${v.cur.o.length} 題` : '';
      const test = !v.runs || !v.total ? (doing ? '測驗' + doing : pg.read ? '還沒測驗' : '測驗還沒開始')
        : `測驗 ${first}最佳 ${Math.round(100 * v.best / v.total)}%${noFirst}` + (doing ? `，重考${doing}` : '');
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

  const active = practised > 0 || late.length > 0 || tutorLines.length > 0;
  const lines = [];
  if (total > 1) lines.push(`👤 ${label}`);
  // 開頭兩行重點：練幾天、這週該陪看什麼（規則產生，不叫 AI）
  const eng = engLine(opt.eng, win);
  const engShow = eng || engIdleLine(opt.eng, win, idleDate(win));
  if (eng && !practised) lines.push(eng);      // K12 沒練、英檢有練：先講有練的
  lines.push(`⭐ K12 本週練 ${practised}/7 天` +
    (sumN ? `，共 ${sumN} 題，答對 ${Math.round(100 * sumOk / sumN)}%` : '') + (sumMs ? `，約 ${mins(sumMs)} 分鐘` : ''));
  lines.push('⭐ ' + [topCat ? `錯最多：${topCat[0]}（${topCat[1]} 題）` : (active ? '本週沒有答錯紀錄' : ''),
    dueText(wrongTotals(state, tutor, win.end), opt.prevDue)].filter(Boolean).join('；'));
  if (compare) lines.push(compare);
  // 本週 K12 沒練、而且雲端超過 7 天沒收到同步：分得出是沒練還是平板沒同步（2026-12-10 夜檢）
  if (!practised && opt.synced && dateOf(opt.synced) < dateOf(startOf(win.end) - 7 * DAY))
    lines.push(`⚠️ 雲端最後同步 ${md(dateOf(opt.synced))}，超過 7 天沒收到；可能是沒練，也可能是平板沒登入／沒連網，請看一下裝置`);
  if (engShow && !(eng && !practised)) lines.push(engShow);
  if (active) {
    lines.push('', `每日練習完成 ${dailyDone}/7 天。每天做了什麼：`, ...dayLines);
  }
  const tw = tutorWrongLines(book, tutor);
  const listed = new Set(Object.keys(tl).filter((id) => { const at = tutorAt(tl[id]); return at >= win.from && at < win.to; }));
  const todo = tutorTodoLines(tl, tutor, win.end, listed);
  const dueUse = tutorUsed(tl) ? tutorDueLines(state.tutorDueLog, win, (opt.prevDue || {}).subj, wrongTotals(state, tutor, win.end).bySubj) : [];
  if (tutorLines.length || dueUse.length || tw.length || todo.length) lines.push('', '補習及學校複習：', ...tutorLines, ...dueUse, ...todo, ...tw);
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

const idleDate = (win) => dateOf(startOf(win.end) - IDLE_DAYS * DAY);
// opt.prevDue：上一期存下的 {帳號id: {due,total}}，沒有就不比
// users：[{id, label, state, eng}] → 整份週報文字（state 空的＝只有英檢站帳號）
function buildReport(users, opt) {
  const { win } = opt;
  if (!users.length) {
    return '📚 K12學霸養成週報\n\n目前還沒有任何雲端同步資料。\n請確認孩子的裝置已用 Google 登入網站（右上角登入鈕），登入後練習紀錄才會同步上來。';
  }
  const idleBefore = idleDate(win);
  const parts = [], idle = [];
  let anyActive = false;
  users.forEach((u) => {
    const last = lastActive(u.state || {});
    if (last < idleBefore) {
      // K12 很久沒練、但 30 天內有練英檢：只列英檢那一行，不歸到「沒練習」
      const eng = engLine(u.eng, win), line = eng || engIdleLine(u.eng, win, idleBefore);
      if (line) { anyActive = anyActive || !!eng; parts.push(`👤 ${u.label}\n${line}`); return; }
      if (!u.state) return;
      const le = lastEng(u.eng, win), any = le > last ? le : last;   // K12 與英檢取較晚的
      idle.push(`${u.label}（${any ? '最後 ' + md(any) : '沒有紀錄'}）`); return; }
    const r = reportForUser(u.state, u.label, users.length, Object.assign({}, opt, { eng: u.eng, prevDue: (opt.prevDue || {})[u.id], synced: u.synced }));
    anyActive = anyActive || r.active;
    parts.push(r.text);
  });
  let body = `📚 K12學霸養成週報（${win.days[0]} ~ ${win.end}）\n\n` + parts.join('\n\n──────────\n\n');
  if (!anyActive) body = body.trimEnd() + '\n\n⚠️ 本週完全沒有任何練習紀錄，提醒孩子每天做一回！';
  if (idle.length) body += `\n\n──────────\n\n💤 ${IDLE_DAYS} 天以上沒練習：${idle.join('、')}`;
  return body;
}

// 家長在自己手機標「這堂不用補」也會推進雲端的更新時間，那不是孩子裝置的同步 → 用標記前的時間
function syncedAt(state, updatedAt) {
  const at = Number(updatedAt) || 0, m = (state || {}).parentMark;
  return m && m.at === at ? Number(m.was) || 0 : at;
}
function loadUsers() {
  const Database = require(path.join(BACKEND, 'node_modules', 'better-sqlite3'));
  const db = new Database(DB_PATH, { readonly: true });
  const rows = db.prepare("SELECT user_id, blob, updated_at FROM progress WHERE app='chinese' AND level='main'").all();
  const engBy = {}, engSynced = {};
  db.prepare("SELECT user_id, level, blob, updated_at FROM progress WHERE app='lanexammock'").all().forEach((r) => {
    engSynced[r.user_id] = Math.max(engSynced[r.user_id] || 0, Number(r.updated_at) || 0);
    try {
      const b = JSON.parse(r.blob), t = JSON.parse(b[r.level + '.tlog'] || 'null');
      if (t) (engBy[r.user_id] = engBy[r.user_id] || {})[r.level] = t;
      const vc = JSON.parse(b[r.level + '.vbcheck_log'] || 'null');   // 單字確認題 {日期:{n,ok}}，放 eng.vbcheck[級別]
      if (t && vc) (engBy[r.user_id].vbcheck = engBy[r.user_id].vbcheck || {})[r.level] = vc;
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
    if (state) users.push({ id: row.user_id, label: emails[row.user_id] || `帳號 ${i + 1}（尚未取得 email，該裝置下次同步後自動補上）`, state, eng: engBy[row.user_id], synced: syncedAt(state, row.updated_at), engSynced: engSynced[row.user_id] || 0 });
    if (state) delete engBy[row.user_id];
  });
  Object.keys(engBy).forEach((id) => users.push({ id, label: emails[id] || '英檢帳號（尚未取得 email）', state: null, eng: engBy[id], engSynced: engSynced[id] || 0 }));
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
      if (j.ok) return i;   // 回傳重試了幾次，記進 sent 檔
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

/* 本機紀錄：一期一個 sent-<週日>.json（整份訊息＋已送則數）。送到一半失敗，systemd 10 分鐘後重跑，
 * 從沒送出的那一則接著送；已經發完的期別再跑一次不會重發（要重發加 --resend）。 */
function readJson(file, dflt) {
  let raw;
  try { raw = fs.readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return dflt; throw e; }
  return JSON.parse(raw);
}
function writeJson(file, obj) {      // 先寫暫存檔再換名，寫到一半當機也不會留下壞檔
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  fs.writeFileSync(file + '.tmp', JSON.stringify(obj), { mode: 0o600 });
  fs.renameSync(file + '.tmp', file);
}
async function deliver(end, make, send, dir, resend) {
  const file = path.join(dir, `sent-${end}.json`);
  let job = resend ? null : readJson(file, null);
  if (!job) { const madeAt = Date.now(); job = Object.assign({ sent: 0, retries: 0, madeAt }, make()); writeJson(file, job); }
  const from = job.sent;
  while (job.sent < job.texts.length) {
    const tries = await send(job.texts[job.sent]);
    if (tries) job.retries = (job.retries || 0) + tries;
    job.sent++;
    writeJson(file, job);
  }
  // 到期數等整份送成功才記。重跑也走這裡，所以送完、還沒記就中斷的也補得回來
  const dueFile = path.join(dir, 'due.json');
  const hist = readJson(dueFile, {});
  hist[end] = job.due;
  Object.keys(hist).sort().slice(0, -12).forEach((k) => delete hist[k]);
  writeJson(dueFile, hist);
  return job.texts.length - from;
}

// 發送後自檢（2026-12-10 夜檢，0 token）：整份送滿、due.json 有這期且每人都有 subj、內容沒有 NaN／undefined。
// 回傳問題清單，空的＝過。main 送完自動跑，不過就 tg-send 到 chinese 頻道；也可單跑 --check [--end 週日]
function checkSent(end, dir) {
  const bad = [];
  const job = readJson(path.join(dir, `sent-${end}.json`), null);
  if (!job) return [`沒有 sent-${end}.json（這期沒發）`];
  if (job.sent !== job.texts.length) bad.push(`只送了 ${job.sent}/${job.texts.length} 則`);
  const due = readJson(path.join(dir, 'due.json'), {})[end];
  if (!due) bad.push(`due.json 沒有 ${end} 這期`);
  else Object.entries(due).forEach(([id, d]) => { if (!d || typeof d.subj !== 'object') bad.push(`due.json 帳號 ${id.slice(0, 6)}… 缺分科 subj`); });
  job.texts.forEach((t, i) => { const m = /NaN|undefined|\[object Object\]/.exec(t); if (m) bad.push(`第 ${i + 1} 則有「${m[0]}」`); });
  return bad;
}
// --check 加看內容（12/15 夜檢）：把送出的「今天先複習」行與英檢行印出來，對 due.json（到期 A→B）和資料庫（題數、天數、英檢）。
// 送出之後那個帳號又同步過，資料庫的數字本來就可能變 → 只提醒（notes），不算不過。上一期沒有基準：複習行只印不比，英檢照比。
function checkLines(end, dir, users, tutor, sentAt) {
  const out = { lines: [], bad: [], notes: [] };
  const job = readJson(path.join(dir, `sent-${end}.json`), null);
  if (!job) return out;
  const win = weekWindow(0, end), hist = readJson(path.join(dir, 'due.json'), {});
  const cur = hist[end] || {}, prev = hist[win.prevSun];
  const blocks = job.texts.map((t) => t.replace(/^（\d+\/\d+）\n/, '')).join('\n').split('──────────');
  const isDueLine = (l) => l.includes('今天先複習（'), isEng = (l) => l.startsWith('🔤 劍橋英檢（');
  if (!prev) out.notes.push(`due.json 沒有上一期 ${win.prevSun}，複習行只印不比`);
  users.forEach((u) => {
    const block = users.length > 1 ? blocks.find((b) => b.split('\n').includes('👤 ' + u.label)) : blocks[0];
    const rows = (block || '').split('\n'), due = rows.filter(isDueLine), eng = rows.filter(isEng);
    due.concat(eng).forEach((l) => out.lines.push(`${u.label}：${l.trim()}`));
    const st = u.state || {};
    // 30 天沒練的帳號只有英檢行，不列複習行
    const wantDue = rows.some((l) => l.startsWith('⭐ K12')) && tutorUsed(st.tutorLog)
      ? tutorDueLines(st.tutorDueLog, win, ((prev || {})[u.id] || {}).subj, (cur[u.id] || {}).subj) : [];
    const wantEng = [engLine(u.eng, win)].filter(Boolean);
    const later = (u.synced || 0) > sentAt;
    // A→B 兩個數字都在 due.json，跟同步無關，對不上一定是錯
    const ab = (ls) => ls.map((l) => l.replace(/^.*今天先複習（(.+?)）.*；/, '$1 ')).join('｜');
    // 送出後才補同步上來的作答，會讓原本沒列的科多出「0 → 0」一行，不是送錯
    const same = ab(due) === ab(later ? wantDue.filter((l) => !/到期 0 → 0 題/.test(l) || ab(due).includes(ab([l]))) : wantDue);
    if (prev && !same) out.bad.push(`${u.label} 到期數：送出「${ab(due) || '沒有這行'}」，due.json 是「${ab(wantDue) || '不該有'}」`);
    const diff = (name, got, want, synced, old) => {
      if (got.join('\n') === want.join('\n')) return;
      const msg = `${u.label} ${name}：送出「${got.map((l) => l.trim()).join('｜') || '沒有這行'}」，資料庫現在算是「${want.map((l) => l.trim()).join('｜') || '沒有'}」`;
      if (old) out.notes.push(msg + old); else if (synced > sentAt) out.notes.push(msg + '（送出後又同步過，數字可能因此不同）'); else out.bad.push(msg);
    };
    if (prev && same) diff('今天先複習', due, wantDue, u.synced || 0);
    // 沒有 madeAt 的是 12/16 以前的舊版寫法，那時的英檢行沒有最弱題型等欄位，拿現在的寫法比一定不同
    diff('英檢', eng, wantEng, u.engSynced || 0, job.madeAt ? '' : '（舊版週報的寫法，不比）');
  });
  return out;
}
function alertChinese(msg) {
  const tg = path.join(os.homedir(), 'TelegramClaude', 'claude-shared', 'machines', 'claudebot500', 'tg-sessions', 'tg-send.sh');
  try { require('child_process').execFileSync(tg, ['chinese'], { input: msg, timeout: 60000 }); return true; } catch (e) { console.error('告警送不出去：' + e.message); return false; }
}

async function main(argv) {
  argv = argv || [];
  const at = argv.indexOf('--end');
  const endArg = at >= 0 ? argv[at + 1] : '';
  if (at >= 0 && !(/^\d{4}-\d{2}-\d{2}$/.test(endArg || '') && weekday(endArg) === 0)) throw new Error('--end 要給一個週日，例 2026-12-06');
  const now = Date.now();
  const win = weekWindow(now, endArg);
  const make = () => {
    const users = loadUsers(), tutor = loadTutor();
    const prevDue = readJson(path.join(STATE_DIR, 'due.json'), {})[win.prevSun];
    const body = buildReport(users, { now, win, tutor, prevDue });
    // Telegram 單則訊息上限 4096 字元：人一多整份週報就會超過，整份發送失敗
    // （沒有任何一段送出去，等於整週沒有回報）。切段送，段落界線優先切在空行上。
    const chunks = splitForTelegram(body, 3900);
    const due = {};   // subj：補習各科到期數，#W7HN「到期 A→B」的基準（12/09 夜檢）
    users.forEach((u) => { if (u.state) { const t = wrongTotals(u.state, tutor, win.end); due[u.id] = { due: t.due, total: t.total, subj: t.bySubj }; } });
    return { texts: chunks.map((c, i) => (chunks.length > 1 ? `（${i + 1}/${chunks.length}）\n${c}` : c)), due };
  };
  if (argv.includes('--check')) {
    const bad = checkSent(win.end, STATE_DIR);
    console.log(bad.length ? `✗ ${win.end} 期自檢不過：\n- ` + bad.join('\n- ') : `✓ ${win.end} 期自檢通過`);
    const sentFile = path.join(STATE_DIR, `sent-${win.end}.json`), job = readJson(sentFile, null);
    if (job) {
      console.log(`連線重試：${job.retries == null ? '無紀錄' : job.retries + ' 次'}`);
      const c = checkLines(win.end, STATE_DIR, loadUsers(), loadTutor(), job.madeAt || fs.statSync(sentFile).mtimeMs);
      console.log('送出的複習行與英檢行：\n' + (c.lines.map((l) => '- ' + l).join('\n') || '- （沒有）'));
      c.notes.forEach((x) => console.log('ℹ️ ' + x));
      console.log(c.bad.length ? '✗ 內容對不上：\n- ' + c.bad.join('\n- ') : c.notes.length ? '' : '✓ 內容跟 due.json、資料庫一致');
      bad.push(...c.bad);
    }
    if (bad.length) process.exitCode = 1;
    return;
  }
  if (argv.includes('--dry-run')) {
    const { texts } = make();
    console.log(texts.join('\n\n=====（下一則）=====\n\n'));
    console.log(`\n[dry-run] ${texts.length} 則，沒有發送`);
    return;
  }
  // brain 沒有 IPv6 對外路由（12/13 實測 curl -6 連不到、-4 正常），11/15、12/13 兩期第一次連線都 ETIMEDOUT → 先走 IPv4
  require('dns').setDefaultResultOrder('ipv4first');
  const url = `https://api.telegram.org/bot${tgToken()}/sendMessage`;
  let n;
  try { n = await deliver(win.end, make, (t) => sendChunk(url, t), STATE_DIR, argv.includes('--resend')); }
  catch (e) { e.message = `週報 ${win.end} 期發送失敗（已送的不會重送，重跑只補沒送的）：` + e.message; throw e; }   // 告警看 journal 就知道是哪一期
  console.log(n ? `weekly report sent（${n} 則）` : `${win.end} 這一期已經發過，沒有重發`);
  const bad = checkSent(win.end, STATE_DIR);
  // 內容也自動核對（12/16 夜檢）。核對本身出錯只告警，不讓 systemd 以為週報沒發成又重跑
  try {
    const job = readJson(path.join(STATE_DIR, `sent-${win.end}.json`), null);
    const c = checkLines(win.end, STATE_DIR, loadUsers(), loadTutor(), (job && job.madeAt) || now);
    c.notes.forEach((x) => console.log('ℹ️ ' + x));
    bad.push(...c.bad);
  } catch (e) { bad.push('內容核對沒跑成：' + e.message); }
  if (bad.length) { console.error('自檢不過：' + bad.join('；')); alertChinese(`⚠️ 家長週報 ${win.end} 期發送後自檢不過：\n- ${bad.join('\n- ')}\n（檔在 ~/.local/state/chinese-weekly-report/，重查：node tools/weekly-report.js --check --end ${win.end}）`); }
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
module.exports = { main, tutorUsed, ENG_LEVELS, loadUsers, alertChinese, syncedAt, lastEng, dateOf, STATE_DIR, readJson, writeJson, tgToken, checkSent, checkLines, splitForTelegram, mergeDaily, weekWindow, lastActive, reportForUser, buildReport, engLine, tutorWrongLines, tutorTodoLines, tutorDueLines, tutorProgress, wrongTotals, deliver, sendChunk, CAT_NAME, ACT_NAME, SUBJ };

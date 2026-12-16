#!/usr/bin/env node
/* 孩子連 3 天沒練就發一則到 chinese 頻道（2026-12-16 Tony 選 A）。純腳本、0 token。
 *   node tools/idle-alert.js            每天台北 08:00 由 chinese-idle-alert.timer 跑
 *   node tools/idle-alert.js --dry-run  只印不發、不記狀態
 * - 「有練」＝K12Review 或英檢站任一邊有作答紀錄。英檢只停在頁面沒作答不算（家長週報停留滿 1 分鐘就列，這裡比較嚴）；
 *   寫作、口說從不記題數，這兩項才看計時滿 1 分鐘（12/16 夜檢）
 * - 早上跑，所以「連 3 天」是 3 個過完的整天，今天不算
 * - 同一次中斷只發一則：最後練習日跟上次發的一樣就不再發；變了也要離上次發滿 3 天（補傳舊紀錄不會馬上又發一則）
 * - 某個帳號找不到：記下來、其他人照查照發，最後告警一則
 * - 停超過 30 天當作沒在用，不發
 * 看哪些帳號寫在 ~/.local/state/chinese-weekly-report/idle-kids.json（repo 是公開的，email 不進 git）：
 *   [{"email":"…","name":"…"}] */
'use strict';
const path = require('path');
const R = require('./weekly-report.js');
const DAY = 86400000, IDLE_DAYS = 3, STALE_DAYS = 30;
const KIDS = path.join(R.STATE_DIR, 'idle-kids.json'), SENT = path.join(R.STATE_DIR, 'idle-sent.json');
const num = (d) => Date.parse(d + 'T00:00:00Z') / DAY;
const md = (d) => d.slice(5).replace('-', '/');

// 英檢最後一次真的有作答的日期
const TIMED = ['writing', 'speaking'];
function lastEngDone(eng, today) {
  let last = '';
  R.ENG_LEVELS.forEach((lv) => Object.entries((eng || {})[lv] || {}).forEach(([d, day]) => {
    if (d > last && d <= today && Object.entries(day || {}).some(([act, r]) => r && (r.n > 0 || (TIMED.includes(act) && r.ms >= 60000)))) last = d;
  }));
  return last;
}

// 回傳要發的清單 [{email, last, idle, text}]；sent = {email: {last, at}}；找不到的帳號寫進 errs
function idleList(users, kids, sent, today, errs = []) {
  const out = [];
  kids.forEach((k) => {
    const u = users.find((x) => x.label === k.email);
    if (!u) { errs.push(`找不到 ${k.name} 的帳號資料，請檢查 idle-kids.json`); return; }
    const k12 = u.state ? R.lastActive(u.state) : '', eng = lastEngDone(u.eng, today);
    const last = k12 > eng ? k12 : eng;
    if (!last) return;
    const idle = num(today) - num(last) - 1;      // 中間過完的整天數
    if (idle < IDLE_DAYS || idle > STALE_DAYS) return;
    const s = sent[k.email];
    if (s && (last === s.last || num(today) - num(s.at) < IDLE_DAYS)) return;
    const up = Math.max(u.synced || 0, u.engSynced || 0);
    out.push({ email: k.email, last, idle, text: `📭 ${k.name} 連 ${idle} 天沒有練習紀錄（K12 和英檢都算）\n` +
      `最後練習：${md(last)}${k12 && eng ? `（K12 ${md(k12)}、英檢 ${md(eng)}）` : ''}\n` +
      (up ? `雲端最後收到上傳：${md(R.dateOf(up))}\n` : '') +
      '如果其實有練，就是裝置沒登入或沒連網，回我一聲我來查。這次中斷只提醒這一則。' });
  });
  return out;
}

async function main(argv) {
  const kids = R.readJson(KIDS, null);
  if (!Array.isArray(kids) || !kids.length) throw new Error('沒有 idle-kids.json，不知道要看哪些帳號');
  const sent = R.readJson(SENT, {}), today = R.dateOf(Date.now());
  const errs = [], list = idleList(R.loadUsers(), kids, sent, today, errs);
  if (argv.includes('--dry-run')) { console.log(list.map((x) => x.text).join('\n\n') || '沒有要發的'); errs.forEach((e) => console.log('⚠️ ' + e)); return; }
  require('dns').setDefaultResultOrder('ipv4first');
  let n = 0;
  for (const x of list) {
    try { await R.sendChunk(`https://api.telegram.org/bot${R.tgToken()}/sendMessage`, x.text); }
    catch (e) { errs.push(e.message); continue; }
    n++;
    sent[x.email] = { last: x.last, at: today };
    R.writeJson(SENT, sent);        // 發一則記一則，後面失敗也不會重發前面的
  }
  console.log(`發了 ${n} 則`);
  if (errs.length) throw new Error(errs.join('；'));
}
if (require.main === module) main(process.argv.slice(2)).catch((e) => {
  console.error(e.message);
  // 告警送出去了就正常結束，免得 systemd 的 OnFailure 又發一則；告警送不出、或腳本根本載不起來才靠 OnFailure
  const told = !process.argv.includes('--dry-run') && R.alertChinese('⚠️ 斷練提醒有問題：' + e.message);
  process.exit(told ? 0 : 1);
});
module.exports = { idleList, lastEngDone };

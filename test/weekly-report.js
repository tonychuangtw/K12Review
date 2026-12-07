// 家長週報測試（node test/weekly-report.js）：不碰資料庫、不發訊息
'use strict';
const fs = require('fs');
const path = require('path');
const R = require('../tools/weekly-report.js');
let failed = 0;
const ok = (c, m) => { if (c) console.log('  ✓ ' + m); else { failed++; console.error('  ✗ ' + m); } };
const tpe = (s) => Date.parse(s + '+08:00');
const tutor = [{ id: 's1', title: '國文第一堂', segs: [1, 2, 3], qs: [{ id: 'q1' }, { id: 'q2' }] }];

(async () => {
  console.log('家長週報');
  // 名稱：app.js 有的類別與練習項目，週報都要有中文名
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  const keys = (name) => {
    const body = new RegExp('var ' + name + ' = \\{([\\s\\S]*?)\\};').exec(src)[1];
    return [...body.matchAll(/(\w+): '/g)].map((m) => m[1]);
  };
  for (const [name, have] of [['CAT_NAME', R.CAT_NAME], ['ACT_NAME', R.ACT_NAME]]) {
    const ks = keys(name), miss = ks.filter((k) => !have[k]);
    ok(ks.length > 10 && !miss.length, `${name} 都有中文名（缺：${miss.join('、') || '無'}；缺就補進 tools/weekly-report.js）`);
  }

  // 日期：不管機器時區
  const win = R.weekWindow(tpe('2026-12-13T20:00:05'));
  ok(win.end === '2026-12-13' && win.days[0] === '2026-12-07' && win.prevSun === '2026-12-06', '週日 20:00 跑＝週一到週日');
  ok(R.weekWindow(tpe('2026-12-14T00:30:00')).end === '2026-12-13', '週一凌晨補跑仍是上一個週日');
  ok(R.weekWindow(tpe('2026-12-13T00:10:00')).end === '2026-12-13', '台北週日凌晨（UTC 還是週六）算週日');

  const bad = (ts, id, q) => ({ ts: tpe(ts), t: 'tutorCustom', ok: 0, id, q, chosen: '甲', correct: '乙' });
  const state = {
    tlog: {
      '2026-12-06': { chinese: { import: { ms: 600000, n: 30, ok: 20 } } },
      '2026-12-08': { chinese: { import: { ms: 300000, n: 3, ok: 1 } }, english: { concept: { ms: 20000, n: 0, ok: 0 } } },
    },
    answers: [
      bad('2026-12-06T19:00:00', 'q1', '已報過的題'),
      bad('2026-12-06T21:00:00', 'q1', '題幹一'),
      { ts: tpe('2026-12-06T21:01:00'), t: 'tutorCustom', ok: 1 },
      bad('2026-12-08T18:00:00', 'q1', '題幹一'),
      bad('2026-12-08T18:01:00', 'q2', '題幹二'),
    ],
    wrong: [{ t: 'tutorCustom', id: 'q1', n: 9, due: '2026-12-10' }, { t: 'tutorCustom', id: 'q2', n: 1, due: '2026-12-20' }],
    tutorLog: { s1: { read: true, seg: 3, runs: 2, best: 20, last: 20, total: 25, ts: '2026-12-08', first: { ok: 15, total: 25, pct: 60 } } },
    eduLog: { x: { ts: tpe('2026-12-09T18:00:00'), read: 1 } },
  };
  const opt = { win, tutor, now: win.to };
  const t = R.reportForUser(state, '孩子', 1, opt).text;
  ok(/本週練 1\/7 天，共 5 題，答對 40%，約 5 分鐘/.test(t), '只練補習複習也算有練；eduLog 的 ts 不算');
  ok(/12-08\(二\) 國語匯入題庫／補習複習 3 題對 1・5 分/.test(t), '每天列項目、題數、分鐘');
  ok(/12-06\(日\) 20:00 後補列：2 題對 1/.test(t), '上週日只補 20:00 後的');
  ok(!/已報過的題/.test(t), '上週日 20:00 前的不重複計');
  ok(/（錯 2 次）題幹一/.test(t) && /他選：甲｜正解：乙/.test(t) && !/錯 9 次/.test(t), '錯題印題幹、他選、正解，次數只算本週');
  ok(/錯最多：國文第一堂（3 題）；錯題本今天該複習 1 題（共 2 題）/.test(t), '重點行：最常錯的堂次與到期錯題');
  ok(/國文第一堂：複習完成，測驗 首次 60%、最佳 80%/.test(t), '列出補習堂次（ts 是日期字串、best 是題數）');

  // 晚補跑：週日 20:00 後的留給下一份
  const s2 = { tlog: { '2026-12-13': { chinese: { drill: { ms: 60000, n: 5, ok: 5 } } } },
    answers: [1, 2].map((i) => ({ ts: tpe('2026-12-13T10:0' + i + ':00'), t: 'idioms', ok: 1 }))
      .concat([1, 2, 3].map((i) => ({ ts: tpe('2026-12-13T21:0' + i + ':00'), t: 'idioms', ok: 1 }))) };
  ok(/共 2 題/.test(R.reportForUser(s2, '', 1, { win, tutor, now: tpe('2026-12-13T22:00:00') }).text), '晚補跑不吃進 20:00 後的題目');
  ok(/共 3 題/.test(R.reportForUser(s2, '', 1, { win: R.weekWindow(0, '2026-12-20'), tutor }).text), '那 3 題會在下一份補列');

  // 停用帳號收成一行
  const idle = { gen: { '2026-09-20': { n: 3, ok: 1 } } };
  const all = R.buildReport([{ label: 'A', state }, { label: 'B', state: idle }, { label: 'C', state: {} }], opt);
  ok(/沒練習：B（最後 09\/20）、C（沒有紀錄）/.test(all) && !/👤 B/.test(all), '30 天沒作答的帳號併成末尾一行');
  ok(!/完全沒有任何練習/.test(all), '有人只做補習複習時不說「完全沒有練習」');
  ok(/完全沒有任何練習/.test(R.buildReport([{ label: 'B', state: idle }], opt)), '真的都沒練才提醒');

  // 發送重試
  const run = async (plan) => {
    let n = 0; const waits = [];
    const deps = { wait: async (ms) => { waits.push(ms); }, fetch: async () => {
      const p = plan[Math.min(n++, plan.length - 1)];
      if (p === 'net') { const e = new TypeError('fetch failed'); e.cause = { code: 'ETIMEDOUT' }; throw e; }
      return { json: async () => p };
    } };
    let err = null;
    try { await R.sendChunk('https://x/botSECRET/', 'hi', deps); } catch (e) { err = e; }
    return { n, waits, err };
  };
  let r = await run(['net', 'net', { ok: true }]);
  ok(!r.err && r.n === 3 && r.waits[1] > r.waits[0], '連線逾時會退避重試到成功');
  r = await run(['net']);
  ok(r.err && r.n === 4 && /ETIMEDOUT/.test(r.err.message) && !/SECRET/.test(r.err.message), '最多再試 3 次才失敗，錯誤訊息不含 token');
  r = await run([{ ok: false, error_code: 400 }]);
  ok(r.err && r.n === 1, '內容錯誤不重試');
  r = await run([{ ok: false, error_code: 429, parameters: { retry_after: 90 } }, { ok: true }]);
  ok(!r.err && r.waits[0] === 90000, '被限速照 Telegram 給的秒數等');

  console.log(failed ? `\n${failed} 項失敗` : '\n全部通過');
  process.exit(failed ? 1 : 0);
})();

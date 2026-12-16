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
  ok(/⭐ K12 本週練 1\/7 天，共 5 題，答對 40%，約 5 分鐘/.test(t), '只練補習複習也算有練；eduLog 的 ts 不算');
  ok(/12-08\(二\) 國語匯入題庫／補習複習 3 題對 1・5 分/.test(t), '每天列項目、題數、分鐘');
  ok(/12-06\(日\) 20:00 後補列：2 題對 1/.test(t), '上週日只補 20:00 後的');
  ok(!/已報過的題/.test(t), '上週日 20:00 前的不重複計');
  ok(/（錯 2 次）題幹一/.test(t) && /他選：甲｜正解：乙/.test(t) && !/（錯 9 次）/.test(t), '錯題印題幹、他選、正解，次數只算本週');
  ok(/錯最多：國文第一堂（3 題）；錯題本到期 1 題（補習國文 1）；全部 2 題/.test(t), '重點行：最常錯的堂次與到期錯題');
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
  // 本週沒練＋雲端超過 7 天沒同步 → 印最後同步日；有同步就不印
  const lastWk = { gen: { '2026-11-28': { n: 3, ok: 1 } } };
  const stale = R.buildReport([{ label: 'S', state: lastWk, synced: tpe('2026-11-28T20:00:00') }], opt);
  const fresh = R.buildReport([{ label: 'S', state: lastWk, synced: tpe('2026-12-12T20:00:00') }], opt);
  ok(/雲端最後同步 11\/28/.test(stale) && !/雲端最後同步/.test(fresh), '本週沒練且超過 7 天沒同步才印最後同步日');

  // 補習到期錯題、最常錯 3 題
  const tu = [{ id: 'a', title: '國文堂', qs: [{ id: 'q1', q: '【國文堂】題一', options: ['甲', '乙'], answer: 1 }, { id: 'q2', t: 'write', ch: '鴞', zhuyin: 'ㄒㄧㄠ', hint: '貓頭鷹' }] },
    { id: 'b', title: '英文堂', subject: 'english', qs: [{ id: 'e1', q: 'E', options: ['x', 'y'], answer: 0 }] }];
  const wl = R.tutorWrongLines([{ t: 'tutorCustom', id: 'q1', n: 2, due: '2026-12-13' }, { t: 'tutorCustom', id: 'q2', n: 4, due: '2026-12-20' },
    { t: 'tutorCustom', id: 'e1', n: 1, due: '2026-12-01' }, { t: 'tutorCustom', id: '已刪的題', n: 9, due: '2026-12-01' }, { t: 'idioms', id: 'q1', n: 9, due: '2026-12-01' }], tu).join('\n');
  ok(R.wrongTotals({ wrong: [{ t: 'reading', id: 'r305' }, { t: 'reading', id: 'r085' }] }, [], '2026-12-13').total === 1, '已停用的題號不算進錯題本');
  const wt = R.wrongTotals({ wrong: [{ t: 'tutorCustom', id: 'q1', due: '2026-12-13' }, { t: 'tutorCustom', id: 'e1' }, { t: 'idioms', id: 'q1', due: '2026-12-01' }, { t: 'idioms', id: 'q9', due: '2026-12-14' }] }, tu, '2026-12-13');
  ok(wt.due === 3 && wt.total === 4 && wt.split === '補習國文 1、補習英文 1、其他 1', '到期只有一個數，沒有到期日的算到期（' + wt.split + '）');
  ok(JSON.stringify(wt.bySubj) === '{"chinese":1,"english":1}', 'due.json 要存的補習分科到期數（' + JSON.stringify(wt.bySubj) + '）');
  // 還沒做完的課：沒有補習紀錄的帳號不列；本週已列的不重複；最近的先列，最多 3 堂
  const tc = [1, 2, 3, 4, 5, 6].map((i) => ({ id: 'c' + i, date: '2026-12-0' + i, title: '課' + i, segs: [1, 2, 3, 4], qs: [] }));
  ok(!R.tutorTodoLines({}, tc, '2026-12-13', new Set()).length, '沒有補習紀錄的帳號不列還沒做的課');
  const td = R.tutorTodoLines({ c1: { read: 1 }, c2: { runs: 1, total: 5 }, c3: { seg: 2 }, c4: { read: 1, runs: 1, total: 3 }, c5: { read: 1 } }, tc, '2026-12-05', new Set(['c5'])).join('\n');
  ok(/還沒做完的課（2 堂）[\s\S]*12\/03 課3：已讀 2\/4 段[\s\S]*12\/01 課1：讀完未測/.test(td) && !/課2|課4|課5|課6/.test(td), '只列沒測完的，本週已列與還沒上的課不列（' + td + '）');
  const t4 = R.tutorTodoLines({ c6: { runs: 1, total: 2 } }, tc, '2026-12-13', new Set()).join('\n');
  ok(/（5 堂）/.test(t4) && /12\/05 課5：未開始/.test(t4) && /另有 2 堂較早的/.test(t4) && !/課2：/.test(t4), '最多列 3 堂，其餘只講幾堂（' + t4 + '）');
  // 夜檢 12/11：點開沒答題不算測驗沒交卷；標題已含日期（無連字號）不再前綴；同一天照原順序
  const t5 = R.tutorTodoLines({ c1: { read: 1, cur: { o: ['x', 'y'], a: {} } }, c2: { read: 1, cur: { o: ['x', 'y'], a: { x: 1 } } } }, tc, '2026-12-02', new Set()).join('\n');
  ok(/課1：讀完未測/.test(t5) && /課2：測驗沒交卷/.test(t5), '點開測驗沒答題仍算讀完未測（' + t5 + '）');
  const tdt = [{ id: 'd1', date: '2026-12-04', title: '吳敏男國文20261204', segs: [], qs: [] }, { id: 'd2', date: '2026-12-04', title: '學校英文', segs: [], qs: [] }];
  const t6 = R.tutorTodoLines({ zz: { act: 1 } }, tdt, '2026-12-05', new Set()).join('\n');
  ok(/· 吳敏男國文20261204：/.test(t6) && /· 12\/04 學校英文：/.test(t6) && t6.indexOf('吳敏男') < t6.indexOf('學校英文'), '標題有日期不重複印、同日照原順序（' + t6 + '）');
  // 夜檢 12/13：0 題的科目也要列；家長標「這堂不用補」的不列
  ok(JSON.stringify(R.wrongTotals({ wrong: [{ t: 'tutorCustom', id: 'q1', due: '2026-12-13' }] }, tu, '2026-12-13').bySubj) === '{"chinese":1,"english":0}', 'bySubj 列出 0 題的科目');
  ok(!/課1/.test(R.tutorTodoLines({ c1: { read: 1, skip: 1 }, c2: { read: 1 } }, tc, '2026-12-05', new Set()).join('\n')), '標了不用補的課不列進還沒做完');
  // 家長標記會推進雲端更新時間，那不算孩子的裝置同步；孩子之後自己上傳就照新時間
  ok(R.syncedAt({ parentMark: { at: 900, was: 500 } }, 900) === 500 && R.syncedAt({ parentMark: { at: 900, was: 500 } }, 950) === 950 && R.syncedAt({}, 7) === 7, '家長標「不用補」不算孩子的裝置同步');
  // 斷練提醒：整 3 天才發、同一次中斷只發一則、英檢有練不發、停太久不發
  const { idleList } = require('../tools/idle-alert.js');
  const kid = (k12, eng) => [{ label: 'k', state: { answers: k12 ? [{ ts: tpe(k12 + 'T18:00:00') }] : [] }, eng: eng ? { fce: { [eng]: { daily: { ms: 0, n: 5, ok: 3 } } } } : undefined, synced: tpe('2026-12-07T21:44:00') }];
  const idleOf = (u, sent, d) => idleList(u, [{ email: 'k', name: '小明' }], sent || {}, d);
  ok(idleOf(kid('2026-12-06'), {}, '2026-12-09').length === 0 && idleOf(kid('2026-12-06'), {}, '2026-12-10').length === 1, '過完整整 3 天沒練才提醒');
  ok(/小明 連 3 天[\s\S]*最後練習：12\/06[\s\S]*上傳：12\/07/.test(idleOf(kid('2026-12-06'), {}, '2026-12-10')[0].text), '提醒寫明停幾天、最後練習與最後上傳');
  ok(idleOf(kid('2026-12-06', '2026-12-09'), {}, '2026-12-10').length === 0, 'K12 沒練、英檢有練，不提醒');
  const st1 = { k: { last: '2026-12-06', at: '2026-12-10' } };
  ok(idleOf(kid('2026-12-06'), st1, '2026-12-11').length === 0 && idleOf(kid('2026-12-07'), st1, '2026-12-12').length === 0, '同一次中斷只發一則，晚同步上來的舊紀錄也不重發');
  ok(idleOf(kid('2026-12-10'), st1, '2026-12-14').length === 1, '回來練過又停 3 天，才再提醒');
  ok(idleOf(kid('2026-10-01'), {}, '2026-12-10').length === 0, '停超過 30 天不提醒');
  // 夜檢 12/16：補傳後再斷練要再發；英檢只停在頁面不算練、寫作只有時間算；一個帳號找不到不擋其他人
  ok(idleOf(kid('2026-12-07'), st1, '2026-12-13').length === 1, '補傳改了最後練習日，離上次提醒滿 3 天還是沒練，再提醒一次');
  ok(idleOf(kid('2026-12-06'), st1, '2026-12-20').length === 0, '最後練習日沒變就不重發');
  const engDay = (act, r) => { const u = kid('2026-12-06'); u[0].eng = { cpe: { '2026-12-09': { [act]: r } } }; return idleOf(u, {}, '2026-12-10').length; };
  ok(engDay('uoe', { ms: 127041, n: 0 }) === 1 && engDay('writing', { ms: 127041, n: 0 }) === 0 && engDay('writing', { ms: 900, n: 0 }) === 1, '英檢停在頁面沒作答不算有練，寫作看計時');
  const errs = [], two = idleList(kid('2026-12-06'), [{ email: 'x', name: '小華' }, { email: 'k', name: '小明' }], {}, '2026-12-10', errs);
  ok(two.length === 1 && errs.length === 1 && /小華/.test(errs[0]), '一個帳號找不到，其他人照樣提醒');
  // 只有家長標「不用補」的帳號＝沒用過：不列還沒做完、不列今天先複習
  ok(!R.tutorTodoLines({ c1: { skip: 1, skipAt: 5 } }, tc, '2026-12-05', new Set()).length && !/今天先複習|還沒做完/.test(R.reportForUser({ tutorLog: { s1: { skip: 1 } }, wrong: [{ t: 'tutorCustom', id: 'q1', due: '2026-12-01', n: 1 }] }, '', 1, opt).text), '只有不用補標記的帳號不列補習');
  ok(R.tutorUsed({ a: { seg: 1, skip: 1 } }) && !R.tutorUsed({ a: { skip: 0, runs: 0 } }), 'tutorUsed：讀過一段就算用過');
  // #W7HN 今天先複習用量：上週日到本週六；到期 A→B 有值、缺科當 0、歸零、沒基準
  const dlog = { '2026-12-05': { chinese: { n: 99, ok: 99 } }, '2026-12-06': { chinese: { n: 10, ok: 8 } }, '2026-12-09': { chinese: { n: 6, ok: 3 }, english: { n: 4, ok: 4 } }, '2026-12-13': { chinese: { n: 7, ok: 7 } } };
  const du = R.tutorDueLines(dlog, win, { chinese: 30 }, { chinese: 22, english: 0 }).join('\n');
  ok(/今天先複習（國文）：本週做 2 天、16 題，答對 11 題；到期 30 → 22 題/.test(du) && /今天先複習（英文）：本週做 1 天、4 題，答對 4 題；到期 0 → 0 題/.test(du), '用量算上週日到本週六、上期缺科當 0（' + du + '）');
  const du2 = R.tutorDueLines({}, win, { chinese: 5, english: 3 }, { chinese: 0, english: 0 }).join('\n');
  ok(/國文）：本週沒做；到期 5 → 0 題/.test(du2) && /英文）：本週沒做；到期 3 → 0 題/.test(du2), '歸零也要列（' + du2 + '）');
  const du3 = R.tutorDueLines({}, win, undefined, { chinese: 4, english: 0 }).join('\n');
  ok(du3 === '  · 今天先複習（國文）：本週沒做；到期 4 題', '沒有上期基準只寫到期 B、沒做也沒到期的科不列（' + du3 + '）');
  // 本週清單：點開測驗沒答不算做到一半
  const st2 = Object.assign({}, state, { tutorLog: { s1: { read: true, seg: 3, act: tpe('2026-12-09T18:00:00'), cur: { o: ['x', 'y'], a: {} } } } });
  ok(/：複習完成，還沒測驗/.test(R.reportForUser(st2, '孩子', 1, opt).text), '點開測驗沒答，本週清單也不印做到 0 題');
  ok(!R.tutorWrongLines([{ t: 'tutorCustom', id: 'q1', n: 5, ok: 2 }], tu).length, '已經連對 2 次的不再列最常錯');
  ok(/錯 4 次：手寫 ㄒㄧㄠ 貓頭鷹\n    正解：鴞[\s\S]*錯 2 次：題一\n    正解：乙/.test(wl) && !/錯 1 次|錯 9 次/.test(wl), '最常錯依累計次數排，手寫題印國字，只錯一次的不列');
  ok(!R.tutorWrongLines([], tu).length, '沒有補習錯題就不印');

  // 劍橋英檢：上週日到本週六
  const eng = { fce: { '2026-12-05': { uoe: { ms: 600000, n: 99, ok: 9 } }, '2026-12-06': { uoe: { ms: 600000, n: 30, ok: 15 }, daily: { ms: 900, n: 0, ok: 0 } },
    '2026-12-12': { uoe: { ms: 300000, n: 10, ok: 5 } }, '2026-12-13': { uoe: { ms: 600000, n: 77, ok: 7 } } }, cpe: { '2026-12-08': { writing: { ms: 1200000, n: 0, ok: 0 } } } };
  ok(R.engLine(eng, win) === '🔤 劍橋英檢（12/06～12/12）：FCE 40 題，答對 50%，約 15 分鐘，上週 99 題，最弱：語言運用 50%；CPE 沒有計分的題目，約 20 分鐘', '英檢算上週日到本週六，寫作只有時間；上週題數、最弱題型（' + R.engLine(eng, win) + '）');
  // 夜檢 12/13：最弱題型要 ≥5 題且 <65% 才列；上週沒練不寫「上週」
  const eng2 = { cae: { '2026-12-07': { uoe: { ms: 60000, n: 4, ok: 0 }, reading: { ms: 60000, n: 10, ok: 7 }, vocab: { ms: 60000, n: 10, ok: 6 } } } };
  const el2 = R.engLine(eng2, win);
  ok(/CAE 24 題，答對 54%，約 3 分鐘，最弱：單字卡 60%$/.test(el2) && !/上週/.test(el2), '最弱只看 ≥5 題、低於 65% 的題型（' + el2 + '）');
  // 夜檢 12/14：單字確認題接在該級後面，只算這一週
  const eng3 = Object.assign({}, eng2, { vbcheck: { cae: { '2026-12-07': { n: 8, ok: 6 }, '2026-12-08': { n: 2, ok: 1 }, '2026-12-01': { n: 50, ok: 0 } } } });
  const el3 = R.engLine(eng3, win);
  ok(/最弱：單字卡 60%，單字確認題 10 題、答對 70%$/.test(el3), '單字確認題只算本週、接在該級後面（' + el3 + '）');
  ok(!/確認題/.test(R.engLine(eng, win)), '沒有確認題資料就不印');
  ok(/12\/13～12\/19）：FCE 77 題/.test(R.engLine(eng, R.weekWindow(0, '2026-12-20'))), '本週日的英檢列進下一份');
  const only = R.buildReport([{ label: 'B', state: idle, eng }, { label: 'D', state: null, eng }, { label: 'E', state: null, eng: {} }], opt);
  ok(/👤 B\n🔤/.test(only) && /👤 D\n🔤/.test(only) && !/沒練習|完全沒有|本週練 0|👤 E/.test(only), '只練英檢的人列一行，不當成沒練習');

  // K12 與英檢一起看
  const oldEng = { cpe: { '2026-11-22': { uoe: { ms: 60000, n: 5, ok: 1 } } } };
  const mix = R.buildReport([{ label: 'B', state: idle, eng: oldEng }, { label: 'F', state: idle, eng: { cpe: { '2026-10-01': { uoe: { ms: 1, n: 5, ok: 1 } } } } }], opt);
  ok(/👤 B\n🔤 英檢本週沒練，最後 11\/22/.test(mix) && /沒練習：F（最後 10\/01）/.test(mix), '30 天內練過英檢的不算停用；停用的日期取 K12 與英檢較晚的');
  const k0 = { gen: { '2026-12-01': { n: 3, ok: 1 } }, wrong: [{ t: 'idioms', id: 'i1', due: '2026-12-01' }] };
  ok(/^🔤 劍橋英檢[^\n]*\n⭐ K12 本週練 0\/7 天\n⭐ 錯題本到期 1 題；全部 1 題/.test(R.reportForUser(k0, '', 1, Object.assign({ eng }, opt)).text), 'K12 沒練、英檢有練：英檢放最前，到期錯題照留');

  // 補習讀到一半、重考到一半（act 是 v148 起的活動時間）
  const act = tpe('2026-12-09T18:00:00');
  const tl = (v) => R.reportForUser({ tutorLog: { s1: Object.assign({ runs: 0, ts: '' }, v) } }, '', 1, opt).text;
  ok(/已讀 1\/3 段，測驗還沒開始/.test(tl({ act, seg: 1 })), '讀到一半也列');
  ok(/複習完成，還沒測驗/.test(tl({ act, read: true, seg: 3 })), '讀完還沒測驗也列');
  ok(/複習完成，還沒測驗/.test(tl({ act, seg: 3 })), '段數讀滿但沒按結束也算讀完（跟 app.js tutorReadDone 一樣）');
  ok(R.tutorProgress({ seg: 4 }, { segs: [1, 2, 3, 4] }).read && !R.tutorProgress({ seg: 3 }, { segs: [1, 2, 3, 4] }).read, 'tutorProgress：seg≥段數才算讀完');
  ok(/測驗做到 1\/2 題/.test(tl({ act, read: true, cur: { o: ['q1', 'q2'], a: { q1: 1 } } })), '測驗沒交卷也列');
  ok(/最佳 80%（無首次資料），重考做到 1\/2 題/.test(tl({ act, read: true, runs: 1, best: 8, total: 10, ts: '2026-11-01', cur: { o: ['q1', 'q2'], a: { q1: 1 } } })), '以前測過、這週重考到一半也列');

  // 跟上週比
  const wk = (n1, k1, n2, k2) => R.reportForUser({ tlog: { '2026-12-02': { chinese: { drill: { ms: 1, n: n1, ok: k1 } } }, '2026-12-09': { chinese: { drill: { ms: 1, n: n2, ok: k2 } } } } }, '', 1, opt).text;
  ok(/跟上週比：題數 20 → 30（\+10），答對率 50% → 40%（−10）/.test(wk(20, 10, 30, 12)), '題數與答對率跟上週比');
  ok(/題數 9 → 30（\+21）\n/.test(wk(9, 9, 30, 12)), '有一週少於 10 題就不比答對率');
  const cmp = (p) => R.buildReport([{ id: 'u', label: 'A', state }], Object.assign({ prevDue: p }, opt));
  ok(/到期 1 題（補習國文 1），比上週少 4 題/.test(cmp({ u: { due: 5, total: 9 } })) && !/比上週/.test(cmp(undefined)), '到期題數跟上一期比，第一期沒得比就不印');

  // 送到一半失敗，重跑只送剩下的
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'wr-'));
  const out = []; let made = 0, boom = true;
  const make = () => { made++; return { texts: ['一', '二', '三'], due: { u: { due: 5, total: 9 } } }; };
  const send = async (x) => { if (x === '二' && boom) { boom = false; throw new Error('斷線'); } out.push(x); };
  let e1 = null;
  try { await R.deliver('2026-12-13', make, send, dir); } catch (e) { e1 = e; }
  ok(e1 && !fs.existsSync(path.join(dir, 'due.json')), '沒送完就報失敗，到期數不記');
  const n2 = await R.deliver('2026-12-13', make, send, dir), n3 = await R.deliver('2026-12-13', make, send, dir);
  ok(out.join('') === '一二三' && n2 === 2 && n3 === 0 && made === 1, '重跑只送剩下的，發完再跑不重發');
  ok(JSON.parse(fs.readFileSync(path.join(dir, 'due.json')))['2026-12-13'].u.due === 5, '整份送成功才記到期數');
  // 發送後自檢：缺 subj、內容有 NaN 都要抓到；補齊後通過
  const ck = R.checkSent('2026-12-13', dir);
  ok(ck.length === 1 && /subj/.test(ck[0]) && /沒發/.test(R.checkSent('2026-12-20', dir)[0]), '自檢抓得到缺分科與沒發的期別');
  const make2 = () => ({ texts: ['甲 NaN 題'], due: { u: { due: 1, total: 1, subj: {} } } });
  await R.deliver('2026-12-20', make2, async () => {}, dir);
  ok(R.checkSent('2026-12-20', dir).join() === '第 1 則有「NaN」', '自檢抓得到內容裡的 NaN');
  const make3 = () => ({ texts: ['乙 3 題'], due: { u: { due: 1, total: 1, subj: { chinese: 1 } } } });
  await R.deliver('2026-12-27', make3, async () => {}, dir);
  ok(R.checkSent('2026-12-27', dir).length === 0, '送滿、有分科、內容乾淨就通過');

  // --check 的內容核對（12/15 夜檢）
  {
    const E = '2026-12-20', P = '2026-12-13', w = R.weekWindow(0, E), tutorC = [{ id: 's1', title: 'T', subject: 'chinese', segs: [1], qs: [{ id: 'q1' }, { id: 'q2' }] }];
    const stC = (n) => ({ answers: [{ ts: tpe('2026-12-16T10:00:00'), t: 'idioms', ok: 1, id: 'a' }], tlog: { '2026-12-16': { chinese: { review: { ms: 0, n: 1, ok: 1 } } } },
      tutorLog: { s1: { read: true, at: tpe('2026-12-01T10:00:00') } }, tutorDueLog: { '2026-12-16': { chinese: { n, ok: 5 } } }, wrong: [{ t: 'tutorCustom', id: 'q1', due: '2026-12-01', n: 1 }] });
    const usersC = (n, e, synced) => [{ id: 'u', label: 'A', state: stC(n), eng: { fce: { '2026-12-15': { uoe: { ms: 0, n: e, ok: 3 } } } }, synced, engSynced: synced }, { id: 'v', label: 'B', state: null, eng: {} }];
    const prevDue = { u: { due: 3, total: 3, subj: { chinese: 3 } } }, curDue = { u: { due: 1, total: 1, subj: { chinese: 1 } } };
    const text = R.buildReport(usersC(9, 6, 0), { now: w.to, win: w, tutor: tutorC, prevDue });
    const put = (due) => { fs.writeFileSync(path.join(dir, 'due.json'), JSON.stringify(due)); fs.writeFileSync(path.join(dir, `sent-${E}.json`), JSON.stringify({ sent: 1, madeAt: 1000, texts: [text] })); };
    put({ [P]: prevDue, [E]: curDue });
    const c = (u) => R.checkLines(E, dir, u, tutorC, 1000);
    const good = c(usersC(9, 6, 0));
    ok(good.lines.length === 2 && /到期 3 → 1 題/.test(good.lines[0]) && /FCE 6 題/.test(good.lines[1]) && !good.bad.length && !good.notes.length, '--check 印出複習行與英檢行，一致就過（' + JSON.stringify(good) + '）');
    ok(c(usersC(8, 7, 0)).bad.length === 2, '--check：題數跟資料庫不同 → 兩行都抓到');
    const later = c(usersC(8, 7, 2000));
    ok(!later.bad.length && later.notes.length === 2, '--check：送出後又同步過 → 只提醒');
    put({ [P]: { u: { subj: { chinese: 4 } } }, [E]: curDue });
    ok(/到期數/.test(c(usersC(9, 6, 2000)).bad.join()), '--check：到期 A→B 跟 due.json 不同 → 一律算錯');
    put({ [E]: curDue });
    const np = c(usersC(1, 1, 0));
    ok(np.bad.length === 1 && /英檢/.test(np.bad[0]) && /只印不比/.test(np.notes.join()), '--check：沒有上一期基準，複習行只印、英檢照比');
    put({ [P]: prevDue, [E]: curDue });
    const en0 = (synced) => { const u = usersC(9, 6, synced); u[0].state.tutorDueLog['2026-12-17'] = { english: { n: 2, ok: 1 } }; return c(u); };
    ok(!en0(2000).bad.length && en0(2000).notes.length === 1 && en0(0).bad.length === 1, '--check：補同步多出的 0 → 0 科只提醒');
    ok(JSON.parse(fs.readFileSync(path.join(dir, 'sent-2026-12-27.json'))).retries === 0, '沒重試也記 0，跟舊期的無紀錄分得開');
  }
  fs.rmSync(dir, { recursive: true });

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

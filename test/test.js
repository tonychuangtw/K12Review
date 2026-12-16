// 資料完整性 + 純邏輯測試（node test/test.js）
'use strict';
const fs = require('fs');
const path = require('path');

global.window = {};
const root = path.join(__dirname, '..');
for (const f of ['idioms', 'slang', 'phonics', 'chars', 'reading', 'writing', 'custom', 'social', 'social-custom', 'science', 'science-custom', 'english', 'english-custom', 'math', 'math-custom',
                 'physics', 'physics-custom', 'chemistry', 'chemistry-custom',
                 'biology', 'biology-custom', 'earth', 'earth-custom',
                 'history', 'history-custom', 'geography', 'geography-custom',
                 'civics', 'civics-custom']) {
  eval(fs.readFileSync(path.join(root, 'js/data', f + '.js'), 'utf8'));
}
eval(fs.readFileSync(path.join(root, 'js/data/subjects.js'), 'utf8'));   // 已停用題號 APP_RETIRED
eval(fs.readFileSync(path.join(root, 'js/data/edu-kangxuan-chinese-5a.js'), 'utf8'));  // 康軒版單元式練習
for (const f of ['checks-idioms', 'checks-slang', 'checks-phonics', 'checks-chars', 'checks-custom',
                 'checks-math', 'checks-science', 'checks-english', 'checks-social',
                 'checks-physics', 'checks-chemistry', 'checks-biology', 'checks-earth',
                 'checks-history', 'checks-geography', 'checks-civics']) {   // 各科自編原創題的確認題，一科一檔
  eval(fs.readFileSync(path.join(root, 'js/data', f + '.js'), 'utf8'));
}
for (const f of ['lessons-math', 'lessons-science', 'lessons-social', 'lessons-english',
  'lessons-physics', 'lessons-chemistry', 'lessons-biology', 'lessons-earth',
  'lessons-history', 'lessons-geography', 'lessons-civics']) {          // 概念卡（單元教學層）
  eval(fs.readFileSync(path.join(root, 'js/data', f + '.js'), 'utf8'));
}
for (const f of ['texts-social', 'texts-science', 'texts-math', 'texts-english', 'texts-chinese',
                 'texts-physics', 'texts-chemistry', 'texts-biology', 'texts-earth',
                 'texts-history', 'texts-geography', 'texts-civics']) {                                     // 課文帶讀（教材層第一段）
  eval(fs.readFileSync(path.join(root, 'js/data', f + '.js'), 'utf8'));
}
eval(fs.readFileSync(path.join(root, 'js/data/tutor.js'), 'utf8'));   // 補習複習（一堂課一筆）
global.window.APP_TUTOR = window.APP_TUTOR;
global.window.APP_TEXTS = window.APP_TEXTS;
global.window.APP_DATA = window.APP_DATA;
global.window.APP_CHECKS = window.APP_CHECKS;
eval(fs.readFileSync(path.join(root, 'js/app.js'), 'utf8'));
const PURE = window.PURE;
const D = window.APP_DATA;

let failed = 0;
function ok(cond, msg) {
  if (cond) console.log('  ✓ ' + msg);
  else { failed++; console.error('  ✗ ' + msg); }
}

const ZY_WORD = /^[ㄅ-ㄩˊˇˋ˙ ]+$/;  // 詞注音（可含空格）
const ZY_CHAR = /^[ㄅ-ㄩˊˇˋ˙]+$/;   // 單字注音

console.log('資料完整性');
ok(D.idioms.length >= 150, `成語 ≥150（實際 ${D.idioms.length}）`);
ok(D.slang.length >= 60, `俚語諺語 ≥60（實際 ${D.slang.length}）`);
ok(D.phonics.length >= 120, `字音 ≥120（實際 ${D.phonics.length}）`);
ok(D.chars.length >= 120, `字形 ≥120（實際 ${D.chars.length}）`);

for (const [cat, items] of Object.entries(D)) {
  const ids = new Set(items.map(i => i.id));
  ok(ids.size === items.length, `${cat} id 不重複`);
  // custom（家長題本）與 tutorCustom（補習複習）以冊課／日期為單位，不標年級
  if (cat !== 'custom' && cat !== 'tutorCustom') ok(items.every(i => i.grade >= 1 && i.grade <= 12), `${cat} grade 都在 1-12`);
}
// 題庫型題目（自創題庫、社會等各科題庫）共用同一組轉檔品質守門
for (const [bankName, bank] of [['自創題庫', D.custom], ['社會題庫', D.social], ['社會自創題庫', D.socialCustom], ['自然題庫', D.science], ['自然自創題庫', D.scienceCustom], ['英文題庫', D.english], ['英文自創題庫', D.englishCustom], ['數學題庫', D.math], ['數學自創題庫', D.mathCustom], 
      ['物理題庫', D.physics], ['化學題庫', D.chemistry], ['生物題庫', D.biology], ['地科題庫', D.earth], 
      ['歷史題庫', D.history], ['地理題庫', D.geography], ['公民題庫', D.civics]]) {
ok(bank.every(c => c.q && Array.isArray(c.options) && c.options.length >= 2 && c.answer >= 0 && c.answer < c.options.length),
  bankName + '欄位合法（目前 ' + bank.length + ' 題）');
{
  // 陣列空洞（批次接檔時多打一個逗號會造成，filter/forEach 會跳過而測不出來）
  let holes = 0;
  for (let i = 0; i < bank.length; i++) if (!(i in bank)) holes++;
  ok(holes === 0, bankName + '陣列無空洞（空洞 ' + holes + ' 處）');
  // 同一冊裡不可以有一樣的題幹。「承上題」子題會跨課共用題幹，不算重複。
  //
  // ⚠️ 這裡以前是拿「題幹＋選項＋答案」當 key，結果等於沒有守門：
  // build-bank.js 會刻意輪轉答案位置（r.answer = i % 4）並重排選項，
  // 所以同一題被加兩次時，兩份的 answer 與選項順序一定不同，key 永遠不相同。
  // 437 題重複就是這樣溜進去的（2026-08-26 Tony 的兒子在四上自然發現）。
  // 改成只比「正規化後的題幹」，並且以「冊」為範圍——同一冊才是學生會連續遇到的範圍。
  {
    const norm = (q) => String(q || '').replace(/\s+/g, '').replace(/[，。？！、：；「」（）()]/g, '');
    const seen = new Map(), dup = [];
    bank.forEach(c => {
      if (/承上題/.test(c.q)) return;
      const k = (c.book || '') + '||' + norm(c.q);
      if (seen.has(k)) dup.push(c.id + '/' + seen.get(k) + '「' + String(c.q).slice(0, 18) + '」');
      else seen.set(k, c.id);
    });
    // 匯入題庫是 Tony 提供的題本轉檔，重複來自原始題本（同一題出現在不同本），
    // 那不是我們寫的內容，不能自作主張刪改——只報數字，不擋測試。
    if (/自創題庫/.test(bankName)) {
      if (dup.length) console.log('  · ' + bankName + ' 有 ' + dup.length + ' 題重複題幹（來源題本自帶，僅記錄）');
    } else {
      ok(dup.length === 0, bankName + '同一冊無重複題幹（重複 ' + dup.length + ' 題'
        + (dup.length ? '：' + dup.slice(0, 3).join(' ') : '') + '）');
    }
  }
  const CTRL = /[\u0000-\u001f]/;
  const badOpt = bank.filter(c => c.options.some(o => typeof o !== 'string' || !o.trim() || CTRL.test(o))
    || new Set(c.options).size !== c.options.length);
  ok(badOpt.length === 0, bankName + '選項無空白/控制字元/重複（壞題 ' + badOpt.length + ' 題'
    + (badOpt.length ? '：' + badOpt.slice(0, 5).map(c => c.id).join(',') : '') + '）');
  // 注音的「ㄧ」必須用 U+3127，不可誤植成漢字「一」（畫面看似正確，但比對、搜尋都會失效）
  const BAD_YI = /\u4e00(?=[\u02ca\u02c7\u02cb\u02d9\u311a-\u3125])|(?<=[\u3105-\u3119])\u4e00/;
  const badYi = bank.filter(c => BAD_YI.test(c.q) || BAD_YI.test(c.exp || '') || c.options.some(o => BAD_YI.test(o)));
  ok(badYi.length === 0, bankName + '注音「ㄧ」未誤植成漢字「一」（壞題 ' + badYi.length + ' 題'
    + (badYi.length ? '：' + badYi.slice(0, 5).map(c => c.id).join(',') : '') + '）');
  const CTRL_NL = /[\u0000-\u0009\u000b-\u001f]/; // 題幹/解析允許換行
  const badTxt = bank.filter(c => CTRL_NL.test(c.q) || CTRL_NL.test(c.exp || '')
    || /eq \\o\(/.test(c.q) || /eq \\o\(/.test(c.exp || ''));
  ok(badTxt.length === 0, bankName + '題幹/解析無殘留 Word 功能變數碼（壞題 ' + badTxt.length + ' 題'
    + (badTxt.length ? '：' + badTxt.slice(0, 5).map(c => c.id).join(',') : '') + '）');
}}

ok(D.idioms.every(i => i.term && i.meaning && i.example && ZY_WORD.test(i.zhuyin) && i.pinyin),
  '成語欄位完整、注音格式正確');
ok(D.slang.every(i => i.term && i.meaning && i.example && ['俚語', '諺語', '歇後語'].includes(i.kind)),
  '俚語諺語欄位完整、kind 合法');
ok(D.phonics.every(i => i.word.includes(i.target) && ZY_CHAR.test(i.zhuyin) && i.pinyin &&
  Array.isArray(i.wrong) && i.wrong.length >= 2 && i.wrong.every(w => w.z && w.p)),
  '字音欄位完整、target 在 word 內、誤讀成對');
/* 整詞注音 wz（Tony 2026-08-28）：有 wz 的題目，音節數要等於字數，
   且目標字那一格的注音要跟 zhuyin 一致——標錯位置比沒標更糟。 */
{
  ok(D.phonics.every(i => i.wz),
    `字音每一題都有整詞注音 wz（缺 ${D.phonics.filter(i => !i.wz).length} 筆）`);
  const withWz = D.phonics.filter(i => i.wz);
  const bad = withWz.filter(i => {
    const chs = [...i.word], zs = String(i.wz).split(/\s+/);
    if (chs.length !== zs.length) return true;
    const idx = chs.indexOf(i.target);
    return idx < 0 || zs[idx] !== i.zhuyin;
  });
  ok(bad.length === 0,
    `字音整詞注音 wz 格式正確（${withWz.length} 筆，問題 ${bad.length} 筆${bad.length ? '：' + bad.slice(0, 3).map(b => b.id + ' ' + b.word + '＝' + b.wz).join('；') : ''}）`);
  const zyOne = /^˙?[ㄅ-ㄩ]+[ˊˇˋ]?$/;
  const badZy = withWz.filter(i => String(i.wz).split(/\s+/).some(z => !zyOne.test(z)));
  ok(badZy.length === 0,
    `整詞注音每一格都是合法注音（問題 ${badZy.length} 筆${badZy.length ? '：' + badZy.slice(0, 3).map(b => b.id + ' ' + b.wz).join('；') : ''}）`);
}

ok(D.chars.every(i => i.sentence.includes('（') && !i.sentence.includes(i.answer) &&
  i.answer.length === 1 && Array.isArray(i.wrong) && i.wrong.length >= 2 &&
  !i.wrong.includes(i.answer) && ZY_CHAR.test(i.zhuyin)),
  '字形欄位完整、句不洩答案、誤字合法');

console.log('題目生成');
for (let t = 0; t < 200; t++) {
  const iq = PURE.buildIdiomQ(D.idioms[t % D.idioms.length], D.idioms);
  if (!(iq.options.length === 4 && iq.correct >= 0 && iq.correct < 4)) { ok(false, '成語題選項/答案異常 @' + t); break; }
  if (t === 199) ok(true, '成語題 200 次生成皆 4 選項且答案索引有效');
}
for (let t = 0; t < 200; t++) {
  const pq = PURE.buildPhonicsQ(D.phonics[t % D.phonics.length], D.phonics, t % 2 ? 'zhuyin' : 'pinyin');
  const uniq = new Set(pq.options);
  if (!(pq.correct >= 0 && uniq.size === pq.options.length)) { ok(false, '字音題選項重複或答案異常 @' + t); break; }
  if (t === 199) ok(true, '字音題 200 次生成選項不重複、答案索引有效');
}
for (let t = 0; t < 200; t++) {
  const cq = PURE.buildCharsQ(D.chars[t % D.chars.length], D.chars, 'zhuyin');
  if (!(cq.options[cq.correct] === D.chars[t % D.chars.length].answer)) { ok(false, '字形題答案索引錯 @' + t); break; }
  if (t === 199) ok(true, '字形題 200 次生成答案索引正確');
}
const sq = PURE.buildSlangQ(D.slang[0], D.slang);
ok(sq.options[sq.correct] === D.slang[0].meaning, '俚語題答案對應正確');

console.log('工具函式');
ok(PURE.filterByGrade(D.idioms, 6, true).every(i => i.grade <= 6), '含以下年級過濾正確');
ok(PURE.filterByGrade(D.idioms, 6, false).every(i => i.grade === 6), '單一年級過濾正確');
ok(PURE.nextDue(1, '2026-08-02') === '2026-08-03', 'Leitner 盒1 +1 天');
ok(PURE.nextDue(2, '2026-08-02') === '2026-08-04', 'Leitner 盒2 +2 天');
ok(PURE.nextDue(3, '2026-08-02') === '2026-08-07', 'Leitner 盒3 +5 天');
ok(PURE.gradeLabel(1) === '小一' && PURE.gradeLabel(7) === '國一' && PURE.gradeLabel(12) === '高三', '年級標籤');

console.log('閱讀測驗');
ok(D.reading.length >= 30, `閱讀題組 ≥30（實際 ${D.reading.length}）`);
ok(D.reading.every(r => r.passage && r.questions.length >= 2 &&
  r.questions.every(q => q.options.length === 4 && q.answer >= 0 && q.answer <= 3 && q.exp)),
  '閱讀題組欄位完整、每題 4 選項有解說');
{
  const dist = [0, 0, 0, 0];
  D.reading.forEach(r => r.questions.forEach(q => dist[q.answer]++));
  const total = dist.reduce((a, b) => a + b, 0);
  ok(Math.max(...dist) / total < 0.5, `閱讀答案位置分散（${dist.join('/')}）`);
  const rq = PURE.buildReadingQ(D.reading[0], 0);
  ok(rq.options[rq.correct] === D.reading[0].questions[0].options[D.reading[0].questions[0].answer],
    '閱讀題答案索引正確');
  // 選項每次重排（防背位置）：多抽幾次，位置不應永遠相同，但答案內容一定要對得上
  {
    const src = D.reading[0].questions[0];
    const seenPos = new Set();
    let mapOk = true;
    for (let t = 0; t < 30; t++) {
      const q = PURE.buildReadingQ(D.reading[0], 0);
      seenPos.add(q.correct);
      if (q.options[q.correct] !== src.options[src.answer]) mapOk = false;
      if (q.options.slice().sort().join('|') !== src.options.slice().sort().join('|')) mapOk = false;
    }
    ok(mapOk, '閱讀選項重排後答案仍對得上、選項內容不變');
    ok(seenPos.size > 1, `閱讀選項每次重新排列（30 次出現 ${seenPos.size} 種位置）`);
  }
}

console.log('回文章找證據（防背答案）');
{
  const usable = D.reading.filter(r => PURE.evidenceIdx(r).length);
  ok(usable.length >= 180, `可生成證據題的文章 ≥180 篇（實際 ${usable.length}/${D.reading.length}）`);
  let bad = [];
  usable.forEach(r => {
    const sents = PURE.passageSentences(r);
    PURE.evidenceIdx(r).forEach(qi => {
      const q = PURE.buildEvidenceQ(r, qi);
      if (!q) { bad.push(r.id + '#' + qi + ' 生不出題'); return; }
      if (q.options.length !== 4) bad.push(r.id + '#' + qi + ' 選項數不對');
      if (new Set(q.options).size !== 4) bad.push(r.id + '#' + qi + ' 選項重複');
      // 四個選項都必須是這篇文章裡的句子（誘答同源，才不能靠常識猜）
      if (!q.options.every(o => sents.includes(o))) bad.push(r.id + '#' + qi + ' 選項不是本文句子');
      // 正解必須真的出現在文章裡
      const flat = r.passage.replace(/\s/g, '');
      const ans = q.options[q.correct].replace(/\s/g, '').replace(/」$/, '');
      if (flat.indexOf(ans.slice(0, 10)) < 0) bad.push(r.id + '#' + qi + ' 正解不在原文');
    });
  });
  ok(bad.length === 0, `證據題生成正確（問題 ${bad.length} 筆${bad.length ? '：' + bad.slice(0, 3).join('；') : ''}）`);
}

console.log('同義成語');
{
  const withSyn = D.idioms.filter(i => Array.isArray(i.syn) && i.syn.length);
  ok(withSyn.length >= 100, `含同義詞成語 ≥100（實際 ${withSyn.length}）`);
  ok(withSyn.every(i => !i.syn.includes(i.term)), 'syn 不含自身');
  for (let t = 0; t < 100; t++) {
    const it = withSyn[t % withSyn.length];
    const q = PURE.buildSynQ(it, D.idioms);
    if (!(q.options.length === 4 && it.syn.includes(q.options[q.correct]))) {
      ok(false, '同義題答案不在 syn 內 @' + it.id); break;
    }
    if (t === 99) ok(true, '同義題 100 次生成答案皆為同義成語');
  }
}

console.log('每日練習');
{
  const G = [1, 2, 3, 4, 5];
  const a = PURE.composeDaily(D, G, '2026-08-02|x');
  const b = PURE.composeDaily(D, G, '2026-08-02|x');
  const c = PURE.composeDaily(D, G, '2026-08-03|x');
  ok(JSON.stringify(a) === JSON.stringify(b), '同種子組卷結果一致');
  ok(JSON.stringify(a) !== JSON.stringify(c), '不同日期組卷不同');
  ok(a.length >= 22, `組卷題數 ≥22（實際 ${a.length}）`);
  const cats = new Set(a.map(e => e.t));
  ok(cats.has('idioms') && cats.has('slang') && cats.has('phonics') && cats.has('chars'), '組卷涵蓋四大類');
  const w = PURE.composeDaily(D, G, '2026-08-02|x', { idioms: 8, chars: 4 });
  ok(w.filter(e => e.t === 'idioms').length === 8 && w.filter(e => e.t === 'chars').length === 4, '弱點加權可調各類題數');
  ok(PURE.dailyStreak({ '2026-08-01': { done: true }, '2026-08-02': { done: true } }, '2026-08-02') === 2, '連續天數計算（今天已做）');
  ok(PURE.dailyStreak({ '2026-08-01': { done: true } }, '2026-08-02') === 1, '連續天數計算（今天未做從昨天回數）');
  /* 2026-08-28 Tony：「練習做的題目都盡量不重複」——出過的題要優先跳過 */
  {
    const seen = {};
    a.forEach(e => { seen[e.t + ':' + e.id] = 1; });
    const next = PURE.composeDaily(D, G, '2026-08-02|x', null, seen);
    const dup = next.filter(e => seen[e.t + ':' + e.id]);
    ok(dup.length === 0, `帶 seen 時不會重出出過的題（重複 ${dup.length} 題）`);
    ok(next.length >= 22, `帶 seen 時題數不縮水（實際 ${next.length}）`);
    // 整池都出過時要能退回整池（不然會抽不到題）
    const allSeen = {};
    ['idioms', 'slang', 'phonics', 'chars', 'reading'].forEach(c =>
      PURE.filterByGrades(D[c] || [], G).forEach(it => { allSeen[c + ':' + it.id] = 1; }));
    const fallback = PURE.composeDaily(D, G, '2026-08-02|x', null, allSeen);
    ok(fallback.length >= 22, `整池出完時自動重來（實際 ${fallback.length}）`);
  }
}

console.log('總結測驗');
{
  const G = [1, 2, 3, 4, 5];
  const day1 = PURE.composeDaily(D, G, '2026-08-05|x');
  const day2 = PURE.composeDaily(D, G, '2026-08-06|x');
  const wrongPool = [{ t: 'idioms', id: D.idioms[0].id }, { t: 'chars', id: D.chars[0].id }, { t: 'phonics', id: D.phonics[0].id }];
  const rng = () => PURE.rngFromString('rv-test');
  const r = PURE.composeReview([day1, day2], wrongPool, 20, 6, rng());
  ok(r.length === 20, `總結測驗共 20 題（實際 ${r.length}）`);
  const keys = r.map(e => e.t + ':' + e.id + (e.qi != null ? '#' + e.qi : ''));
  ok(new Set(keys).size === keys.length, '總結測驗題目不重複');
  ok(r.filter(e => e.rev).length <= 6, '錯題本混入至多 6 題');
  // 同篇閱讀子題必須連續出現
  const rIdx = {};
  r.forEach((e, i) => { if (e.t === 'reading') (rIdx[e.id] = rIdx[e.id] || []).push(i); });
  const contiguous = Object.keys(rIdx).every(id => rIdx[id].every((v, k) => k === 0 || v === rIdx[id][k - 1] + 1));
  ok(contiguous, '同篇閱讀子題連續出現');

  /* 文言文的逐句對照（2026-09-13 Tony：「所有文言文都要有附每句解析，之前的也補上」）。
     這裡擋三件事：原文抄錯（對不回文章）、整段漏譯、語譯留空。
     覆蓋率還沒到 100% 之前先記錄數字，補完再把門檻拉到全部。 */
  {
    const wy = D.reading.filter((r) => r.genre === '文言');
    const withOrig = wy.filter((r) => (r.orig || []).length);
    const bad = [];
    const strip = (t) => String(t).replace(/[\s，。、；：「」『』（）？！─…·\n]/g, '');
    withOrig.forEach((r) => {
      const body = strip(String(r.passage).replace(/（\s*註[：:][^）]*）/g, '').split(/\n\s*註[：:]/)[0]
        .replace(/（[^）]*[〈《][^）]*）/g, '')
        .replace(/[—─-]{2,}[^\n]{0,30}[〈《][^\n]{0,30}$/, ''));
      let covered = 0;
      r.orig.forEach((o, i) => {
        if (!o.c || !o.v) return bad.push(r.id + ' 第 ' + (i + 1) + ' 句缺原文或語譯');
        if (body.indexOf(strip(o.c)) < 0) bad.push(r.id + ' 第 ' + (i + 1) + ' 句對不回原文');
        covered += strip(o.c).length;
      });
      if (covered < body.length * 0.9) bad.push(r.id + ' 逐句涵蓋不足（有整段漏譯）');
    });
    // 同一篇古文不要收兩次（2026-12-09：赤壁賦、勸學等六篇各收了兩三次，孩子會重複做到）。
    // 連續六字的片段，較短那篇有三成以上出現在另一篇就算重複；要換篇就用新題號，舊題號記進 APP_RETIRED。
    {
      const grams = wy.map((r) => { const t = String(r.passage).replace(/[^\u3400-\u9fff]/g, ''); const s = new Set(); for (let i = 0; i + 6 <= t.length; i++) s.add(t.slice(i, i + 6)); return s; });
      const dup = [];
      for (let i = 0; i < wy.length; i++) for (let j = i + 1; j < wy.length; j++) {
        let n = 0; grams[i].forEach((g) => { if (grams[j].has(g)) n++; });
        if (n > 0.3 * Math.min(grams[i].size, grams[j].size)) dup.push(wy[i].id + '×' + wy[j].id + ' ' + wy[j].title);
      }
      ok(dup.length === 0, `文言選文沒有重複收錄（重複 ${dup.length}${dup.length ? '：' + dup.join('、') + '；請換一篇' : ''}）`);
      const reused = Object.keys(window.APP_RETIRED || {}).filter((k) => (D[k.split(':')[0]] || []).some((x) => x.id === k.split(':')[1]));
      ok(Object.keys(window.APP_RETIRED || {}).length > 0 && reused.length === 0, '已停用的題號沒有再被拿來用' + reused.join('、'));
    }
    // 語譯與注釋裡不該出現外文字母：人工撰寫時漏過 environ、материал 各一次（2026-09-13）
    withOrig.forEach((r) => {
      (r.orig || []).forEach((o, i) => {
        const t = [o.c, o.v, o.n].join('');
        const m = t.match(/[A-Za-z\u0400-\u04FF]{2,}/g);
        if (m) bad.push(r.id + ' 第 ' + (i + 1) + ' 句混到外文：' + m.join('、'));
      });
    });
    ok(bad.length === 0,
      `文言文逐句對照正確（${withOrig.length}／${wy.length} 篇，問題 ${bad.length}${bad.length ? '：' + bad.slice(0, 4).join('、') : ''}）`);
    // 2026-09-13 起 57 篇全部補齊，之後新增文言文一律要附逐句對照
    const noOrig = wy.filter((r) => !(r.orig || []).length).map((r) => r.id);
    ok(noOrig.length === 0,
      `每一篇文言文都附了逐句對照（缺 ${noOrig.length}${noOrig.length ? '：' + noOrig.slice(0, 5).join('、') : ''}）`);
  }
  // 同種子決定性
  const r2 = PURE.composeReview([day1, day2], wrongPool, 20, 6, rng());
  ok(JSON.stringify(r) === JSON.stringify(r2), '同種子組卷一致');
  // 排除當日混入的複習題（rev）與跨天重複
  const dayDup = day1.concat([{ t: 'idioms', id: day1.find(e => e.t === 'idioms').id, rev: true }]);
  const r3 = PURE.composeReview([dayDup, day1], [], 50, 0, rng());
  const k3 = r3.map(e => e.t + ':' + e.id + (e.qi != null ? '#' + e.qi : ''));
  ok(new Set(k3).size === k3.length && r3.every(e => !e.rev), '跨天去重且不收當日 rev 條目');
  // 題池不足時題數縮減不爆
  const small = PURE.composeReview([day1.slice(0, 3)], [], 20, 6, rng());
  ok(small.length === 3, '題池不足時以實際題數出卷');
}

console.log('多選年級 / 弱點 / 錯題排程 / 寫作素材');
{
  ok(PURE.filterByGrades(D.idioms, [3, 7]).every(i => i.grade === 3 || i.grade === 7), '多選年級過濾正確');
  ok(PURE.gradesLabel([1, 2, 3, 4]) === '小一–小四', '年級標籤連續縮寫');
  ok(PURE.gradesLabel([1, 2, 7]) === '小一–小二、國一', '年級標籤混合區間');
  const ws = PURE.weakStrong({ idioms: { n: 20, ok: 10 }, chars: { n: 20, ok: 19 } });
  ok(ws && ws.weak === 'idioms' && ws.strong === 'chars', '弱點分析找出最弱/最強');
  ok(PURE.weakStrong({ idioms: { n: 5, ok: 1 } }) === null, '樣本不足不加權');
  const w1 = { box: 1, due: '2026-08-02' };
  ok(PURE.bumpWrongSchedule(w1, true, '2026-08-02') === 'up' && w1.box === 2 && w1.due === '2026-08-05', '錯題答對升級 +3 天');
  ok(PURE.bumpWrongSchedule(w1, true, '2026-08-05') === 'up' && w1.box === 3 && w1.due === '2026-08-12', '再答對 +7 天');
  ok(PURE.bumpWrongSchedule(w1, true, '2026-08-12') === 'graduate', '三關後畢業');
  ok(PURE.bumpWrongSchedule(w1, false, '2026-08-12') === 'reset' && w1.box === 1, '答錯重排隔天');
  ok(D.writing.length >= 50, `寫作素材 ≥50（實際 ${D.writing.length}）`);
  const u1 = PURE.buildUnits(D, 5), u2 = PURE.buildUnits(D, 5);
  ok(JSON.stringify(u1) === JSON.stringify(u2), '單元切分決定性一致');
  ok(u1.length >= 3 && u1.every(u => u.length >= 6), `小五單元 ≥3 且每單元 ≥6 條（實際 ${u1.length} 單元）`);
  const allIds = u1.flat().map(e => e.t + e.id);
  ok(new Set(allIds).size === allIds.length, '單元內詞條不重複');
  ok(D.writing.every(w => w.quote && w.src && w.tip && w.prompt && w.grade >= 1 && w.grade <= 12), '寫作素材欄位完整');
}

console.log('全科架構 / 自創分冊分課 / 解析強化');
{
  const fake = [
    { id: 'x001', book: '五上', lesson: '第1課', q: 'q1', options: ['a', 'b', 'c', 'd'], answer: 0 },
    { id: 'x002', book: '五上', lesson: '第2課', q: 'q2', options: ['a', 'b', 'c', 'd'], answer: 1 },
    { id: 'x003', book: '五下', lesson: '第1課', q: 'q3', options: ['a', 'b', 'c', 'd'], answer: 2 },
    { id: 'x004', q: 'q4', options: ['a', 'b', 'c', 'd'], answer: 3 }
  ];
  const books = PURE.customBooks(fake);
  ok(books.length === 3 && books[0].book === '五上' && books[0].lessons.length === 2, '自創題庫分冊分課結構正確');
  ok(books.some(b => b.book === '未分類'), '沒標冊的題歸入未分類');
  ok(PURE.customPool(fake, '五上', null).length === 2 && PURE.customPool(fake, '五上', '第1課').length === 1, '冊/課範圍過濾正確');
  for (let t = 0; t < 50; t++) {
    const q = PURE.buildIdiomQ(D.idioms[t % D.idioms.length], D.idioms);
    if (q.explain.indexOf('其他選項') < 0) { ok(false, '成語解析缺其他選項說明 @' + t); break; }
    if (t === 49) ok(true, '成語解析含其他 3 個選項的成語意思');
  }
  const deepIt = D.idioms.find(i => i.id === 'i013');
  ok(deepIt && deepIt.deep && deepIt.deep.indexOf('典故由來') >= 0 && deepIt.deep.indexOf('引申意思') >= 0, 'i013 典故解析範例存在');
  const dq = PURE.buildIdiomQ(deepIt, D.idioms);
  ok(dq.explain.indexOf('注音比較') >= 0 && dq.explain.indexOf('楚：ㄔㄨˇ（三聲）') >= 0, '成語注音比較自動生成');
  ok(dq.explain.indexOf('典故與成語意思') >= 0, '典故解析會出現在答題回饋');
  const dq2 = PURE.buildIdiomQ(D.idioms.find(i => i.id === 'i001'), D.idioms);
  ok(dq2.explain.indexOf('注音比較') >= 0, '沒寫 deep 的成語也自動有注音比較');
  // 2026-09-03 起俚語也要 100% deep（Tony 指示補齊，成語/字音/字形本來就有）
  for (const k of ['idioms', 'slang', 'phonics', 'chars']) {
    const n = D[k].filter(i => i.deep && i.deep.length >= 30).length;
    ok(n === D[k].length, `${k} 深度解析全數覆蓋（${n}/${D[k].length}）`);
  }
  for (const [bn, bank] of [['自創題庫', D.custom], ['社會題庫', D.social], ['社會自創題庫', D.socialCustom], ['自然題庫', D.science], ['自然自創題庫', D.scienceCustom], ['英文題庫', D.english], ['英文自創題庫', D.englishCustom], ['數學題庫', D.math], ['數學自創題庫', D.mathCustom], 
      ['物理題庫', D.physics], ['化學題庫', D.chemistry], ['生物題庫', D.biology], ['地科題庫', D.earth], 
      ['歷史題庫', D.history], ['地理題庫', D.geography], ['公民題庫', D.civics]]) {
    const noExp = bank.filter(c => !c.exp || c.exp.trim().length < 2).length;
    ok(noExp === 0, `${bn}解析零缺漏（缺 ${noExp} 題）`);
    ok(bank.every(c => ['易', '中', '難'].includes(c.diff) && c.qtype), bn + '難易度/題型欄位完整');
  }
  // 社會題庫：每題都要標冊/課，單元學習與依課練習才切得出範圍
  ok(D.social.every(c => c.book && c.lesson && /^o\d/.test(c.id)),
    `社會原創題庫冊/單元/id 前綴完整（${D.social.length} 題）`);
  ok(D.socialCustom.every(c => c.book && c.lesson && c.id.indexOf('oc') === 0),
    `社會自創題庫冊/課/id 前綴完整（${D.socialCustom.length} 題）`);
  ok(D.science.every(c => c.book && c.lesson && /^n\d/.test(c.id)),
    `自然原創題庫冊/單元/id 前綴完整（${D.science.length} 題）`);
  ok(D.scienceCustom.every(c => c.book && c.lesson && c.id.indexOf('nc') === 0),
    `自然自創題庫冊/課/id 前綴完整（${D.scienceCustom.length} 題）`);
  ok(D.english.every(c => c.book && c.lesson && /^e\d/.test(c.id)),
    `英文原創題庫冊/單元/id 前綴完整（${D.english.length} 題）`);
  ok(D.englishCustom.every(c => c.book && c.lesson && c.id.indexOf('ec') === 0),
    `英文自創題庫冊/課/id 前綴完整（${D.englishCustom.length} 題）`);
  ok(D.math.every(c => c.book && c.lesson && /^m\d/.test(c.id)),
    `數學原創題庫冊/單元/id 前綴完整（${D.math.length} 題）`);
  ok(D.mathCustom.every(c => c.book && c.lesson && c.id.indexOf('mc') === 0),
    `數學自創題庫冊/課/id 前綴完整（${D.mathCustom.length} 題）`);
  // 高中分科：原創題 2 碼前綴、自創題 3 碼前綴（見 js/app.js 的 ID_PREFIX）
  for (const [bn, bank, pfx, cbank, cpfx] of [
    ['物理', D.physics, 'ph', D.physicsCustom, 'phc'],
    ['化學', D.chemistry, 'ch', D.chemistryCustom, 'chc'],
    ['生物', D.biology, 'bi', D.biologyCustom, 'bic'],
    ['地球科學', D.earth, 'es', D.earthCustom, 'esc'],
    ['歷史', D.history, 'hi', D.historyCustom, 'hic'],
    ['地理', D.geography, 'ge', D.geographyCustom, 'gec'],
    ['公民與社會', D.civics, 'ci', D.civicsCustom, 'cic']]) {
    ok(bank.every(c => c.book && c.lesson && c.id.indexOf(pfx) === 0 && /\d/.test(c.id[pfx.length])),
      `${bn}原創題庫冊/單元/id 前綴 ${pfx} 完整（${bank.length} 題）`);
    ok(cbank.every(c => c.book && c.lesson && c.id.indexOf(cpfx) === 0),
      `${bn}自創題庫冊/課/id 前綴 ${cpfx} 完整（${cbank.length} 題）`);
  }
  // 原創題庫：正解不可以都排在同一個位置（答案位置要分散）
  {
    for (const [bn, bank] of [['社會', D.social], ['自然', D.science], ['英文', D.english], ['數學', D.math],
                              ['物理', D.physics], ['化學', D.chemistry], ['生物', D.biology], ['地科', D.earth],
                              ['歷史', D.history], ['地理', D.geography], ['公民', D.civics]]) {
      const pos = [0, 0, 0, 0];
      bank.forEach(c => { if (c.options.length === 4) pos[c.answer]++; });
      const tot = pos.reduce((a, b) => a + b, 0);
      ok(tot === 0 || Math.max(...pos) <= tot * 0.45, `${bn}原創題答案位置分散（${pos.join('/')}）`);
    }
  }

  // 題目附圖：img 欄位指到的檔案一定要真的在 repo 裡，不然前端會是一塊破圖
  {
    const fs2 = require('fs');
    const path2 = require('path');
  /* 「（承上題）…」一定要找得到它的文章（2026-09-07 加）
     匯入題庫的題組是「一題帶文章 + 後面幾題承上題」。轉檔時只要漏掉帶文章的那一題，
     學生就會看到「（承上題）根據本文…」卻沒有本文，整題無解——112／113／114 年會考
     曾經整批這樣壞掉（已照心測中心官方試題本補回）。
     判準：同一個 冊|課 裡，往前找到第一個不是承上題的題目，它要帶得動文章。 */
{
  const banks = [['匯入國語', D.custom], ['社會', D.socialCustom], ['自然', D.scienceCustom],
                 ['英文', D.englishCustom], ['數學', D.mathCustom]];
  const isFollow = x => /^（承上題/.test(x.q || '');
  const hasText = x => x && (x.q.length >= 120 || /閱讀下|請閱讀|回答問題|回答下列/.test(x.q));
  const bad = [];
  for (const [name, bank] of banks) {
    if (!Array.isArray(bank)) continue;
    const arr = bank.slice().sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true }));
    arr.forEach((x, i) => {
      if (!isFollow(x)) return;
      let j = i - 1;
      while (j >= 0 && isFollow(arr[j])) j--;
      const head = j >= 0 ? arr[j] : null;
      const sameUnit = head && head.book === x.book && head.lesson === x.lesson;
      if (!sameUnit || !hasText(head)) bad.push(name + '/' + x.id + '（' + x.book + '|' + x.lesson + '）');
    });
  }
  ok(bad.length === 0,
    `「承上題」都找得到它的文章（問題 ${bad.length} 題${bad.length ? '：' + bad.slice(0, 5).join('、') : ''}）`);
}

    const root = path2.join(__dirname, '..');
    const withImg = [];
    for (const bank of [D.custom, D.social, D.socialCustom, D.science, D.scienceCustom,
                        D.english, D.englishCustom, D.math, D.mathCustom,
                        D.idioms, D.slang, D.phonics, D.chars, D.reading]) {
      (bank || []).forEach(c => { if (c && c.img) withImg.push(c); });
    }
    const missing = withImg.filter(c => !fs2.existsSync(path2.join(root, c.img)));
    ok(missing.length === 0,
      `題目附圖檔案齊全（${withImg.length} 題有圖，缺 ${missing.length}${missing.length ? '：' + missing.slice(0, 5).map(c => c.id + '→' + c.img).join('、') : ''}）`);
    const badPath = withImg.filter(c => !/^img\/[\w./-]+\.(svg|webp|png|jpg)$/.test(c.img));
    ok(badPath.length === 0, `題目附圖路徑格式正確（壞 ${badPath.length} 題）`);
  }

  // 手寫練習筆順資料覆蓋率:新增字形題後若忘了補 strokes/,這裡會擋下來
  // 補字法見 memory/chinese-stroke-data.md（hanzi-writer-data CDN）
  const fs = require('fs');
  const path = require('path');
  const strokeDir = path.join(__dirname, '..', 'strokes');
  const KNOWN_NO_DATA = ['揹', '譁', '縝', '靄', '譟', '靨', '鎚', '粿', '韉', '蹕']; // 筆順資料庫查無此字,前端已改顯示標楷體靜態字
  const lackStroke = D.chars
    .map(c => c.answer)
    .filter(ch => ch && KNOWN_NO_DATA.indexOf(ch) < 0)
    .filter(ch => !fs.existsSync(path.join(strokeDir, 'u' + ch.codePointAt(0).toString(16) + '.json')));
  ok(lackStroke.length === 0,
    `手寫字筆順資料齊全（缺 ${lackStroke.length} 字${lackStroke.length ? '：' + lackStroke.join('') : ''}）`);
}

/* ---------- 解析確認題（js/data/checks-*.js） ---------- */
console.log('解析確認題');
{
  const CHK = window.APP_CHECKS || {};
  const byId = {};
  ['idioms', 'phonics', 'chars'].forEach(c => D[c].forEach(it => { byId[it.id] = c; }));
  // 匯入題庫與各科題庫的確認題另外檢（下一段），這裡只看國語核心三類
  const ids = Object.keys(CHK).filter(id => byId[id]);
  const bad = [];
  ids.forEach(id => {
    const k = CHK[id];
    if (!k || typeof k.q !== 'string' || k.q.length < 6) return bad.push(id + ' 題目太短');
    if (!Array.isArray(k.o) || k.o.length !== 4) return bad.push(id + ' 選項不是 4 個');
    if (new Set(k.o).size !== 4) return bad.push(id + ' 選項重複');
    if (k.o.some(o => typeof o !== 'string' || !o.length)) return bad.push(id + ' 選項有空值');
    if (!Number.isInteger(k.a) || k.a < 0 || k.a > 3) return bad.push(id + ' 答案索引錯誤');
    // 確認題不能只是把原題答案再問一次：字形／字音題的正解不可等於原題答案本身
    const src = D[byId[id]].find(x => x.id === id);
    if (byId[id] === 'chars' && k.o[k.a] === src.answer) bad.push(id + ' 正解與原題答案相同（等於再問一次原題）');
  });
  ok(bad.length === 0, `確認題格式正確（問題 ${bad.length} 筆${bad.length ? '：' + bad.slice(0, 5).join('；') : ''}）`);

  /* 確認題「還在講同一條」的守門（2026-09-06 加）：題庫條目被換掉／改字之後，
     很容易忘了同步改 checks-*.js，結果解析確認題還在問一個已經不存在的成語。
     規則＝題目裡用「」引起來的詞，必須在該條目自己的資料裡出現得到。
     例外是刻意拿變體或例句片語來出的題，列在 QUOTE_OK 並註明原因。 */
  const QUOTE_OK = {
    'i1059': ['秀外惠中'],   // 就是要考「慧／惠」哪個才對
    'p441': ['種下種子'],    // 用例句片語問破音字
    'p613': ['好惡'],        // 同上
    'c344': ['人潮湧入'],
    'c432': ['進攻'],
    's307': ['打開天窗說亮話'] // 條目本身寫成「打開天窗──說亮話」
  };
  const stale = [];
  ['idioms', 'phonics', 'chars', 'slang'].forEach(c => D[c].forEach(it => {
    const k = CHK[it.id];
    if (!k) return;
    const all = JSON.stringify(it);
    (k.q.match(/「([^」]{2,8})」/g) || []).forEach(raw => {
      const t = raw.slice(1, -1);
      if (all.indexOf(t) >= 0) return;
      if ((QUOTE_OK[it.id] || []).indexOf(t) >= 0) return;
      stale.push(it.id + ' 問「' + t + '」但條目裡沒有這個詞');
    });
  }));
  ok(stale.length === 0,
    `確認題問的還是同一條（問題 ${stale.length} 筆${stale.length ? '：' + stale.slice(0, 5).join('；') : ''}）`);
  const cover = {};
  ['idioms', 'phonics', 'chars'].forEach(c => {
    cover[c] = D[c].filter(it => CHK[it.id]).length;
  });
  const dist = [0, 0, 0, 0];
  ids.forEach(id => dist[CHK[id].a]++);
  ok(!ids.length || Math.max(...dist) / ids.length < 0.5, `確認題答案位置分散（${dist.join('/')}）`);
  console.log(`    覆蓋率：成語 ${cover.idioms}/${D.idioms.length}、字音 ${cover.phonics}/${D.phonics.length}、字形 ${cover.chars}/${D.chars.length}`);
  const total = cover.idioms + cover.phonics + cover.chars;
  const need = D.idioms.length + D.phonics.length + D.chars.length;
  // 2026-08-17 起 100% 覆蓋是硬性門檻：新增成語／字音／字形題時，要一併寫 js/data/checks-*.js 的確認題
  ok(total === need, `確認題全數覆蓋（${total}/${need}）`);
}

/* ---------- 匯入題庫／各科題庫的解析確認題（js/data/checks-custom.js 等） ----------
   Tony 2026-08-27：「還是要根據解析出題比較好」。所以這裡最重要的一條守門是
   **正解的關鍵詞必須真的出現在該題自己的解析裡** —— 模型自己編一個看起來合理、
   但解析裡根本沒講的答案，是最容易發生也最難用眼睛看出來的錯（2026-08-02 四個
   agent 交假貨的教訓）。 */
{
  const CHK = window.APP_CHECKS || {};
  const coreIds = new Set();
  ['idioms', 'phonics', 'chars'].forEach(c => D[c].forEach(it => coreIds.add(it.id)));
  const bankOf = {};
  Object.keys(D).forEach(cat => {
    if (!Array.isArray(D[cat])) return;
    D[cat].forEach(it => { if (it && it.id && !coreIds.has(it.id)) bankOf[it.id] = cat; });
  });
  const ids = Object.keys(CHK).filter(id => !coreIds.has(id));
  const bad = [];
  const BAD_OPTS = /^(以上皆非|以上皆是|都不對|都對|沒有|不知道|這裡沒有)/;
  const POS_REF = /(第[一二三四1-4]句|第[一二三四1-4]個選項|最後一句|上面那句|前一句)/;
  /* 正解有沒有真的以解析為根據：把兩邊的標點與空白全部拿掉之後，
     正解裡要有一段連續 3 個字以上的內容出現在該題解析中（正解短於 3 字就整串比對）。
     中文沒有詞界，用「連續 3 字」比用「詞」穩：模型自己編的答案幾乎不可能連續 3 字命中，
     而照解析寫的答案一定命中 —— 順帶逼出「選項要用解析自己的話」這個好習慣。 */
  function groundedIn(text, exp) {
    // 注音符號（含調號）也算內容：字音題的解析常常整句只有注音，全部濾掉就無從比對
    const strip = t => String(t || '').replace(/[^一-鿿A-Za-z0-9\u3105-\u312F\u02C7\u02CA\u02CB\u02D9]+/g, '');
    const a = strip(text), b = strip(exp);
    if (!a) return true;                             // 純符號／數字的選項不強求
    if (a.length < 3) return b.indexOf(a) >= 0;
    for (let i = 0; i + 3 <= a.length; i++) {
      if (b.indexOf(a.slice(i, i + 3)) >= 0) return true;
    }
    return false;
  }
  ids.forEach(id => {
    const k = CHK[id];
    const cat = bankOf[id];
    if (!cat) return bad.push(id + ' 對不到任何題庫的題目');
    if (!k || typeof k.q !== 'string' || k.q.length < 6) return bad.push(id + ' 題目太短');
    if (!Array.isArray(k.o) || k.o.length !== 4) return bad.push(id + ' 選項不是 4 個');
    if (new Set(k.o).size !== 4) return bad.push(id + ' 選項重複');
    if (k.o.some(o => typeof o !== 'string' || !o.length)) return bad.push(id + ' 選項有空值');
    if (!Number.isInteger(k.a) || k.a < 0 || k.a > 3) return bad.push(id + ' 答案索引錯誤');
    if (k.o.some(o => BAD_OPTS.test(o.trim()))) return bad.push(id + ' 有「以上皆非」這類爛誘答');
    if (POS_REF.test(k.q) || k.o.some(o => POS_REF.test(o))) return bad.push(id + ' 有位置指涉');
    const src = D[cat].find(x => x.id === id);
    // 俚語沒有 exp 欄位，它的「解析」＝意思＋例句＋deep 深度解析
    const srcExp = src ? (src.exp || [src.meaning, src.example, src.deep].filter(Boolean).join('\n')) : '';
    if (!groundedIn(k.o[k.a], srcExp)) {
      bad.push(id + ' 正解在該題解析裡找不到根據（' + String(k.o[k.a]).slice(0, 14) + '）');
    }
  });
  ok(bad.length === 0,
    `匯入／各科確認題格式與根據正確（${ids.length} 筆，問題 ${bad.length} 筆${bad.length ? '：' + bad.slice(0, 5).join('；') : ''}）`);
  // 俚語 100% 覆蓋是硬性門檻（2026-09-03 起）：新增 slang.js 條目要一併寫 checks-slang.js
  const slangCov = D.slang.filter(it => CHK[it.id]).length;
  ok(slangCov === D.slang.length, `俚語確認題全數覆蓋（${slangCov}/${D.slang.length}）`);
  if (ids.length) {
    const dist = [0, 0, 0, 0];
    ids.forEach(id => dist[CHK[id].a]++);
    ok(Math.max(...dist) / ids.length < 0.5, `匯入／各科確認題答案位置分散（${dist.join('/')}）`);
  }
  console.log(`    人工撰寫進度：${ids.length} 題（總待寫見 node tools/chk-todo.js）`);
}

/* ---------- 概念卡（單元學習的教材層，js/data/lessons-*.js） ----------
   低階模型照 docs/bank-maintain-sop.md 流程 D 寫概念卡時，這段是守門：
   單元名對不上題庫的 lesson 就永遠不會出現在網站上，這是最容易犯又最難發現的錯。 */
{
  console.log('\n概念卡（單元教學層）');
  const LES = window.APP_LESSONS || {};
  const keys = Object.keys(LES);
  // 課文帶讀（js/data/texts-<科>.js）：每段要有句子、確認題四選一、答案位置要分散
  (function () {
    const T = global.window.APP_TEXTS || {};
    const keys = Object.keys(T);
    if (!keys.length) return;
    const bad = [];
    const posCount = [0, 0, 0, 0];
    keys.forEach((k) => {
      // 國語的語文常識帶讀（chinese|<年級>|<篇名>）不綁單元，所以不比對 APP_LESSONS
      if (k.indexOf('chinese|') !== 0 && !global.window.APP_LESSONS[k]) {
        bad.push(k + '：找不到對應的單元（鍵要和 lessons-*.js 一字不差）');
      }
      const segs = T[k].segs || [];
      if (!segs.length) bad.push(k + '：沒有 segs');
      segs.forEach((sg, i) => {
        const tag = k + ' 第' + (i + 1) + '段';
        if (!sg.h) bad.push(tag + '：缺小標 h');
        if (!Array.isArray(sg.s) || sg.s.length < 3) bad.push(tag + '：句子少於 3 句（要能一句一句帶讀）');
        (sg.s || []).forEach((line) => {
          if (line.length > 60) bad.push(tag + '：有一句 ' + line.length + ' 字，太長唸不完');
        });
        if (!sg.q) return bad.push(tag + '：缺「讀懂了嗎」確認題');
        if (!Array.isArray(sg.q.options) || sg.q.options.length !== 4) bad.push(tag + '：選項不是 4 個');
        if (new Set(sg.q.options).size !== 4) bad.push(tag + '：選項有重複');
        if (typeof sg.q.answer !== 'number' || sg.q.answer < 0 || sg.q.answer > 3) bad.push(tag + '：answer 不合法');
        else posCount[sg.q.answer]++;
        if (!Array.isArray(sg.q.why) || sg.q.why.length !== 4) bad.push(tag + '：why 不是 4 筆');
        else if (sg.q.why[sg.q.answer] !== null) bad.push(tag + '：正解那格的 why 要留 null');
      });
    });
    const total = posCount.reduce((a, b) => a + b, 0);
    if (total >= 8 && Math.max(...posCount) / total > 0.5) {
      bad.push('確認題的正解位置太集中（' + posCount.join('/') + '），要打散');
    }
    ok(!bad.length, '課文帶讀的資料完整（段落、確認題、選項）' + (bad.length ? '——' + bad.slice(0, 6).join('；') : ''));
  })();

  const WIDGETS = ['fracbar', 'fraccircle', 'fraccompare', 'placevalue', 'column',
                   'array', 'grouping', 'angle', 'circleparts', 'clock', 'numberline',
                   'areagrid', 'decimalgrid', 'bargraph',
                   'protractor', 'lines', 'triangle', 'quad', 'exprsteps', 'rounding',
                   'factors', 'polygon', 'areaformula', 'cuboid', 'symmetry', 'netbox',
                   'circlearea', 'ratiobar', 'piechart', 'dotplot', 'balance', 'cylinder',
                   'tenframe', 'numbond', 'counters', 'compare',
                   'intchips', 'primefac', 'algetile',
                   'coordplane', 'linegraph', 'ineqline', 'proportion', 'linechart',
                   'areamodel', 'crossmult', 'pythagoras', 'boxplot',
                   'seq', 'cutangles', 'triangleangles', 'congruent', 'quaddiag',
                   'similar', 'circleangles', 'circleline', 'tricenters', 'parabola',
                   'solid', 'probtable', 'spread',
                   'logexp', 'trig', 'triglaw',
                   'counting', 'vector', 'conic', 'matrix', 'linprog',
                   'unitcircle', 'trigwave', 'limit', 'space3d',
                   'lintrans', 'normaldist', 'scatter', 'condprob',
                   'deriv', 'curveplot', 'integralarea', 'complexplane',
                   'optics', 'moonphase', 'earthsun', 'soundwave', 'compareexp', 'classify',
                   'plantparts', 'solution', 'phscale', 'statechange',
                   'microscope', 'bodysystem', 'circuit', 'energyflow',
                   'foodweb', 'strata', 'plates', 'weathermap', 'magnet', 'force',
                   'lamp', 'heat', 'buoyancy', 'lever',
                   'cell', 'levels', 'enzyme', 'nerve', 'punnett', 'dna', 'cycle', 'density', 'imaging', 'atom', 'ptable', 'chemeq', 'motion', 'newton', 'energyball', 'pressure',
                   'static', 'ohm', 'solarsys',
                   'timeline', 'mapdir', 'taiwan', 'orgchart', 'poppyramid', 'supply', 'regionmap',
                   'rivercross', 'rainwalk', 'contour',
                   'sentence', 'tense', 'phonics',
                   // 會動的（2026-08-30 加，課文帶讀用；播放列走 widgets.js 的 player）
                   'fracequiv', 'floatsink', 'motionplay',
                   // 高中理科補的圖（2026-08-30）：概念卡九成是文字排版，帶讀接不到東西可用
                   'accuracy', 'workgraph', 'fieldlines', 'energylevel', 'fission', 'greenhouse',
                   // 化學與生物補的圖（2026-08-30 第二批）
                   'bonding', 'ratecurve', 'galvanic', 'titration',
                   'membrane', 'translation', 'immune', 'feedback',
                   'actenergy', 'vsepr', 'imf', 'organic', 'mitosis', 'hrdiagram',
                   // 社會科補的圖（2026-08-30 第三批）：公民／歷史／地理的概念卡也是九成文字排版
                   'climograph', 'landuse', 'demotrans', 'lorenz', 'courtlevel',
                   'checksbalance', 'dynastyband',
                   // 國語（語文常識）用的圖（2026-08-30 第四批）：國語沒有概念卡，直接掛在帶讀段落
                   'zhuyinparts', 'charparts', 'punctcut', 'sentparts',
                   'poemform', 'essayform', 'narrorder', 'letterform',
                   'wenyanflow', 'wordtree', 'strokeorder', 'readlayer',
                   'rhetoricmap', 'wordscale',
                   // 公民科補的圖（2026-08-30 第五批）
                   'lawrank', 'crimetest', 'payoff', 'externality',
                   'stakeholder', 'contractflow',
                   // 歷史科補的圖（2026-08-30 第五批）
                   'sourcelevel', 'worldflow',
                   // 探究與實作／風險判斷共用（2026-08-30 第五批）
                   'expdesign', 'riskmatrix', 'matchpair'];  // 與 js/widgets.js 的 REG 同步
  const bad = [];
  keys.forEach(k => {
    const [subj, book, lesson] = k.split('|');
    const bank = D[subj];
    if (!Array.isArray(bank)) return bad.push(k + '：找不到題庫 ' + subj);
    // 單元名必須與題庫的 book+lesson 一字不差，否則前端對不上
    if (!bank.some(it => it.book === book && it.lesson === lesson)) {
      return bad.push(k + '：題庫裡沒有這個冊／單元（單元名要一字不差）');
    }
    const deck = LES[k];
    if (!deck || !Array.isArray(deck.cards) || !deck.cards.length) return bad.push(k + '：沒有 cards');
    if (deck.cards.length > 8) bad.push(k + '：概念卡 ' + deck.cards.length + ' 張，超過 8 張學生會累');
    deck.cards.forEach((c, i) => {
      const tag = k + ' 第' + (i + 1) + '張';
      if (!c.title || !c.body) return bad.push(tag + '：缺 title 或 body');
      if (c.viz && WIDGETS.indexOf(c.viz.type) < 0) bad.push(tag + '：未知的元件 ' + c.viz.type);
      if (!c.check) return;
      const q = c.check;
      if (!Array.isArray(q.options) || q.options.length !== 4) return bad.push(tag + '：檢核題選項不是 4 個');
      if (new Set(q.options).size !== 4) bad.push(tag + '：檢核題選項重複');
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) return bad.push(tag + '：檢核題答案索引錯誤');
      // 誤答分支是這套設計最值錢的部分：每個誘答都要寫「你為什麼會這樣想」
      if (!Array.isArray(q.why) || q.why.length !== 4) return bad.push(tag + '：why 不是 4 格');
      q.why.forEach((w, j) => {
        if (j === q.answer) return;                       // 正解那格放 null
        if (typeof w !== 'string' || w.length < 8) bad.push(tag + ' 選項' + j + '：誤答分支沒寫或太短');
      });
    });
  });
  ok(bad.length === 0, `概念卡格式與單元名正確（問題 ${bad.length} 筆${bad.length ? '：' + bad.slice(0, 5).join('；') : ''}）`);
  // 2026-08-22：寫卡時混進西里爾字母／日文假名各一次（「типа」「начало」），
  // 畫面上不明顯但就是錯字。這段直接掃原始檔，之後不會再靜默出貨。
  {
    const STRAY = /[\u0400-\u04FF\u3040-\u30FF\uAC00-\uD7AF]/;
    const files = ['js/data/lessons-math.js', 'js/data/lessons-science.js',
      'js/data/lessons-social.js', 'js/data/lessons-english.js',
      'js/data/lessons-physics.js', 'js/data/lessons-chemistry.js',
      'js/data/lessons-biology.js', 'js/data/lessons-earth.js',
      'js/data/lessons-history.js', 'js/data/lessons-geography.js',
      'js/data/lessons-civics.js', 'js/widgets.js'];
    const hits = [];
    files.forEach(f => {
      const src = fs.readFileSync(path.join(root, f), 'utf8');
      src.split('\n').forEach((line, i) => {
        if (STRAY.test(line)) hits.push(`${f}:${i + 1}`);
      });
    });
    ok(hits.length === 0, `教材文字沒有混進西里爾字母／假名／諺文（${hits.slice(0, 5).join('、') || '乾淨'}）`);
    // 課文帶讀也要擋西里爾字母（2026-08-30：高中七科補課文時打字滑出 систем／колапс）。
    // 這裡只查西里爾，不查假名 —— 既有的社會課文用了「・」(U+30FB) 當並列符號。
    const CYR = /[\u0400-\u04FF]/;
    const tHits = [];
    ['texts-social', 'texts-science', 'texts-math', 'texts-english', 'texts-chinese',
     'texts-physics', 'texts-chemistry', 'texts-biology', 'texts-earth',
     'texts-history', 'texts-geography', 'texts-civics'].forEach(f => {
      const fp = path.join(root, 'js/data', f + '.js');
      if (!fs.existsSync(fp)) return;
      fs.readFileSync(fp, 'utf8').split('\n').forEach((line, i) => {
        if (CYR.test(line)) tHits.push(`${f}.js:${i + 1}`);
      });
    });
    ok(tHits.length === 0, `課文帶讀沒有混進西里爾字母（${tHits.slice(0, 5).join('、') || '乾淨'}）`);
    // 同一類問題的另一種形態：英文單字直接黏在中文旁邊（例如「地殼活動activo頻繁」）。
    // 正常的專有名詞（pH 值、log₂ 32、sin θ）前後都會有空格或標點，黏在一起的幾乎都是誤植。
    const GLUED = /[\u4e00-\u9fff][A-Za-z]{3,}|[A-Za-z]{3,}[\u4e00-\u9fff]/;
    const glued = [];
    files.forEach(f => {
      fs.readFileSync(path.join(root, f), 'utf8').split('\n').forEach((line, i) => {
        if (GLUED.test(line)) glued.push(`${f}:${i + 1}`);
      });
    });
    ok(glued.length === 0, `沒有英文單字黏在中文旁邊（${glued.slice(0, 5).join('、') || '乾淨'}）`);
  }
  /* 「換你試試」的正解位置要分散（2026-08-29 Tony：小四自然第 1 單元「選項全是Ａ」）。
     原本 6,373 張卡有 5,828 張答案是第一個選項，孩子閉著眼睛按Ａ就會過。
     每一科各自檢查，任一位置都不該超過 40%。 */
  {
    const bySubj = {};
    keys.forEach(k => {
      const subj = k.split('|')[0];
      (LES[k].cards || []).forEach(c => {
        if (!c.check || typeof c.check.answer !== 'number') return;
        (bySubj[subj] = bySubj[subj] || [0, 0, 0, 0])[c.check.answer]++;
      });
    });
    const skew = Object.keys(bySubj).filter(s => {
      const d = bySubj[s], n = d.reduce((a, b) => a + b, 0);
      return n >= 20 && Math.max(...d) > n * 0.4;
    }).map(s => s + '（' + bySubj[s].join('/') + '）');
    ok(skew.length === 0, `概念卡「換你試試」的答案位置分散（${skew.join('、') || '各科都平均'}）`);
  }
  const nCards = keys.reduce((n, k) => n + ((LES[k].cards || []).length), 0);
  console.log(`    目前 ${keys.length} 個單元有教材、共 ${nCards} 張概念卡`);
}

/* ---- 題數清單（js/data/counts.js）必須跟題庫一致 ----
   科目主題庫與匯入題庫改成動態載入後（2026-08-27），科目選擇頁靠這份清單顯示題數。
   清單過期的話使用者會看到錯的題數、甚至被當成「這個年級沒有這一科」而整科消失。 */
/* ── 正解不能總是最長的那一個（2026-08-30 Tony 回報）─────────────────────
   使用者發現「各科目裡的正確答案幾乎都是描述最長的那一個」。實測屬實：
   公民 99.8%、地理 98.3%、歷史 97.7%、地科 94.7%、生物 93.9% 的題目，
   正解都是四個選項中唯一最長的——正解平均 23 字、誘答只有 4-6 字
   （「兩者相同」「固定不變」「只有法律」這種），學生不必讀題就能猜對。
   隨機的話應該只有 25%。
   誘答要逐題重寫（一題三個），數量很大，所以先立這道門檻擋住繼續惡化：
   每個題庫都不得超過下面記錄的基準值，修好一批就把基準值調降一次，
   目標是全部降到 40% 以下。 */
{
  console.log('\n選項長度（正解會不會一眼就看出來）');
  const BASELINE = {           // 上限；註記「待修」的是已知有問題、正在逐批重寫的
    custom: 15, math: 30, socialCustom: 27, scienceCustom: 35,
    // 高中七科 2026-08-30 已用 tools/fix-distractors.js 重寫完（原本 63-99.8%）
    civics: 15, geography: 15, history: 15, earth: 15,
    biology: 15, chemistry: 15, physics: 15,
    english: 45, science: 73, social: 86  // 待修（國小題型不適用同課借正解，見 PROGRESS）
  };
  const rows = [];
  Object.keys(D).forEach((k) => {
    const arr = D[k];
    if (!Array.isArray(arr) || !arr.length || !arr[0] || !arr[0].options) return;
    let n = 0, longest = 0;
    arr.forEach((it) => {
      const o = it.options, a = it.answer;
      if (!Array.isArray(o) || o.length !== 4) return;
      if (typeof a !== 'number' || a < 0 || a > 3) return;
      const L = o.map((x) => String(x).length);
      const max = Math.max(...L);
      if (L[a] === max && L.filter((x) => x === max).length === 1) longest++;
      n++;
    });
    if (!n) return;
    const pct = 100 * longest / n;
    rows.push({ k, n, pct });
  });
  const over = rows.filter((r) => pct2(r.pct) > (BASELINE[r.k] == null ? 40 : BASELINE[r.k]));
  rows.sort((a, b) => b.pct - a.pct).forEach((r) => {
    const cap = BASELINE[r.k] == null ? 40 : BASELINE[r.k];
    console.log('    ' + r.k.padEnd(14) + String(r.n).padStart(6) + ' 題　正解是最長的：' +
      pct2(r.pct).toFixed(1) + '%　上限 ' + cap + '%' + (r.pct > 40 ? '　⚠ 待修' : ''));
  });
  ok(!over.length, '沒有題庫的「正解最長」比例超過基準' +
    (over.length ? '——' + over.map((r) => r.k + ' ' + pct2(r.pct).toFixed(1) + '%').join('、') : ''));

  /* 更貼近實際的指標（2026-08-30 加）：「唯一最長」在差一兩個字時其實看不出來，
     真正的破綻是「正解明顯比別人長」。這裡算的是正解比第二長的選項多 4 個字以上。 */
  console.log('    ——「正解明顯最長」（比第二長多 4 字以上）——');
  rows.length = 0;
  Object.keys(D).forEach((k) => {
    const arr = D[k];
    if (!Array.isArray(arr) || !arr.length || !arr[0] || !arr[0].options) return;
    let n = 0, obv = 0;
    arr.forEach((it) => {
      const o = it.options, a = it.answer;
      if (!Array.isArray(o) || o.length !== 4) return;
      if (typeof a !== 'number' || a < 0 || a > 3) return;
      const L = o.map((x) => String(x).length);
      const others = L.filter((_, i) => i !== a);
      if (L[a] - Math.max(...others) >= 4) obv++;
      n++;
    });
    if (n) rows.push({ k: k, n: n, pct: 100 * obv / n });
  });
  rows.sort((a, b) => b.pct - a.pct).forEach((r) => {
    console.log('    ' + r.k.padEnd(14) + String(r.n).padStart(6) + ' 題　' +
      pct2(r.pct).toFixed(1) + '%');
  });
}
function pct2(v) { return Math.round(v * 10) / 10; }
/* ── 自編原創題庫不可以混進西里爾字母／假名／諺文（2026-08-30 加）──────────
   教材與帶讀本來就有這道守門，題庫卻沒有。實際抓到三筆：英文一題的課綱重點
   寫成「школ身分單字」（西里爾）、自然與英文各一處用了片假名的中點「・」。
   ⛔ 匯入題庫（家長提供的題本轉檔）不在此限：那是照原書轉的，「・」本來就是
   原書的排版符號，全庫用了 4998 次。 */
{
  const ORIG = ['social', 'science', 'english', 'math', 'civics', 'geography', 'history',
                'physics', 'chemistry', 'biology', 'earth', 'idioms', 'phonics', 'chars', 'slang'];
  const bad = [];
  ORIG.forEach((k) => {
    if (!Array.isArray(D[k])) return;
    D[k].forEach((it) => {
      const t = [it.q, ...(it.options || []), it.exp, it.deep].join('');
      if (/[\u0400-\u04FF\u3040-\u30FF\uAC00-\uD7AF]/.test(t)) bad.push(k + '/' + it.id);
    });
  });
  ok(!bad.length, '自編原創題庫沒有混進西里爾字母／假名／諺文' +
    (bad.length ? '——' + bad.slice(0, 8).join('、') : ''));

  /* 也不可以有英文單字直接黏在中文旁邊（2026-08-30 加）。
     抓到兩筆：社會一題的解析寫成「支薪very常見」、自然一題寫成「把水completely趕走」。
     ⛔ 英文科與匯入題庫不在此限（英文題本來就要出現英文）。
     只抓「小寫英文字母 4 個以上緊貼中文」——LED、GPS、WTO、kWh 這種縮寫不會誤判。 */
  const eng = [];
  ORIG.filter((k) => k !== 'english').forEach((k) => {
    if (!Array.isArray(D[k])) return;
    D[k].forEach((it) => {
      const t = [it.q, ...(it.options || []), it.exp, it.deep].join('\u3000');
      if (/[\u4e00-\u9fff][a-z]{4,}|[a-z]{4,}[\u4e00-\u9fff]/.test(t)) eng.push(k + '/' + it.id);
    });
  });
  ok(!eng.length, '自編原創題庫沒有英文單字黏在中文旁邊' +
    (eng.length ? '——' + eng.slice(0, 8).join('、') : ''));
}


console.log('題數清單 counts.js');
{
  const countsPath = path.join(root, 'js/data/counts.js');
  ok(fs.existsSync(countsPath), 'js/data/counts.js 存在');
  if (fs.existsSync(countsPath)) {
    const w = {};
    new Function('window', fs.readFileSync(countsPath, 'utf8'))(w);
    const C = w.APP_COUNTS || {};
    const CHINESE_CATS = ['idioms', 'slang', 'phonics', 'chars', 'reading'];
    const SUBJECT_FILES = ['english', 'math', 'science', 'social', 'physics', 'chemistry',
      'biology', 'earth', 'history', 'geography', 'civics'];
    const emptySlot = () => ({ '全': 0, '上': 0, '下': 0 });
    const bump = (slot, it) => {
      slot['全']++;
      const b = it.book || '';
      const last = b.charAt(b.length - 1);
      if (!b || last === '上') slot['上']++;
      if (!b || last === '下') slot['下']++;
    };
    const countOf = (bank) => {
      const grades = {};
      const noGrade = emptySlot();
      let total = 0;
      (bank || []).forEach((it) => {
        total++;
        if (it.grade) { if (!grades[it.grade]) grades[it.grade] = emptySlot(); bump(grades[it.grade], it); }
        else bump(noGrade, it);
      });
      return { total, noGrade, grades };
    };
    const same = (a, b) => a && b && a.total === b.total &&
      JSON.stringify(a.noGrade) === JSON.stringify(b.noGrade) &&
      JSON.stringify(a.grades) === JSON.stringify(b.grades);
    const mergeSlot = (a, b) => ({ '全': a['全'] + b['全'], '上': a['上'] + b['上'], '下': a['下'] + b['下'] });
    const chinese = CHINESE_CATS.map((c) => countOf(D[c])).reduce((a, b) => {
      const out = { total: a.total + b.total, noGrade: mergeSlot(a.noGrade, b.noGrade), grades: {} };
      Object.keys(a.grades).forEach((g) => { out.grades[g] = Object.assign({}, a.grades[g]); });
      Object.keys(b.grades).forEach((g) => {
        out.grades[g] = out.grades[g] ? mergeSlot(out.grades[g], b.grades[g]) : Object.assign({}, b.grades[g]);
      });
      return out;
    }, { total: 0, noGrade: emptySlot(), grades: {} });
    ok(same(C.chinese, chinese), `國語題數與清單一致（清單 ${(C.chinese || {}).total}、實際 ${chinese.total}）`);
    let drift = [];
    SUBJECT_FILES.forEach((k) => { if (!same(C[k], countOf(D[k]))) drift.push(k); });
    SUBJECT_FILES.concat(['chinese']).forEach((k) => {
      const cat = k === 'chinese' ? 'custom' : k + 'Custom';
      if (!same(C[cat], countOf(D[cat]))) drift.push(cat);
    });
    ok(drift.length === 0, `各科題數與清單一致（不一致：${drift.join('、') || '無'}）—— 有差就跑 node tools/gen-counts.js`);
  }
}


/* ---------- 歷屆學測（js/data/exams.js ＋ js/data/exam/<卷>.js）----------
   整卷作答的資料一旦壞掉（答案索引超出選項、題組文章不見、索引與實檔題數對不上），
   使用者是「交卷後才發現這一題無解」，比平常刷題更難救，所以在這裡整卷檢查。 */
console.log('歷屆學測');
{
  eval(fs.readFileSync(path.join(root, 'js/data/exams.js'), 'utf8'));
  const idx = window.APP_EXAMS || [];
  ok(idx.length > 0, `歷屆試題索引有卷子（${idx.length} 卷）`);
  const seen = new Set();
  idx.forEach((p) => {
    ok(!seen.has(p.id), `${p.id} 沒有重複`);
    seen.add(p.id);
    // 學測＝<年>-<科>；會考／基測（stage:'senior'）＝<年>-cap-<科>
    // 基測 90-100 年一年考兩次，第二次的卷子加 round: 2，id 後面接 -2（例：100-cap-math-2）
    const wantId = p.stage === 'senior'
      ? (p.year + '-cap-' + p.subj + (p.round ? '-' + p.round : ''))
      : (p.year + '-' + p.subj);
    ok(p.id === wantId, `${p.id} id 格式正確（應為 ${wantId}）`);
    if (p.stage === 'senior') ok(!!p.label, `${p.id} 會考／基測卷有 label`);
    const file = path.join(root, 'js/data/exam', p.id + '.js');
    if (!fs.existsSync(file)) { ok(false, `${p.id} 有對應的題目檔`); return; }
    eval(fs.readFileSync(file, 'utf8'));
    const paper = (window.APP_EXAM_PAPERS || {})[p.id];
    if (!paper) { ok(false, `${p.id} 題目檔有掛上 APP_EXAM_PAPERS`); return; }
    ok(paper.qs.length === p.n, `${p.id} 索引題數與實檔一致（索引 ${p.n}、實檔 ${paper.qs.length}）`);
    const max = paper.qs.reduce((s, q) => s + q.pt, 0);
    ok(max === p.max, `${p.id} 索引滿分與實檔一致（索引 ${p.max}、實檔 ${max}）`);
    const bad = [];
    const nums = new Set();
    paper.qs.forEach((q) => {
      const tag = `${p.id} 第 ${q.n} 題`;
      if (nums.has(q.n)) bad.push(tag + ' 題號重複');
      nums.add(q.n);
      if (!(q.q || '').trim()) bad.push(tag + ' 沒有題幹');
      if (q.type === 'fill') {
        // 選填題（數學卷）：答案是一格一個字串，沒有選項
        if (!Array.isArray(q.a) || !q.a.length) bad.push(tag + ' 選填題沒有答案');
        else if (q.a.some((v) => !String(v).trim())) bad.push(tag + ' 選填題有空白答案格');
        if (q.blanks && q.blanks.length !== q.a.length) bad.push(tag + ' 選填題格號數與答案數不合');
      } else {
        if (!Array.isArray(q.o) || q.o.length < 2) bad.push(tag + ' 選項不足');
        if ((q.o || []).some((o) => !String(o).trim())) bad.push(tag + ' 有空白選項');
        if (q.type === 'multi') {
          if (!Array.isArray(q.a) || !q.a.length) bad.push(tag + ' 多選題沒有答案');
          else if (q.a.some((i) => !(i >= 0 && i < q.o.length))) bad.push(tag + ' 答案索引超出選項');
        } else if (!(q.a >= 0 && q.a < q.o.length)) bad.push(tag + ' 答案索引超出選項');
      }
      if (!(q.pt > 0)) bad.push(tag + ' 沒有配分');
      if (!(q.exp || '').trim()) bad.push(tag + ' 沒有解析');
      if (q.g && !((paper.groups || {})[q.g] || {}).passage) bad.push(tag + ' 題組文章不見了');
      // 附圖（原卷裁圖）：檔案要真的在，否則作答時是一塊破圖
      [q.fig, ((paper.groups || {})[q.g] || {}).fig].forEach((f) => {
        if (f && !fs.existsSync(path.join(root, f))) bad.push(tag + ' 找不到附圖 ' + f);
      });
    });
    ok(bad.length === 0, `${p.id} 每一題都完整（問題：${bad.slice(0, 3).join('；') || '無'}）`);
    // 解析要交代其他選項為什麼不對（整卷檢討是這一區唯一的學習機會）
    const thin = paper.qs.filter((q) => (q.exp || '').indexOf('❌') < 0 && q.type !== 'multi' && q.type !== 'fill');
    ok(thin.length === 0, `${p.id} 單選題的解析都有交代錯誤選項（缺 ${thin.length} 題）`);
  });
}

/* ---------- 補習複習（js/data/tutor.js）---------- */
{
  console.log('\n【補習複習】');
  const due = PURE.pickDue([{ id: 'a', due: '2026-12-08', n: 1 }, { id: 'b', due: '2026-12-09', n: 9 }, { id: 'c', due: '2026-12-01', n: 1 },
    { id: 'd', due: '2026-12-08', n: 3 }], '2026-12-08', 10).map((w) => w.id).join('');
  ok(due === 'cda', '今天先複習：只挑到期的，最早到期、錯最多次的先（' + due + '）');
  const mw = PURE.pickDue([{ id: 'a', due: '2026-11-01', n: 1 }, { id: 'b', due: '2026-12-01', n: 5 }, { id: 'c', due: '2026-11-20', n: 5 }, { id: 'd', due: '2027-01-01', n: 9 }], '2026-12-08', 2, true).map((w) => w.id).join('');
  ok(mw === 'cb', '久沒練：到期的裡面先出錯最多次的（' + mw + '）');
  const tl = (d) => ({ tlog: { [d]: { chinese: { daily: { ms: 1, n: 3, ok: 1 } } } } });
  ok(PURE.longGap(tl('2026-11-30'), '2026-12-08') && !PURE.longGap(tl('2026-12-01'), '2026-12-08') && !PURE.longGap({}, '2026-12-08'), '隔 8 天才算久沒練，隔 7 天、從沒練過都不算');
  const back = tl('2026-11-30'); back.tlog['2026-12-08'] = { chinese: { import: { n: 4 } } };
  ok(PURE.longGap(back, '2026-12-08') && !PURE.longGap(back, '2026-12-09'), '回來當天整天都是 5 題，隔天恢復 10 題');
  const readOnly = (d) => ({ tutorLog: { s: { runs: 0, seg: 2, act: new Date(d + 'T18:00:00').getTime() } } });
  ok(PURE.longGap(readOnly('2026-11-30'), '2026-12-08') && !PURE.longGap(Object.assign(tl('2026-11-20'), readOnly('2026-12-05')), '2026-12-08'), '只有帶讀、沒作答也算練過');
  ok(PURE.tutorUsed({ a: { seg: 1, skip: 1 } }) && !PURE.tutorUsed({ a: { skip: 1, skipAt: 9 } }) && !PURE.tutorUsed({}), '只有「不用補」標記的帳號不算用過補習');
  const D0 = new Date('2026-12-08T09:00:00').getTime();
  const pile = Array.from({ length: 90 }, (_, i) => ({ id: 'o' + i, due: '2026-11-01', n: 3, ok: 1, lastWrong: D0 - 40 * 864e5 }));
  const fresh = (k) => Array.from({ length: k }, (_, i) => ({ id: 'f' + i, due: '2026-12-08', n: 1, ok: 0, lastWrong: D0 - 864e5 }));
  const got = (k) => PURE.pickDue(pile.concat(fresh(k)), '2026-12-08', 10).filter((w) => w.id[0] === 'f').length;
  ok(got(2) === 2 && got(9) === 4, '積了 90 題舊題時，昨天剛錯的也排得進今天 10 題，最多占 4 題');
  ok([1, 2, 3, 4, 5, 9].map((n) => PURE.okDays('tutorCustom', n)).join() === '3,7,14,30,60,60' && PURE.okDays('idioms', 9) === 14, '補習題答對間隔 3／7／14／30／60 天，其他題照舊最多 14 天');
  ok(PURE.expByOrder('❌ 第二項錯在…') && PURE.expByOrder('後兩項也不是') && !PURE.expByOrder('其餘三項都只停留在字面'), '解析用位置講選項的題不洗牌');
  const T = window.APP_TUTOR || [];
  ok(Array.isArray(T), '補習複習資料是陣列');
  // 教材欄位與英文純度（2026-12-10 夜檢 §31）：subject 必填；英文課整堂不准有中文字（前端整頁切英文，混中文就是漏翻）
  const noSubj = T.filter((t) => !['chinese', 'english'].includes(t.subject)).map((t) => t.id);
  ok(noSubj.length === 0, '每堂補習課都有 subject（chinese／english）' + (noSubj.length ? '：缺 ' + noSubj.join('、') + ' → 在 tutor.js 那堂補 subject' : ''));
  const cjk = [];
  T.filter((t) => t.subject === 'english').forEach((t) => (function walk(o, p) {
    if (typeof o === 'string') { if (/[\u3400-\u9fff\uf900-\ufaff]/.test(o)) cjk.push(t.id + p + '：' + o.slice(0, 30)); }
    else if (o && typeof o === 'object') for (const k in o) walk(o[k], p + '.' + k);
  })(t, ''));
  ok(cjk.length === 0, '英文補習課沒有中文字' + (cjk.length ? '：' + cjk.slice(0, 3).join(' ｜ ') + ' → 改成英文' : ''));
  const sids = new Set(), qids = new Set();
  const bad = [];
  T.forEach((t) => {
    const tag = t.id || '(缺 id)';
    if (!t.id) bad.push('有一堂沒有 id');
    if (sids.has(t.id)) bad.push(tag + ' id 重複');
    sids.add(t.id);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date || '')) bad.push(tag + ' 日期格式要 YYYY-MM-DD');
    if (!(t.title || '').trim()) bad.push(tag + ' 沒有標題');
    // 複習段落＝單元學習模式：小標＋短句＋一題練習（2026-09-04 Tony）
    if (!(t.segs || []).length) bad.push(tag + ' 沒有複習段落');
    (t.segs || []).forEach((sg, i) => {
      const st = tag + ' 第' + (i + 1) + '段';
      if (!(sg.h || '').trim()) bad.push(st + ' 沒有小標');
      if (!(sg.s || []).length) bad.push(st + ' 沒有內容句');
      let hlTotal = 0;
      (sg.s || []).forEach((raw) => {
        // 一句可以是字串，也可以是 {k:小標, t:內容}
        const line = (raw && typeof raw === 'object') ? String(raw.t || '') : String(raw || '');
        const lab = (raw && typeof raw === 'object') ? String(raw.k || '') : '';
        if (line.length > 60) bad.push(st + ' 有句子超過 60 字，唸不完');
        if (lab.length > 6) bad.push(st + ' 小標超過 6 字，排版會擠');
        const n = line.split('【').length - 1;
        if (n !== line.split('】').length - 1) bad.push(st + ' 的【】沒有成對');
        // 2026-09-04 Tony：「highlight 太多變得很亂」→ 一句最多標一個重點
        if (n > 1) bad.push(st + ' 有一句標了 ' + n + ' 個重點（一句最多一個）');
        hlTotal += n;
      });
      if (!hlTotal) bad.push(st + ' 沒有標任何重點');
      if (hlTotal > (sg.s || []).length) bad.push(st + ' 重點標太多');
      if (!sg.viz && !sg.img) bad.push(st + ' 沒有互動元件也沒有插圖');
      // 2026-09-04 Tony：「文言文和閱讀測驗都要有原文，文言文最好一句一句講解」
      (sg.passage || []).forEach((para) => {
        if (!String(para || '').trim()) bad.push(st + ' 短文有空段落');
      });
      (sg.orig || []).forEach((o, j) => {
        const ot = st + ' 原文第' + (j + 1) + '句';
        if (!String(o.c || '').trim()) bad.push(ot + ' 沒有原句');
        if (!String(o.v || '').trim()) bad.push(ot + ' 沒有語譯（文言文要一句一句講）');
      });
      if (/文言|梟逢鳩/.test(sg.h || '') && !(sg.orig || []).length) bad.push(st + ' 是文言文卻沒有附原文逐句');
      if (/閱讀/.test(sg.h || '') && !(sg.passage || []).length && !(sg.orig || []).length) bad.push(st + ' 是閱讀測驗卻沒有附原文');
      if (!sg.q) bad.push(st + ' 沒有練習題');
      else {
        if (!Array.isArray(sg.q.options) || sg.q.options.length !== 4) bad.push(st + ' 練習題選項要 4 個');
        if (!(sg.q.answer >= 0 && sg.q.answer < (sg.q.options || []).length)) bad.push(st + ' 練習題答案索引超出選項');
        if (!Array.isArray(sg.q.why) || sg.q.why.length !== (sg.q.options || []).length) bad.push(st + ' 每個選項都要有解析');
        else if (sg.q.why.some((w) => !String(w || '').trim())) bad.push(st + ' 有選項沒寫解析');
      }
    });
    if (!(t.qs || []).length) bad.push(tag + ' 沒有測驗題');
    (t.qs || []).forEach((q) => {
      const qt = tag + '/' + (q.id || '?');
      if (!q.id) bad.push(tag + ' 有題目沒有 id');
      if (qids.has(q.id)) bad.push(qt + ' 題目 id 重複');
      qids.add(q.id);
      if (!(q.q || '').trim()) bad.push(qt + ' 沒有題幹');
      if (q.t === 'write') {
        if (!q.zhuyin || !q.pinyin || !q.ch || !(q.hint || '').includes(q.ch) ||
            (q.options || [])[q.answer] !== q.ch) bad.push(qt + ' 手寫提示或正解不完整');
        if (!q.ch || !fs.existsSync(path.join(root, 'strokes', 'u' + q.ch.codePointAt(0).toString(16) + '.json')))
          bad.push(qt + ' 手寫筆順缺檔');
      }
      if (!Array.isArray(q.options) || q.options.length !== 4) bad.push(qt + ' 選項要 4 個');
      if (!(q.answer >= 0 && q.answer < (q.options || []).length)) bad.push(qt + ' 答案索引超出選項');
      if (!(q.exp || '').trim()) bad.push(qt + ' 沒有解析');
      if ((q.exp || '').indexOf('✅') < 0 || (q.exp || '').indexOf('❌') < 0) bad.push(qt + ' 解析要有 ✅ 正解與 ❌ 錯誤選項說明');
    });
    // 答案位置要打散，不能整堂都選同一格
    const spread = new Set((t.qs || []).map((q) => q.answer));
    if ((t.qs || []).length >= 4 && spread.size < 3) bad.push(tag + ' 答案位置太集中');
  });
  ok(bad.length === 0, `每一堂都完整（問題：${bad.slice(0, 3).join('；') || '無'}）`);
  console.log(`  · 共 ${T.length} 堂、${T.reduce((n, t) => n + (t.qs || []).length, 0)} 題`);
}

/* ---------- 國語匯入題庫的分冊檔（tools/split-custom.js）----------
   2026-09-13：24MB 一整包手機載不動，改成按冊拆檔、選到才載。
   這裡守的是「索引跟實際檔案對得起來」——對不上的話使用者會看到冊卻點不進去。 */
{
  console.log('\n【匯入題庫分冊檔】');
  const idxFile = path.join(root, 'js/data/custom-index.js');
  ok(fs.existsSync(idxFile), '有 js/data/custom-index.js');
  if (fs.existsSync(idxFile)) {
    eval(fs.readFileSync(idxFile, 'utf8'));
    const IDX = window.APP_CUSTOM_INDEX || [];
    ok(IDX.length > 0, `索引列出 ${IDX.length} 冊`);
    const bad = [];
    let nIdx = 0;
    IDX.forEach((b) => {
      nIdx += b.n;
      const f = path.join(root, 'js/data/custom', b.slug + '.js');
      if (!fs.existsSync(f)) return bad.push(b.book + ' 的檔案不存在（' + b.slug + '.js）');
      const W2 = { APP_DATA: {} };
      (new Function('window', fs.readFileSync(f, 'utf8')))(W2);
      const got = (W2.APP_DATA.custom || []).length;
      if (got !== b.n) bad.push(b.book + ' 題數對不上（索引 ' + b.n + '、實檔 ' + got + '）');
      const books = new Set((W2.APP_DATA.custom || []).map((q) => q.book || '未分類'));
      if (books.size !== 1 || !books.has(b.book)) bad.push(b.book + ' 的檔案裡混到別冊的題');
      const lessonN = b.lessons.reduce((n, l) => n + l.n, 0);
      if (lessonN !== b.n) bad.push(b.book + ' 課的題數加起來對不上冊的題數');
    });
    ok(bad.length === 0, `每一冊的檔案與索引一致（問題 ${bad.length}${bad.length ? '：' + bad.slice(0, 3).join('；') : ''}）`);
    ok(nIdx === D.custom.length, `分冊題數合計等於 custom.js（索引 ${nIdx}／整包 ${D.custom.length}）`);
  }
}

/* ---------- 康軒版單元式練習（js/data/edu-*.js，2026-09-12 Tony 交辦）----------
   規格：一課 5 個單元、一單元 20 題，每個單元都要有「重點整理」才能開始練習。
   這裡擋的是最容易在批次產生時壞掉、但畫面上不一定看得出來的事：
   單元數／題數不足、id 撞號、答案索引超出選項、選項重複、重點整理漏掉。 */
{
  console.log('\n【康軒版單元式練習】');
  const EDU = window.APP_EDU || [];
  ok(Array.isArray(EDU) && EDU.length > 0, `有康軒版教材（${EDU.length} 單元）`);
  const bad = [];
  const ids = new Set(), qids = new Set();
  const byLesson = {};
  EDU.forEach((u) => {
    const tag = u.id || '(缺 id)';
    if (!u.id) bad.push('有單元沒有 id');
    else if (ids.has(u.id)) bad.push(u.id + ' 單元 id 重複');
    else ids.add(u.id);
    ['edition', 'subject', 'book', 'series', 'lessonName', 'title'].forEach((k) => {
      if (!u[k]) bad.push(tag + ' 缺 ' + k);
    });
    if (!(u.lesson >= 1) || !(u.unit >= 1)) bad.push(tag + ' lesson／unit 不合法');
    const br = u.brief || {};
    if (!br.intro) bad.push(tag + ' 缺重點整理的導讀（brief.intro）');
    if (!Array.isArray(br.rows) || !br.rows.length) bad.push(tag + ' 重點整理沒有內容（brief.rows）');
    (br.rows || []).forEach((r) => { if (!r.t || !r.d) bad.push(tag + ' 重點整理有一列缺標題或說明'); });
    const qs = u.qs || [];
    if (qs.length !== 20) bad.push(tag + ' 不是 20 題（' + qs.length + ' 題）');
    qs.forEach((q) => {
      if (!q.id) return bad.push(tag + ' 有題目沒有 id');
      if (qids.has(q.id)) bad.push(q.id + ' 題目 id 重複');
      else qids.add(q.id);
      if (!/^kx/.test(q.id)) bad.push(q.id + ' id 開頭不是 kx（app.js 靠這個把題目歸到 eduKx）');
      if (!q.q || q.q.length < 6) bad.push(q.id + ' 題幹太短');
      if (!Array.isArray(q.options) || q.options.length < 2) bad.push(q.id + ' 選項不足');
      else {
        if (new Set(q.options).size !== q.options.length) bad.push(q.id + ' 選項重複');
        if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) bad.push(q.id + ' 答案索引錯誤');
      }
      // 手寫題（看注音寫國字）：要寫的字、注音、拼音、以及筆順載不到時的備援選項都要齊
      if (q.t === 'write') {
        if (!q.ch || Array.from(q.ch).length !== 1) bad.push(q.id + ' 手寫題的 ch 不是單一個字');
        // 提示詞裡一定要有那個字，前端才挖得掉；挖不掉就等於把答案寫在題目上
        // （2026-09-13 Tony：「那個字都在上面了，練習寫照抄而已」）
        if (q.ch && String(q.hint || '').indexOf(q.ch) < 0) bad.push(q.id + ' 手寫題的提示詞挖不掉要寫的字');
        if (!q.zhuyin) bad.push(q.id + ' 手寫題缺注音');
        if (!q.pinyin) bad.push(q.id + ' 手寫題缺拼音');
        if (!Number.isInteger(q.ai) || q.options[q.ai] !== q.ch) bad.push(q.id + ' 手寫題的備援選項對不到正解');
      }
      if (!q.exp || q.exp.indexOf('✅') < 0) bad.push(q.id + ' 解析沒寫「正解為什麼對」');
    });
    const key = u.series + '|' + u.lesson;
    (byLesson[key] = byLesson[key] || []).push(u.unit);
  });
  Object.keys(byLesson).forEach((k) => {
    const us = byLesson[k].slice().sort((a, b) => a - b);
    if (us.join(',') !== '1,2,3,4,5') bad.push(k + ' 不是完整的 5 個單元（' + us.join(',') + '）');
  });
  ok(bad.length === 0, `康軒版單元格式正確（問題 ${bad.length} 項${bad.length ? '：' + bad.slice(0, 6).join('；') : ''}）`);
  // 同一課裡不可以出現「題幹一樣、選項也一樣」的題目（單純題幹相同是正常的：
  // 「下列哪一句成語用錯了？」本來就會問很多次，差別在選項）
  {
    const byLesson = {};
    EDU.forEach((u) => ((byLesson[u.series + '|' + u.lesson] ||= []).push(u)));
    const dup = [];
    Object.keys(byLesson).forEach((k) => {
      const seen = new Map();
      byLesson[k].forEach((u) => (u.qs || []).forEach((q) => {
        const key = String(q.q).replace(/\s+/g, '') + '||' + (q.options || []).join('|') + '||' + q.answer;
        if (seen.has(key)) dup.push(q.id + '↔' + seen.get(key));
        else seen.set(key, q.id);
      }));
    });
    ok(dup.length === 0, `同一課裡沒有一模一樣的題目（重複 ${dup.length}${dup.length ? '：' + dup.slice(0, 4).join('、') : ''}）`);
  }
  // 每一條成語都要真的被考到，不能因為單元取 20 題就整條漏掉
  {
    const miss = [];
    const byLesson = {};
    EDU.forEach((u) => ((byLesson[u.series + '|' + u.lesson] ||= []).push(u)));
    Object.keys(byLesson).forEach((k) => {
      const us = byLesson[k];
      // 成語的重點整理每一列就是一個成語；生字的每一列是一組形近字（「第1組　蚊／紋」），
      // 要拆出裡面的字再檢查，不然永遠對不到
      const rows = (us[0].brief.rows || []).map((r) => r.t);
      const words = us[0].series === 'words'
        ? [].concat.apply([], rows.map((t) => t.replace(/^第\d+組\s*/, '').split('／')))
            .map((x) => x.trim()).filter(Boolean)
        : rows;
      const blob = us.map((u) => (u.qs || []).map((q) =>
        q.q + '|' + (q.options || []).join('|') + '|' + q.exp).join('#')).join('#');
      words.forEach((w) => { if (blob.indexOf(w) < 0) miss.push(k + '/' + w); });
    });
    ok(miss.length === 0, `每一條成語都有被考到（漏 ${miss.length}${miss.length ? '：' + miss.slice(0, 5).join('、') : ''}）`);
  }
  // 答案位置要分散：批次產生最容易犯的錯就是答案一路 0,1,2,3 或全部集中在同一格
  const four = [];
  EDU.forEach((u) => (u.qs || []).forEach((q) => { if ((q.options || []).length === 4) four.push(q); }));
  if (four.length) {
    const dist = [0, 0, 0, 0];
    four.forEach((q) => dist[q.answer]++);
    ok(Math.max(...dist) / four.length <= 0.35,
      `康軒版四選一的答案位置分散（${dist.join('/')}，共 ${four.length} 題）`);
  }
  // 配合題（選項是整排成語）答案不可以照順序排下來，否則學生看得出規律
  EDU.filter((u) => (u.qs || []).some((q) => (q.options || []).length > 4)).forEach((u) => {
    const seq = u.qs.map((q) => q.answer);
    let run = 1, worst = 1;
    for (let i = 1; i < seq.length; i++) { run = seq[i] === seq[i - 1] + 1 ? run + 1 : 1; worst = Math.max(worst, run); }
    ok(worst < 5, `${u.id} 配合題答案沒有連號排下來（最長連號 ${worst}）`);
  });
  /* 題幹不可以把答案寫出來：像「千叮萬囑」配上「一再的叮嚀囑咐」，
     學生不必懂成語，看字面就挑得出來（2026-09-13 codex／gemini review 抓到，
     當時 283 題有這個問題，改寫短釋義與題幹後降到 40 幾題，
     剩下的都是「人、不、一、風」這種高頻字，四個同課選項之間不構成提示）。 */
  {
    const leak = [];
    EDU.forEach((u) => (u.qs || []).forEach((q) => {
      if (q.t === 'write' || !Array.isArray(q.options)) return;
      const ans = String(q.options[q.answer] || '');
      if (ans.length < 2 || ans.length > 6) return;      // 句子型選項不算
      const n = Array.from(new Set(ans)).filter((c) => String(q.q).indexOf(c) >= 0).length;
      if (n >= 2) leak.push(q.id);
    }));
    // 同一個單元裡題幹一字不差重複太多次，看起來就像同一題貼了好幾遍
    // （2026-09-13 Tony：「有重複題目的問題」）
    {
      const rep = [];
      EDU.forEach((u) => {
        const c = {};
        (u.qs || []).forEach((q) => { const k = String(q.q).replace(/\s+/g, ''); c[k] = (c[k] || 0) + 1; });
        const mx = Math.max.apply(null, Object.keys(c).map((k) => c[k]).concat([0]));
        if (mx >= 4) rep.push(u.id + '(' + mx + ')');
      });
      ok(rep.length === 0,
        `沒有單元把同一句題幹重複 4 次以上（${rep.length}${rep.length ? '：' + rep.slice(0, 4).join('、') : ''}）`);
    }
    ok(leak.length <= 60,
      `題幹把答案寫出來的題目沒有變多（${leak.length} 題，上限 60${leak.length ? '，例：' + leak.slice(0, 3).join('、') : ''}）`);
  }
  /* 家長檢視用的索引（js/data/edu-index.js）要跟教材同步。
     忘了重跑 tools/gen-edu-index.js 的話，儀表板會漏掉新單元或顯示錯的總數。 */
  {
    const f = path.join(root, 'js/data/edu-index.js');
    ok(fs.existsSync(f), '有 js/data/edu-index.js（家長檢視用的索引）');
    if (fs.existsSync(f)) {
      eval(fs.readFileSync(f, 'utf8'));
      const IDX = window.APP_EDU_INDEX || {};
      let nIdx = 0, bad = [];
      Object.keys(IDX).forEach((k) => {
        Object.keys(IDX[k].series).forEach((sk) => { nIdx += IDX[k].series[sk].units; });
        Object.keys(IDX[k].titles || {}).forEach((id) => {
          if (!EDU.some((u) => u.id === id)) bad.push(id + ' 索引裡有、教材裡沒有');
        });
      });
      EDU.forEach((u) => {
        const has = Object.keys(IDX).some((k) => (IDX[k].titles || {})[u.id]);
        if (!has) bad.push(u.id + ' 教材裡有、索引裡沒有');
      });
      ok(bad.length === 0 && nIdx === EDU.length,
        `edu-index.js 與教材同步（索引 ${nIdx}／教材 ${EDU.length} 單元${bad.length ? '；問題：' + bad.slice(0, 3).join('、') : ''}）——不同步就跑 node tools/gen-edu-index.js`);
    }
  }
  console.log(`  · 共 ${EDU.length} 單元、${EDU.reduce((n, u) => n + (u.qs || []).length, 0)} 題`);
}

/* ---------- 雲端同步不可以把「做到一半」的畫面重載掉 ----------
   2026-09-04 Tony：「吳敏男複習做到一半會閃退」＝ sync.js 在 view-read 進行中
   還是呼叫了 location.reload()，記憶體裡的進度全沒。這一段守門，避免以後新增畫面又漏掉。 */
/* 同一層不可以有兩個同名的 function 宣告：後面那個會整個蓋掉前面那個，而且完全沒有錯誤訊息。
   2026-08-29 加課文帶讀時就這樣把首頁的「📖 閱讀測驗」打死了（兩個 startReading），
   直到 2026-09-14 的體檢才發現——閱讀是 Tony 排第一的功能，卻整整壞了半個月沒人知道。 */
{
  console.log('\n【沒有同名的函式互相蓋掉】');
  ['js/app.js', 'js/sync.js', 'js/widgets.js', 'js/chk-gen.js'].forEach((rel) => {
    const file = path.join(root, rel);
    if (!fs.existsSync(file)) return;
    const src = fs.readFileSync(file, 'utf8');
    const seen = new Map();
    const dups = [];
    src.split('\n').forEach((line, i) => {
      // 只看 IIFE 最外層（剛好 2 個空白縮排）的 function 宣告：
      // 更內層的同名函式各自有自己的作用域，不會互相覆蓋（widgets.js 裡幾百個 paint 就是這樣）
      const m = /^  function ([A-Za-z0-9_$]+)\s*\(/.exec(line);
      if (!m) return;
      if (seen.has(m[1])) dups.push(`${m[1]}（第 ${seen.get(m[1])} 行與第 ${i + 1} 行）`);
      else seen.set(m[1], i + 1);
    });
    ok(dups.length === 0, `${rel} 沒有同名函式互相覆蓋${dups.length ? '：' + dups.join('、') : ''}`);
  });
}

{
  console.log('\n【同步不可中斷進行中的畫面】');
  const syncSrc = fs.readFileSync(path.join(root, 'js/sync.js'), 'utf8');
  const m = /var ACTIVE_VIEWS = \[([\s\S]*?)\];/.exec(syncSrc);
  ok(!!m, 'sync.js 找得到 ACTIVE_VIEWS 清單');
  const listed = m ? (m[1].match(/"view-[a-z]+"/g) || []).map((x) => x.replace(/"/g, '')) : [];
  const MUST = ['view-quiz', 'view-write', 'view-flash', 'view-drill', 'view-review',
    'view-read', 'view-lesson', 'view-concept', 'view-exam', 'view-lit', 'view-tutor'];
  const missing = MUST.filter((v) => listed.indexOf(v) < 0);
  ok(missing.length === 0, `進行中的畫面都不會被雲端同步重載（缺：${missing.join('、') || '無'}）`);
}

/* CSS 變數守門（2026-09-06 Tony 回報「總結測驗的每天做過的題目整片變白」）：
   那次是 css 寫成 var(--card, #fff)／var(--line, #ddd)——這兩個變數是別站（考古英雄）的名字，
   本站根本沒定義，於是深色模式下背景 fallback 成白色、文字仍是淺色，整片看不見。 */
{
  const css = fs.readFileSync(path.join(root, "css/style.css"), "utf8");
  const defined = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map(m => m[1]));
  const used = new Set([...css.matchAll(/var\((--[a-z0-9-]+)/g)].map(m => m[1]));
  const missing = [...used].filter(v => !defined.has(v));
  ok(missing.length === 0, 'CSS 變數都有定義（未定義：' + (missing.join('、') || '無') + '）');
}

// 週報與同步各有自己的測試檔，一起跑，免得改了 app.js 忘記
['weekly-report.js', 'sync-session.js'].forEach((f) => {
  const r = require('child_process').spawnSync(process.execPath, [require('path').join(__dirname, f)], { encoding: 'utf8' });
  ok(r.status === 0, 'test/' + f + ' 全過' + (r.status ? '\n' + (r.stdout + r.stderr).split('\n').filter((l) => /✗|Error/.test(l)).join('\n') : ''));
});

console.log(failed ? `\n${failed} 項失敗` : '\n全部通過');
process.exit(failed ? 1 : 0);

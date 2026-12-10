/* 英文課的全英文介面（2026-12-06 Tony TG 3617／3622：「英文這是國外課本，不要有中文，都用英文」→「要」改介面）
   只在「補習及學校複習」裡 subject:'english' 的那幾頁開（複習頁、課文帶讀、總測驗），其他頁照舊中文。
   做法：app.js 的 render() 呼叫 UIEn.set(true/false)；開著時把目前那一頁、彈窗、吐司裡的中文介面字
   換成英文（整句對照 DICT＋帶數字的句型 RULES），並用 MutationObserver 接住之後畫出來的內容。
   漏翻的字：UIEn.missing() 會列出還看得到的中文，test/browser-smoke.mjs 走完英文課會檢查它是空的——
   介面加新字時，那個檢查會失敗並印出原文，照抄進 DICT／RULES 就好。 */
(function (W) {
  'use strict';
  var CJK = /[㐀-鿿、-〿！-｛｝～]/;     // 全形｜是標題的分隔線，不算中文

  // 整句對照（去掉前後空白後比對）
  var DICT = {
    '✕ 離開': '✕ Exit', '✕ 返回': '✕ Back', '離開': 'Exit', '返回': 'Back',
    '🔊 從頭唸一遍': '🔊 Read it all', '⏸ 停下來': '⏸ Stop', '語速': 'Speed',
    '👆 點任何一句可以單獨重聽；灰色圓角的詞可以點開解釋。': '👆 Tap a sentence to hear it again. Tap a grey word to see its meaning.',
    '← 上一段': '← Back', '下一段 →': 'Next →', '先讀懂這一段': 'Answer the question first',
    '複習完成，回去測驗 📝': 'Done! Go to the quiz 📝',
    '課文為本站自撰的導讀短文（對齊課綱重點），不是課本原文。': 'These notes and stories are written for review. They are not copied from the textbook.',
    '✅ 這一段你已經讀懂了。': '✅ You already got this part.',
    '▶️ 開始複習': '▶️ Start review', '📖 再複習一次': '📖 Review again', '📝 開始測驗': '📝 Start quiz',
    '✅ 今天的內容都複習過了，可以直接做總測驗；也可以點任何一段再看一次。': '✅ You have reviewed everything. Take the quiz, or tap any part to look again.',
    '📚 一段一段看，每段最後有一題練習——答對才解鎖下一段，全部走完才會開放總測驗。': '📚 Go part by part. Each part ends with a question. Get it right to open the next part. Finish all parts to unlock the quiz.',
    '先把今天的內容一段一段複習完，才會開放測驗喔。': 'Finish reviewing every part first. Then the quiz will open.',
    '🎉 今天的內容複習完了，可以開始測驗！': '🎉 Review finished! You can take the quiz now.',
    '✓ 答對了！': '✓ Correct!', '下一題': 'Next', '知道了': 'Got it', '補習及學校複習': 'Lessons',
    '第一次沒選對，第二次答對了 ✓（此題以答錯計，已加入錯題本安排複習）': 'Right on the second try ✓ (counted as wrong and added to your review list)',
    '✗ 不對，再想一次！（成績以第一次為準，這題已列入錯題本）': '✗ Not quite. Try again! (Only your first answer counts. This one is now in your review list.)',
    '🤔 這題用猜的（加入複習）': '🤔 I guessed (add to review)',
    '看下一組答案': 'Show the next answer', '下一個 ▶': 'Next ▶', '◀ 上一個': '◀ Back',
    '已經是這個狀態了，再按也不會變': 'Already showing this one.',
    '兩欄對應的關係要一組一組記，不能用猜的 —— 猜對一次不代表下次還會對。': 'Learn the pairs one by one. A lucky guess today may be wrong next time.',
    '先自己在心裡配一次，再按按鈕看答案。': 'Match them in your head first, then tap the button to check.',
    '✗ 答錯了。（已自動加入錯題本安排複習）': '✗ Not right. (Added to your review list.)',
    '✓ 已加入錯題本': '✓ Added to your review list', '返回 →': 'Forward →', '← 上一題': '← Back',
    '全對，太強了 🎉': 'All correct. Great job! 🎉', '（這題沒有額外解析）': '(No extra explanation for this one.)',
    '✓ 沒錯，這就是解析講的重點。': '✓ Right. That is the key point of the explanation.',
    '（點圖可放大）': '(Tap the picture to enlarge)', '題目附圖': 'Picture for this question',
    '無首次資料': 'no first score', '還沒測驗': 'Not taken yet',
    '確定': 'OK', '取消': 'Cancel', '好': 'OK', '關閉': 'Close'
  };
  // 帶數字或變數的句型：[正規式, 替換]
  var RULES = [
    [/^📚 複習 (\d+)\/(\d+)$/, '📚 Part $1/$2'],
    [/^📖 讀懂了嗎：/, '📖 Check: '],
    [/^✅ 讀懂了！/, '✅ Correct! '],
    [/^🔒 複習完 (\d+) 段才能開始測驗（已完成 (\d+)）$/, '🔒 Finish all $1 parts to unlock the quiz ($2 done)'],
    [/^🔁 再測一次今天的內容（(\d+) 題）$/, '🔁 Take the quiz again ($1 questions)'],
    [/^📝 開始測驗今天的內容（(\d+) 題）$/, '📝 Start the quiz ($1 questions)'],
    [/^▶️ 繼續複習第 (\d+) 段$/, '▶️ Continue with part $1'],
    [/ · (\d+) 段複習 · (\d+) 題測驗 · /, ' · $1 parts · $2 questions · '],
    [/（測過 (\d+) 次，最近一次 (\d+)\/(\d+)）/, ' (taken $1 times, last score $2/$3)'],
    [/ · 首次 (\d+)%/, ' · first try $1%'], [/ · 無首次資料/, ' · no first score'],
    [/^第一次測驗：(\d+)%$/, 'First quiz: $1%'],
    [/^▶️ 繼續測驗（已答 (\d+)\/(\d+) 題）$/, '▶️ Continue the quiz ($1/$2 answered)'],
    [/^🔎 回顧 第(\d+)題$/, '🔎 Looking back: question $1'],
    [/^最長連對 🔥(\d+)$/, 'Best streak 🔥$1'],
    [/^✗ 這一點在剛剛的解析裡——原本那題已重新排入錯題本，明天會再考一次。/, '✗ The explanation covers this point. The question is back in your review list for tomorrow.'],
    [/^✗ 答錯了。（已自動加入錯題本安排複習）/, '✗ Not right. (Added to your review list.)'],
    [/^得分 (\d+)$/, 'Score $1'],
    [/^📖 先看解析（(\d+)）$/, '📖 Read the explanation ($1)'],
    [/^⏳ 再 (\d+) 秒就可以進下一題。$/, '⏳ Next question in $1 s.'],
    [/^✓ 答對了！/, '✓ Correct!'],
    [/^第一次沒選對，第二次答對了 ✓（此題以答錯計，已加入錯題本安排複習）/, 'Right on the second try ✓ (counted as wrong and added to your review list)'],
    [/^✗ 還是不對，正確答案已標示。（已自動加入錯題本安排複習）/, '✗ Still not right. The correct answer is marked. (Added to your review list.)'],
    [/^✗ 不對，再想一次！（成績以第一次為準，這題已列入錯題本）/, '✗ Not quite. Try again! (Only your first answer counts. This one is now in your review list.)'],
    [/^精熟度：(.*)（取歷次最好的一次）$/, 'Level: $1 (your best score)'],
    [/^本回合結束$/, 'Quiz finished'], [/^答錯的題目已加入錯題本$/, 'Wrong answers were added to your review list.'],
    [/^到期錯題還有 (\d+) 題$/, 'Questions still to review: $1'], [/^← 回日曆$/, '← Back to the calendar'], [/^← 回選科目$/, '← Back to subjects'],
    [/^← 回這堂補習$/, '← Back to this lesson'], [/^← 上一題$/, '← Back'],
    [/【題目】/g, 'Question: '], [/【正解】/g, 'Answer: '], [/【完整解析】/g, 'Explanation:'],
    [/正確答案：/g, 'Correct answer: '],
    [/【[^【】]*[A-Za-z][^【】]*】\s*/g, ''],   // 題目前面的【課名 日期】在英文課是多餘的，整段拿掉
    [/🟢 精熟/, '🟢 Mastered'], [/🟡 基礎/, '🟡 Getting there'], [/🔴 待加強/, '🔴 Needs work'], [/⬜ 還沒測驗/, '⬜ Not taken yet']
  ];

  function tr(s) {
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2];
    if (!core || !CJK.test(core)) return s;
    var out = Object.prototype.hasOwnProperty.call(DICT, core) ? DICT[core] : core;
    for (var i = 0; i < RULES.length && CJK.test(out); i++) out = out.replace(RULES[i][0], RULES[i][1]);
    out = out.replace(/taken 1 times/, 'taken once');
    // 剩下沒有漢字的（例：英文詞「：」英文解釋），全形標點換半形
    if (!/[㐀-鿿]/.test(out)) out = out.replace(/：/g, ': ').replace(/，/g, ', ').replace(/；/g, '; ').replace(/（/g, ' (').replace(/）/g, ')').replace(/！/g, '!').replace(/？/g, '?').replace(/。/g, '.');
    return out === core ? s : m[1] + out + m[3];
  }

  function scopes() {
    var a = [].slice.call(document.querySelectorAll('.view:not(.hidden)'));
    ['toast', 'uiDialog'].forEach(function (id) { var e = document.getElementById(id); if (e) a.push(e); });
    [].slice.call(document.querySelectorAll('.dlg-overlay')).forEach(function (e) { a.push(e); });
    return a;
  }

  /* 換掉的原文都記著，離開英文課時還原。「✕ 離開」「← 上一題」這類寫死在 index.html 的按鈕
     不會重畫，沒還原的話回到中文課還是英文（2026-12-07 每晚檢視）。 */
  var undo = [];
  function restore() {
    undo.reverse().forEach(function (u) {       // 倒著還原：同一個字換過兩次也回得到最初
      if (u.k) { if (u.n.getAttribute(u.k) === u.now) u.n.setAttribute(u.k, u.was); }
      else if (u.n.nodeValue === u.now) u.n.nodeValue = u.was;
    });
    undo = [];
  }

  function walk(root, fn) {
    var it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    for (var n = it.nextNode(); n; n = it.nextNode()) fn(n);
    [].slice.call(root.querySelectorAll('[title],[placeholder],[aria-label]')).forEach(function (el) {
      ['title', 'placeholder', 'aria-label'].forEach(function (k) {
        var v = el.getAttribute(k);
        if (v && CJK.test(v)) { var t = tr(v); if (t !== v) { undo.push({ n: el, k: k, was: v, now: t }); el.setAttribute(k, t); } }
      });
    });
  }

  var on = false, busy = false, origLang = 'zh-Hant';
  function pass() {
    if (!on || busy) return;
    busy = true;
    if (undo.length > 500) undo = undo.filter(function (u) { return u.n.isConnected; });   // 已經換掉的畫面不用記
    try {
      scopes().forEach(function (r) {
        walk(r, function (n) { var v = n.nodeValue; if (CJK.test(v)) { var t = tr(v); if (t !== v) { undo.push({ n: n, was: v, now: t }); n.nodeValue = t; } } });
      });
    } finally { obs && obs.takeRecords(); busy = false; }
  }
  var obs = (typeof MutationObserver !== 'undefined') ? new MutationObserver(pass) : null;

  W.UIEn = {
    set: function (v) {
      v = !!v;
      if (v === on) { if (v) pass(); return; }
      on = v;
      document.documentElement.classList.toggle('ui-en', on);
      // lang 改 en：不然中文字型會把 ’ “ ” 畫成全形（Earth’ s 中間多一格）
      if (on) { origLang = document.documentElement.lang || 'zh-Hant'; document.documentElement.lang = 'en'; }
      else document.documentElement.lang = origLang;
      if (!obs) { if (!on) restore(); return; }
      if (on) { obs.observe(document.body, { childList: true, subtree: true, characterData: true }); pass(); }
      else { obs.disconnect(); restore(); }
    },
    on: function () { return on; },
    tr: tr,
    // 還看得到的中文（給測試用）：只看目前這一頁和彈窗，不看最上面的站名列
    missing: function () {
      var out = [];
      scopes().forEach(function (r) {
        walk(r, function (n) {
          var el = n.parentElement;
          if (!el || !el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
          if (CJK.test(n.nodeValue) && out.indexOf(n.nodeValue.trim()) < 0) out.push(n.nodeValue.trim());
        });
      });
      return out;
    }
  };
})(window);

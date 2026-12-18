#!/usr/bin/env bash
# 整合第 N 輪三條線（FCE/CAE/CPE）、跑完所有檢查與 browser-smoke、發布並等待線上驗證、寫 plans 與 PROGRESS.md。
# 用法：tools/cambridge-agy-integrate.sh <round> <group:A|B>
# 離開碼：
#   0  = 整合與發布成功
#   42 = 撞到 agy 額度上限
#   43 = agy 登入失效
#   44 = agy 模型無效
#   1  = 其他失敗
set -uo pipefail

N=${1:?round}
G=${2:?group}

CHINESE_DIR="/home/tonychuangtw/TelegramClaude/chinese"
LAN="/home/tonychuangtw/TelegramClaude/LanExamMock"
PLANS_ROOT="/home/tonychuangtw/TelegramClaude/plans"
PLANS_WT="$CHINESE_DIR/.cache/plans-wt"
OUT="$CHINESE_DIR/handoff/lanes"
LOG_PREFIX="$OUT/r$N-integrate"
MODEL="${AGY_MODEL:-claude-opus-5-5-medium}"
CHROME_SHELL="/home/tonychuangtw/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell"

mkdir -p "$OUT"
rm -f "$LOG_PREFIX.quota" "$LOG_PREFIX.fatal"

if [[ -s "$OUT/r$N.ver" ]]; then
  NEXT_VER=$(cat "$OUT/r$N.ver")
else
  PREV_VER=$(git -C "$LAN" show origin/main:js/versions.js | grep -m1 -oE '\bv: *"v[0-9]+"' | grep -oE '[0-9]+')
  if [[ -z "$PREV_VER" ]]; then
    echo "讀不到 LanExamMock origin/main 的 js/versions.js 版號" > "$LOG_PREFIX.err"
    exit 1
  fi
  NEXT_VER=$((PREV_VER + 1))
  echo "$NEXT_VER" > "$OUT/r$N.ver"
fi

# 確保 plans detached worktree 存在且乾淨對齊 origin/main
git -C "$PLANS_ROOT" fetch -q origin || true
if [[ ! -d "$PLANS_WT" ]]; then
  mkdir -p "$CHINESE_DIR/.cache"
  git -C "$PLANS_ROOT" worktree add --detach "$PLANS_WT" origin/main
fi

if [[ "$G" == "A" ]]; then
  GROUP_QA='本輪是 A 組（reading-gap、reading-head、reading-tfng、p1、p2）：
  - 對所有新增 p1、p2 檔一起執行：node tools/showuoe.js <6 個新增 p1/p2 檔>
    檢查所有標「~」的相近題，與舊題或同輪別級同句型／同笑話就換掉；Part 2 功能詞必須 >= 50%（工具不能印 ✗，必須 exit 0）。
  - 對新增 reading-gap 抽查 node tools/showgap.js <檔> <id>，確認每格前後文與代名詞銜接無誤。
  - 對新增 reading-head 確認 options 未遞增；對 reading-tfng 確認 False 有明確否定依據、Not Given 無過度推論。'
  VER_TEMPLATE='{ v: "v'"$NEXT_VER"'", date: "<YYYY-MM-DD>", items: ["Practise with 240 new Use of English questions (Parts 1 and 2), 24 gapped texts (152 gaps), 18 matching-headings sets and 18 True/False/Not Given sets across FCE, CAE and CPE. All 608 questions include explanations."] }'
else
  GROUP_QA='本輪是 B 組（reading-match、listening、reading-mc）：
  - 執行 node tools/showkey.js --scan fce cae cpe（必須 exit 0，① 為 0），並對本輪新增的 listening 與 reading-mc 檔案跑 node tools/showkey.js <檔>，確認 KEY 與 EXP 完全吻合。
  - 檢查 listening 對話／獨白格式與音檔相容性、reading-match 配對唯一性。'
  VER_TEMPLATE='{ v: "v'"$NEXT_VER"'", date: "<YYYY-MM-DD>", items: ["Practise with 12 new multiple-matching sets, 24 listening exercises and 18 multiple-choice reading passages across FCE, CAE and CPE. All 348 questions include explanations."] }'
fi

PROMPT=$(cat <<EOF
你要負責整合並發布 LanExamMock 第 $N 輪（$G 組）擴題，目標版號 v$NEXT_VER。
請嚴格依照以下順序執行每一步，不可跳過任何檢查：

1. 在 $LAN 切換並更新 main：
   git -C $LAN fetch origin
   git -C $LAN checkout main
   git -C $LAN pull --ff-only origin main
   （若上次做到一半已有尚未 push 的合併或修改，先用 git status / git log -n 5 origin/main..HEAD 看清現況再接續，不要重複寫 v$NEXT_VER。）

2. 依序將三個分支一個一個 merge 進 main（禁止 octopus merge）：
   - origin/chinese/r$N-fce（或本機 chinese/r$N-fce）
   - origin/chinese/r$N-cae（或本機 chinese/r$N-cae）
   - origin/chinese/r$N-cpe（或本機 chinese/r$N-cpe）
   若 js/loader.js 的 LEVEL_EXTRA_BANKS 發生衝突，保留雙方所有新增的 bank 檔名。

3. 跨級別與全庫品質檢查（所有檢查在 $LAN 執行）：
   - 讀 docs/authoring-pitfalls.md。
   - 執行 node tools/similar-check.js --new（若已先行 commit 還沒 push，則指定這輪新增的 reading-*/listening-* 檔名），同時比對五級舊題與同輪 FCE/CAE/CPE 彼此情節；若出現撞題或同點子（CHECK / TITLE），打開該篇確認並改寫其中一組。
   - $GROUP_QA
   - 對新文章提到的真人真事、年份、機構細節進行上網查證（或合理化移除無依據的死數字／絕對字眼）。

4. 在 $LAN/js/versions.js 的 APP_VERSIONS 最上方新增一條 v$NEXT_VER（注意 date 用台北今天日期 YYYY-MM-DD；請先用實際題數核對文案數字是否符合，參考格式：
   $VER_TEMPLATE）。

5. 執行 node tools/stamp-banks.js（更新 js/bank-hash.js 與 index.html 的 bank-hash ?v=）。
   同時檢查 $LAN/index.html 裡的 js/versions.js?v= 與 js/loader.js?v=，換成今天台北日期的新版號戳記（例 YYYYMMDDa、YYYYMMDDb，不能與目前相同）。

6. 執行完整測試與瀏覽器煙霧測試（在 $LAN）：
   - node test/test.js（必須 0 failed）
   - git diff --check（必須無空白字元錯誤）
   - CHROME_SHELL=$CHROME_SHELL node test/browser-smoke.mjs（必須全部通過 0 敗；若有失敗必須修到 0 敗才能 push！）

7. 在 $LAN commit 並 push 到 origin main：
   - git add 相關檔案（不要用 git add . 掃入無關檔案）
   - git commit -m "[chinese/gemini] v$NEXT_VER：第 $N 輪 FCE／CAE／CPE 擴題"
   - git push origin main

8. 等待並驗證 GitHub Actions Pages 部署：
   - 執行 gh run list --repo tonychuangtw/LanExamMock --workflow pages.yml -L 1（若 30 秒後還沒觸發，才跑 gh workflow run pages.yml --repo tonychuangtw/LanExamMock；⛔ 絕對不要跑 gh run rerun --failed）。
   - 等該次 workflow run 完成且 conclusion=success。
   - 驗證線上版本：curl -s "https://tonychuangtw.github.io/LanExamMock/js/versions.js?\$(date +%s)" | head -n 5 必須看得到 "v$NEXT_VER"。

9. 更新企劃與維護記錄（⛔ 絕對不要直接改 $PLANS_ROOT，只改專用 worktree $PLANS_WT）：
   - 先同步：git -C $PLANS_WT fetch origin && git -C $PLANS_WT reset --hard origin/main
   - 編輯 $PLANS_WT/chinese/lanexammock.md：
     - 更新 front-matter 的 updated: <台北今天 YYYY-MM-DD> 與 summary:（寫進 v$NEXT_VER 第 $N 輪擴題上線）。
     - 在「## 維護記錄」最上方新增一行：- <YYYY-MM-DD> v$NEXT_VER（第 $N 輪）...（簡明寫出本輪三級題數、測試與 browser-smoke 通過、線上 versions.js 已是 v$NEXT_VER、查證或修正項目）。
   - 執行 python3 build.py --check（在 $PLANS_WT）。
   - git -C $PLANS_WT add chinese/lanexammock.md
   - git -C $PLANS_WT commit -m "[chinese/gemini] LanExamMock v$NEXT_VER（第 $N 輪）" -- chinese/lanexammock.md
   - git -C $PLANS_WT push origin HEAD:main
   - git -C $PLANS_ROOT fetch origin

10. 更新 $CHINESE_DIR/PROGRESS.md（必須在 plans 推上線後才做，否則 pre-commit 的 check-version-docs.sh 會擋）：
    - 只保留頂端唯一一份 7 個表頭欄位（STATUS / OBJECTIVE / NEXT_ACTION / VALIDATION / BLOCKERS / PATHS / UPDATED，底下舊段不可出現這些鍵名）。
    - STATUS 維持 in-progress；OBJECTIVE 保持不含「LanExamMock」字樣（以免觸發舊計時器）。
    - VALIDATION 把開頭改為「LanExamMock v$NEXT_VER（<8碼sha>）：test.js ... passed 0 failed、browser-smoke 全過，線上 versions.js v$NEXT_VER。」（保留後面的 K12Review v156 等文字）。
    - UPDATED 用 \$(TZ=Asia/Taipei date '+%Y-%m-%d %H:%M') 產生，格式「YYYY-MM-DD HH:MM 台北（LanExamMock v$NEXT_VER 第 $N 輪上線）」。
    - 在表頭下方新增一行紀錄「<MM/DD> LanExamMock v$NEXT_VER（第 $N 輪 $G 組）上線：...」。
    - 在 $CHINESE_DIR 執行：git pull --rebase --autostash && git add PROGRESS.md && git commit -m "[chinese/gemini] PROGRESS：LanExamMock v$NEXT_VER（第 $N 輪）" && git push

11. 同步 brain 的 LanExamMock 並清理第 $N 輪 worktree：
    - ssh -o BatchMode=yes -o ConnectTimeout=10 tony@192.168.1.154 'cd ~/TelegramClaude/LanExamMock && git pull --ff-only -q' || true
    - git -C $LAN worktree remove --force /home/tonychuangtw/TelegramClaude/LanExamMock-wt-r$N-fce || true
    - git -C $LAN worktree remove --force /home/tonychuangtw/TelegramClaude/LanExamMock-wt-r$N-cae || true
    - git -C $LAN worktree remove --force /home/tonychuangtw/TelegramClaude/LanExamMock-wt-r$N-cpe || true
    - git -C $LAN worktree prune

完成後請簡要回報 v$NEXT_VER 上線結果、測試數據與查證／修正事項。
EOF
)

CHUNK_OUT=$(mktemp "${LOG_PREFIX}.chunk.out.XXXXXX")
CHUNK_ERR=$(mktemp "${LOG_PREFIX}.chunk.err.XXXXXX")

cd "$LAN" || exit 1
agy --disable-slash-commands --dangerously-skip-permissions --model "$MODEL" -p "$PROMPT" </dev/null > "$CHUNK_OUT" 2> "$CHUNK_ERR"
rc=$?

cat "$CHUNK_OUT" >> "$LOG_PREFIX.out"
cat "$CHUNK_ERR" >> "$LOG_PREFIX.err"
COMBINED=$(cat "$CHUNK_OUT" "$CHUNK_ERR")
rm -f "$CHUNK_OUT" "$CHUNK_ERR"

verify_done() {
  local top_v head_sha orig_sha
  top_v=$(grep -m1 -oE '\bv: *"v[0-9]+"' "$LAN/js/versions.js" | grep -oE 'v[0-9]+')
  [[ "$top_v" == "v$NEXT_VER" ]] || return 1
  git -C "$LAN" fetch -q origin main || true
  head_sha=$(git -C "$LAN" rev-parse HEAD 2>/dev/null)
  orig_sha=$(git -C "$LAN" rev-parse origin/main 2>/dev/null)
  [[ -n "$head_sha" && "$head_sha" == "$orig_sha" ]] || return 1
  local test_out
  test_out=$(node "$LAN/test/test.js" 2>&1) || return 1
  grep -qE '^[0-9]+ passed, 0 failed$' <<< "$test_out" || return 1
  return 0
}

if verify_done; then
  exit 0
fi

if grep -qiE 'RESOURCE_EXHAUSTED|Individual quota reached|quota.{0,40}(exceeded|exhausted)|usage[ _]limit' <<< "$COMBINED"; then
  grep -iE 'RESOURCE_EXHAUSTED|Individual quota reached|quota.{0,40}(exceeded|exhausted)|usage[ _]limit' <<< "$COMBINED" | head -3 > "$LOG_PREFIX.quota"
  exit 42
fi

if grep -qiE 'authentication required|not signed in|invalid_grant' <<< "$COMBINED"; then
  grep -iE 'authentication required|not signed in|invalid_grant' <<< "$COMBINED" | head -3 > "$LOG_PREFIX.fatal"
  exit 43
fi

if grep -qiE 'invalid model selection|not recognized' <<< "$COMBINED"; then
  grep -iE 'invalid model selection|not recognized' <<< "$COMBINED" | head -3 > "$LOG_PREFIX.fatal"
  exit 44
fi

echo "整合驗證未過（rc=$rc），請檢查 $LOG_PREFIX.out 與 $LOG_PREFIX.err" >> "$LOG_PREFIX.err"
exit 1

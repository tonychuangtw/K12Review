#!/usr/bin/env bash
# 劍橋英檢擴題：開一輪三線（FCE／CAE／CPE 各一條），在 brain 用 claude -p opus（訂閱）跑。
# 用法：tools/cambridge-round.sh <輪次> <A|B>
#   A 組：段落填句 8 組＋標題配對 6 組＋True/False/Not Given 6 組＋Part 1／Part 2 克漏字各 40 題
#   B 組：多篇配對 4 組＋聽力 8 組＋閱讀選擇 6 篇
# 每線 worktree ~/TelegramClaude/LanExamMock-wt-r<N>-<級>，分支 chinese/r<N>-<級>（從 origin/main 開）。
# 輸出 ~/TelegramClaude/chinese/handoff/lanes/r<N>-<級>.out；unit 名 r<N>-<級>。
# 重跑同一行：有 .done 或還在跑的線跳過，worktree 已在的線接著做；API 過載由 cambridge-lane.sh 自己等候重試（紀錄 r<N>-<級>.retry.log）。
# ⛔ 不在 runner 跑（會把 brain 的 Claude 登入擠掉，見 chinese CLAUDE.md）。
set -euo pipefail
N=${1:?輪次}; G=${2:?A 或 B}
shift 2
TONY_AUTH=""
while (( $# > 0 )); do
  case "$1" in
    --by-tony)
      TONY_AUTH="${2:-}"
      shift 2
      ;;
    --by-tony=*)
      TONY_AUTH="${1#--by-tony=}"
      shift
      ;;
    *)
      echo "未知參數：$1" >&2
      exit 2
      ;;
  esac
done
if [[ -z "$TONY_AUTH" ]]; then
  echo "⛔ 拒絕自動啟動：依 2026-12-19 Tony 指示，擴題必須等 Tony 明確指示開始才可執行（需傳入 --by-tony \"<依據>\"）。" >&2
  exit 2
fi
[[ $(hostname) == claudebot500 ]] || { echo "只在 brain 跑" >&2; exit 1; }
REPO=$HOME/TelegramClaude/LanExamMock
OUT=$HOME/TelegramClaude/chinese/handoff/lanes; mkdir -p "$OUT"
git -C "$REPO" fetch -q origin
next() { # 該級該題型最新號碼 +1
  local n; n=$(git -C "$REPO" ls-tree --name-only origin/main "js/levels/$1/banks/" | sed -nE "s#.*/$2-w([0-9]+)\.js#\1#p" | sort -n | tail -1)
  echo $(( ${n:-0} + 1 ))
}
for L in fce cae cpe; do
  UL=${L^^}; case $L in fce) LV=B2;; cae) LV=C1;; cpe) LV=C2;; esac
  WT=$HOME/TelegramClaude/LanExamMock-wt-r$N-$L
  [[ -e $OUT/r$N-$L.done ]] && { echo "r$N-$L 已做完，跳過"; continue; }
  systemctl --user is-active -q "r$N-$L" && { echo "r$N-$L 還在跑，跳過"; continue; }
  MODE=fresh; [[ -d $WT ]] && MODE=resume
  [[ -d $WT ]] || git -C "$REPO" worktree add -q -b "chinese/r$N-$L" "$WT" origin/main
  if [[ $G == A ]]; then
    TASK="1. 段落填句 js/levels/$L/banks/reading-gap-w$(next $L reading-gap).js：8 組（格數照該級既有檔），每組用 tools/showgap.js 還原全文讀一遍。
2. 段落標題配對 js/levels/$L/banks/reading-head-w$(next $L reading-head).js：6 組。
3. True/False/Not Given js/levels/$L/banks/reading-tfng-w$(next $L reading-tfng).js：6 組。
4. Use of English Part 1 js/levels/$L/banks/p1-w$(next $L p1).js 與 Part 2 js/levels/$L/banks/p2-w$(next $L p2).js：各 40 題（Part 2 每格只能有一個正解字，把答案填回整句讀一遍）；兩檔 commit 前跑 node tools/showuoe.js <檔>，標「~」的逐筆讀，跟舊題同句型或同笑話就換；Part 2 至少一半的格子考功能詞，工具印 ✗ 就要改到過。"
  else
    TASK="1. 多篇配對 js/levels/$L/banks/reading-match-w$(next $L reading-match).js：4 組。
2. 聽力 js/levels/$L/banks/listening-w$(next $L listening).js：8 組（獨白、對話各 4 組，格式照該級最新聽力檔）。
3. 閱讀選擇 js/levels/$L/banks/reading-mc-w$(next $L reading-mc).js：6 篇。"
  fi
  cat > "$OUT/r$N-$L.txt" <<EOF
你是劍橋英檢擴題第 $N 輪的 $UL 線（程度 $LV）。工作目錄：$WT（分支 chinese/r$N-$L）。

先完整讀 docs/expansion-brief.md 與 docs/authoring-pitfalls.md，照裡面所有規則做（逐題手寫原創、每個主題動筆前先跑 node tools/topic-check.js "主題詞" "同義詞" 查重（含同輪其他線），有 CLASH 就換、每個閱讀／聽力檔寫完 commit 前跑 node tools/similar-check.js <檔>，CHECK 逐筆看、同一個點子就整組換、真人真事與年份逐項上網查證（查不到就刪掉該細節，最後回報列出查了哪些）、解析引句從原文複製、答案位置打散（草稿把正解寫在選項第一個，由腳本搬位置並寫 answer，不手打索引）、聽力與閱讀選擇 commit 前跑 node tools/showkey.js <檔> 逐題確認 KEY 就是解析支持的選項、登記 js/loader.js、每檔跑 node test/test.js 0 failed 與 git diff --check、commit 後 git push -u origin chinese/r$N-$L、LANE-PROGRESS.md）。

本線只做 $UL 這一級：
$TASK
格式、長度、解析寫法照同題型最新的既有檔。一個題型一個 commit，全部題型連續做完，不要做完一個就收工。不要動 js/versions.js、index.html，不要 merge main、不要部署、不要發 Telegram、不要開子代理。暫存檔與小腳本檔名一律帶 r$N-$L（例 /tmp/r$N-$L-xxx），三線同時跑，共用檔名會互相蓋掉。
最後回報：每題型幾組幾題、commit 清單、可疑或沒做完的地方，照實講。
EOF
  env -u TMUX systemd-run --user --unit="r$N-$L" --collect -p WorkingDirectory="$WT" \
    --setenv=HOME="$HOME" --setenv=PATH="$PATH" --setenv=CLAUDE_CREDIT=off \
    --setenv=TELEGRAM_STATE_DIR="$HOME/.claude/telegram-nobot" \
    "$HOME/TelegramClaude/chinese/tools/cambridge-lane.sh" "$OUT/r$N-$L" "$MODE"
done
echo "第 $N 輪 $G 組已啟動：systemctl --user status r$N-fce r$N-cae r$N-cpe"

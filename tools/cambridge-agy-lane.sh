#!/usr/bin/env bash
# 跑一條劍橋擴題線（使用 runner 的 agy Claude Opus 5.5 Medium）。
# 用法：tools/cambridge-agy-lane.sh <round> <group:A|B> <level:fce|cae|cpe> <out_prefix> <expected_files_csv>
# 離開碼：
#   0  = 本線全部檔案完成、登記 js/loader.js、test.js 通過且已 commit + push，並建 <out_prefix>.done
#   42 = 撞到 agy 額度上限（寫原因到 <out_prefix>.quota）
#   43 = agy 登入失效（寫原因到 <out_prefix>.fatal）
#   44 = agy 模型名稱無效（寫原因到 <out_prefix>.fatal）
#   1  = 其他失敗或重試耗盡
set -uo pipefail

N=${1:?round}
G=${2:?group}
L=${3:?level}
P=${4:?out_prefix}
EXPECTED_CSV=${5:?expected_files_csv}

CHINESE_DIR="/home/tonychuangtw/TelegramClaude/chinese"
WT="/home/tonychuangtw/TelegramClaude/LanExamMock-wt-r$N-$L"
STOP_FILE="$CHINESE_DIR/handoff/agy-expand.stop"
MODEL="${AGY_MODEL:-claude-opus-5-5-medium}"
read -ra WAITS <<< "${LANE_WAITS:-120 240 420 600}"

if [[ ! -d "$WT" ]]; then
  echo "找不到 worktree: $WT" > "$P.fatal"
  exit 1
fi
if [[ ! -f "$P.txt" ]]; then
  echo "找不到任務檔: $P.txt" > "$P.fatal"
  exit 1
fi

cd "$WT" || exit 1
rm -f "$P.quota" "$P.fatal"

IFS=',' read -ra EXPECTED_FILES <<< "$EXPECTED_CSV"

lane_complete() {
  local f base dirty ahead
  for f in "${EXPECTED_FILES[@]}"; do
    [[ -n "$f" ]] || continue
    [[ -f "$WT/$f" ]] || return 1
    base=$(basename "$f")
    grep -qF "\"$base\"" "$WT/js/loader.js" || return 1
  done
  dirty=$(git -C "$WT" status --porcelain | grep -v '^?? LANE-PROGRESS\.md$' || true)
  [[ -z "$dirty" ]] || return 1
  ahead=$(git -C "$WT" rev-list --count origin/main..HEAD 2>/dev/null || echo 0)
  [[ "$ahead" -ge 1 ]] || return 1
  local test_out other_fails
  test_out=$(node "$WT/test/test.js" 2>&1) || true
  other_fails=$(grep '^FAIL:' <<< "$test_out" | grep -vFx 'FAIL: js/bank-hash.js is up to date (run: node tools/stamp-banks.js)' || true)
  [[ -z "$other_fails" ]] || return 1
  grep -qE '^[0-9]+ passed, [0-9]+ failed$' <<< "$test_out" || return 1
  return 0
}

missing_summary() {
  local f base miss=()
  for f in "${EXPECTED_FILES[@]}"; do
    [[ -n "$f" ]] || continue
    if [[ ! -f "$WT/$f" ]]; then
      miss+=("缺少 $f")
    else
      base=$(basename "$f")
      if ! grep -qF "\"$base\"" "$WT/js/loader.js"; then
        miss+=("$base 未登記 js/loader.js")
      fi
    fi
  done
  local dirty
  dirty=$(git -C "$WT" status --porcelain | grep -v '^?? LANE-PROGRESS\.md$' || true)
  [[ -n "$dirty" ]] && miss+=("尚有未 commit 變更")
  printf '%s；' "${miss[@]}"
}

sleep_check_stop() {
  local secs=$1 elapsed=0
  while (( elapsed < secs )); do
    [[ -e "$STOP_FILE" ]] && return 1
    sleep 5
    elapsed=$((elapsed + 5))
  done
  [[ ! -e "$STOP_FILE" ]]
}

if lane_complete; then
  git -C "$WT" push -u origin "chinese/r$N-$L" >> "$P.out" 2>> "$P.err" || true
  touch "$P.done"
  exit 0
fi

MODE="fresh"
ahead=$(git -C "$WT" rev-list --count origin/main..HEAD 2>/dev/null || echo 0)
dirty_cnt=$(git -C "$WT" status --porcelain | wc -l)
if (( ahead > 0 || dirty_cnt > 0 )); then
  MODE="resume"
fi

transient_try=0
resume_try=0
MAX_RESUMES=4

while :; do
  [[ -e "$STOP_FILE" ]] && { echo "偵測到停止檔 $STOP_FILE" >> "$P.err"; exit 1; }

  if [[ "$MODE" == "fresh" ]]; then
    PROMPT=$(cat "$P.txt")
  else
    MISS=$(missing_summary)
    PROMPT=$(cat <<EOF
上次工作未完全結束，請繼續完成第 $N 輪（$G 組）${L^^} 線（工作目錄 $WT，分支 chinese/r$N-$L）。
請先檢查 LANE-PROGRESS.md、git status、git log -n 5 origin/main..HEAD。
目前檢查結果：${MISS:-請確認 test/test.js 與 git push 狀態}。
不要重做已經 commit 且通過檢查的題庫檔；請補齊尚未完成或尚未通過檢查的檔案、登記 js/loader.js、跑完所有必要檢查（topic-check.js、similar-check.js、showgap/showuoe/showkey、史實查證、node test/test.js（除 "FAIL: js/bank-hash.js is up to date (run: node tools/stamp-banks.js)" 一條外不得有任何 FAIL）、git diff --check），以 [chinese/gemini] 開頭 commit 並 git push -u origin chinese/r$N-$L，最後更新 LANE-PROGRESS.md。
原始任務要求如下：
$(cat "$P.txt")
EOF
)
  fi

  CHUNK_OUT=$(mktemp "${P}.chunk.out.XXXXXX")
  CHUNK_ERR=$(mktemp "${P}.chunk.err.XXXXXX")

  agy --disable-slash-commands --dangerously-skip-permissions --model "$MODEL" -p "$PROMPT" </dev/null > "$CHUNK_OUT" 2> "$CHUNK_ERR"
  rc=$?

  cat "$CHUNK_OUT" >> "$P.out"
  cat "$CHUNK_ERR" >> "$P.err"
  COMBINED=$(cat "$CHUNK_OUT" "$CHUNK_ERR")
  rm -f "$CHUNK_OUT" "$CHUNK_ERR"

  if lane_complete; then
    if git -C "$WT" push -u origin "chinese/r$N-$L" >> "$P.out" 2>> "$P.err"; then
      touch "$P.done"
      exit 0
    fi
    echo "$(TZ=Asia/Taipei date '+%m/%d %H:%M') git push 失敗" >> "$P.err"
    exit 1
  fi

  if grep -qiE 'RESOURCE_EXHAUSTED|Individual quota reached|quota.{0,40}(exceeded|exhausted)|usage[ _]limit' <<< "$COMBINED"; then
    grep -iE 'RESOURCE_EXHAUSTED|Individual quota reached|quota.{0,40}(exceeded|exhausted)|usage[ _]limit' <<< "$COMBINED" | head -3 > "$P.quota"
    exit 42
  fi

  if grep -qiE 'authentication required|not signed in|invalid_grant' <<< "$COMBINED"; then
    grep -iE 'authentication required|not signed in|invalid_grant' <<< "$COMBINED" | head -3 > "$P.fatal"
    exit 43
  fi

  if grep -qiE 'invalid model selection|not recognized' <<< "$COMBINED"; then
    grep -iE 'invalid model selection|not recognized' <<< "$COMBINED" | head -3 > "$P.fatal"
    exit 44
  fi

  if (( rc != 0 )) && grep -qiE '(\b50[234]\b|\b529\b|UNAVAILABLE|Eligibility check failed|overloaded|timed? ?out|connection|network|ECONNRESET|socket hang up|EAI_AGAIN)' <<< "$COMBINED"; then
    if (( transient_try >= ${#WAITS[@]} )); then
      echo "$(TZ=Asia/Taipei date '+%m/%d %H:%M') 暫時性錯誤重試耗盡（${transient_try} 次）" >> "$P.err"
      exit 1
    fi
    wait_s=${WAITS[transient_try]}
    transient_try=$((transient_try + 1))
    echo "$(TZ=Asia/Taipei date '+%m/%d %H:%M') 遇暫時性錯誤 rc=$rc，等 ${wait_s}s 後第 ${transient_try} 次重試" >> "$P.err"
    sleep_check_stop "$wait_s" || { echo "等待重試期間偵測到停止檔" >> "$P.err"; exit 1; }
    MODE="resume"
    continue
  fi

  if (( resume_try < MAX_RESUMES )); then
    resume_try=$((resume_try + 1))
    echo "$(TZ=Asia/Taipei date '+%m/%d %H:%M') agy 結束（rc=$rc）但檢查未通過，接續第 ${resume_try}/${MAX_RESUMES} 次：$(missing_summary)" >> "$P.err"
    MODE="resume"
    continue
  fi

  echo "$(TZ=Asia/Taipei date '+%m/%d %H:%M') 接續次數耗盡（rc=$rc），未完成項目：$(missing_summary)" >> "$P.err"
  exit 1
done

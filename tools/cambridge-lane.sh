#!/usr/bin/env bash
# 跑一條出題線（由 cambridge-round.sh 以 systemd-run 叫，工作目錄＝該線 worktree）。
# 用法：cambridge-lane.sh <輸出前綴> [resume]   讀 <前綴>.txt，寫 <前綴>.out／.err，做完建 <前綴>.done
# API 過載／5xx／斷線：等 3、5、10、15 分…再用 --continue 接同一段對話，最多重試 8 次。
# 額度、登入等其他錯誤不重試，直接失敗。測試：tools/test-cambridge-lane.sh（0 token）
set -uo pipefail
P=${1:?輸出前綴}; MODE=${2:-fresh}
read -ra WAITS <<< "${LANE_WAITS:-180 300 600 900 900 900 900 900}"
RESUME='上次因 API 錯誤或中斷停住。先看 LANE-PROGRESS.md、git status、git log origin/main..HEAD，已 commit 的不重做，沒 commit 的先檢查再接著做，照原本任務做到全部完成並照原格式回報。'
try=0
while :; do
  if [[ $MODE == resume ]]; then
    printf '%s\n' "$RESUME" | claude -p --continue --model opus --dangerously-skip-permissions > "$P.out" 2> "$P.err"; rc=$?
    if (( rc )) && grep -qi 'no conversation found' "$P.out" "$P.err"; then
      { printf '%s\n\n' "$RESUME"; cat "$P.txt"; } | claude -p --model opus --dangerously-skip-permissions > "$P.out" 2> "$P.err"; rc=$?
    fi
  else
    claude -p --model opus --dangerously-skip-permissions < "$P.txt" > "$P.out" 2> "$P.err"; rc=$?
  fi
  err=$(cat "$P.out" "$P.err" | grep -E '^API Error' | tail -1)
  if (( rc == 0 )) && [[ -z $err ]]; then touch "$P.done"; exit 0; fi
  if ! grep -qiE '^API Error.*(\b5[0-9][0-9]\b|overloaded|connection|timed? ?out|socket|network)' <<< "$err" || (( try >= ${#WAITS[@]} )); then
    echo "$(TZ=Asia/Taipei date '+%m/%d %H:%M') 停止 rc=$rc 已重試 $try 次：${err:-非 API 錯誤}" >> "$P.retry.log"; exit 1
  fi
  echo "$(TZ=Asia/Taipei date '+%m/%d %H:%M') 等 ${WAITS[try]} 秒重試（第 $((try+1)) 次）：$err" >> "$P.retry.log"
  sleep "${WAITS[try]}"; try=$((try+1)); MODE=resume
done

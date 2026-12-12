#!/bin/bash
# pre-commit：PROGRESS.md 有改到時，UPDATED 的台北時間要跟現在差 30 分鐘內（夜檢 12/11：一天手動更正兩次）。
# 安裝（本機，不進共用 check-handoff）：ln -sf ../../tools/check-progress-updated.sh "$(git rev-parse --git-common-dir)/hooks/pre-commit"
git diff --cached --name-only | grep -qx 'PROGRESS.md' || exit 0
line=$(git show :PROGRESS.md | grep -m1 '^UPDATED:')
ts=$(echo "$line" | grep -oE '20[0-9]{2}-[0-9]{2}-[0-9]{2} [0-9]{1,2}:[0-9]{2}')
now=$(TZ=Asia/Taipei date '+%Y-%m-%d %H:%M')
if [ -z "$ts" ]; then
  echo "❌ PROGRESS.md 的 UPDATED 沒有「YYYY-MM-DD HH:MM 台北」時間。改成：UPDATED: $now 台北（…）" >&2; exit 1
fi
d=$(( $(TZ=Asia/Taipei date -d "$now" +%s) - $(TZ=Asia/Taipei date -d "$ts" +%s) ))
if [ ${d#-} -gt 1800 ]; then
  echo "❌ PROGRESS.md 的 UPDATED 寫 $ts，現在台北是 $now（差 $((d/60)) 分鐘）。" >&2
  echo "   用 TZ=Asia/Taipei date '+%Y-%m-%d %H:%M' 產生，改成：UPDATED: $now 台北（…）" >&2
  exit 1
fi

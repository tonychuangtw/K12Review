#!/bin/bash
# pre-commit：PROGRESS.md 有改到時，UPDATED 的台北時間要跟現在差 30 分鐘內（夜檢 12/11：一天手動更正兩次）。
# 安裝（本機，不進共用 check-handoff）：ln -sf ../../tools/check-progress-updated.sh "$(git rev-parse --git-common-dir)/hooks/pre-commit"
git diff --cached --name-only | grep -qx 'PROGRESS.md' || exit 0
# 夜檢 12/12：一次取代把底下 11 段舊紀錄的 BLOCKERS／UPDATED 全覆寫成同一天。表頭欄位只准頂端一份，舊段要加 PREV- 前綴。
for k in STATUS OBJECTIVE NEXT_ACTION VALIDATION BLOCKERS PATHS UPDATED; do
  n=$(git show :PROGRESS.md | grep -c "^$k:")
  if [ "$n" -gt 1 ]; then
    echo "❌ PROGRESS.md 有 $n 行「$k:」。只有頂端表頭能用 $k:，底下舊段改成 PREV-$k:（別用全檔取代改表頭）。" >&2; exit 1
  fi
done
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
# 夜檢 12/15：案子頁停在 v148、PATHS 停在 v153 都沒人發現。兩站最新版號要同時出現在案子頁和 PROGRESS 表頭（前 8 行）。
"$(dirname "$(readlink -f "$0")")/check-version-docs.sh"

#!/bin/bash
# 最新版號有沒有寫進案子頁與 PROGRESS 表頭（純腳本，夜檢 12/15）。PROGRESS.md 要 commit 時由 check-progress-updated.sh 叫；也可單跑。
# 順序：先更新 plans 案子頁 → 再 commit PROGRESS。某個 repo 不在這台就跳過那一項。
cd "$(dirname "$(readlink -f "$0")")/.." || exit 1
PLANS="${PLANS_DIR:-$HOME/TelegramClaude/plans}"; LAN="${LAN_DIR:-$HOME/TelegramClaude/LanExamMock}"
head8=$(git show :PROGRESS.md 2>/dev/null | head -8); bad=0
check() {   # <站名> <versions.js> <案子頁>
  [ -f "$2" ] || return 0
  local v; v=$(grep -m1 -oE '\bv: *"v[0-9]+"' "$2" | grep -oE 'v[0-9]+')
  [ -n "$v" ] || { echo "❌ 讀不到 $2 的最新版號" >&2; bad=1; return; }
  # plans 的 clone 是各線共用、常有別線沒 commit 的檔而 pull 不動，所以檔案和已抓到的 origin/main 有一份寫到就算
  if [ -f "$PLANS/$3" ] && ! { cat "$PLANS/$3"; git -C "$PLANS" show "origin/main:$3" 2>/dev/null; } | grep -E "(^|[^A-Za-z0-9])$v([^0-9]|\$)" >/dev/null; then
    echo "❌ $1 最新是 $v，案子頁 plans/$3 沒寫到。在維護記錄補一行、push 再 commit。" >&2; bad=1
  fi
  if ! grep -qE "$1 $v([^0-9]|\$)" <<<"$head8"; then
    echo "❌ $1 最新是 $v，PROGRESS.md 表頭沒有「$1 $v」。更新 VALIDATION 或 PATHS 那行。" >&2; bad=1
  fi
}
check K12Review js/versions.js chinese/k12review.md
check LanExamMock "$LAN/js/versions.js" chinese/lanexammock.md
exit $bad

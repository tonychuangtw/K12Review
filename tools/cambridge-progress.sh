#!/usr/bin/env bash
# Report confirmed work on the active Cambridge expansion branch to the chinese line.
set -euo pipefail
line_dir="$HOME/TelegramClaude/chinese"
repo="$HOME/TelegramClaude/LanExamMock"
state_dir="${XDG_STATE_HOME:-$HOME/.local/state}/chinese-cambridge"
scripts="$HOME/TelegramClaude/claude-shared/machines/claudebot500/tg-sessions"
branch=chinese/reading-20261126
mkdir -p "$state_dir"
exec 9>"$state_dir/lock"
flock -n 9 || exit 0
grep -qx 'STATUS: in-progress' <(head -1 "$line_dir/PROGRESS.md") || exit 0
grep -q '^OBJECTIVE: .*LanExamMock' "$line_dir/PROGRESS.md" || exit 0
git -C "$repo" fetch -q origin "$branch"
tip=$(git -C "$repo" rev-parse "origin/$branch")
summary=$(git -C "$repo" show -s --format=%s "$tip")
stamp=$(TZ=Asia/Taipei git -C "$repo" show -s --format=%cd --date=format-local:'%m/%d %H:%M' "$tip")
old=$(cat "$state_dir/last" 2>/dev/null || true)
if [[ "$old" != "$tip" ]]; then
  msg="英檢題庫進度：最近已推送 $stamp，${summary#*] }（${tip:0:7}）。"
else
  msg="英檢題庫進度：本次檢查沒有新增提交。上次已推送 $stamp，${summary#*] }（${tip:0:7}）。"
fi
if grep -q '^OBJECTIVE: .*K12 小五、國二' "$line_dir/PROGRESS.md"; then
  counts=$(cd "$line_dir" && node - <<'JS'
global.window = {};
require('./js/data/counts.js');
const subjects = ['chinese', 'english', 'math', 'science', 'social'];
function countsFor(grade) {
  return subjects.map(key => {
    const record = window.APP_COUNTS[key];
    return record.grades[grade]['全'] + record.noGrade['全'];
  }).join('／');
}
console.log('K12 工作分支題數（國英數自社）：小五 ' + countsFor(5) + '，國二 ' + countsFor(8) + '。');
JS
)
  msg+=$'\n'"$counts"
fi
bash "$scripts/tg-send.sh" chinese <<< "$msg"
echo "$tip" > "$state_dir/last"

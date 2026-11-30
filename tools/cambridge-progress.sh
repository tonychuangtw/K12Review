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
  msg="英檢擴題進度：最近已推送 $stamp，${summary#*] }（${tip:0:7}）。"
else
  msg="英檢擴題進度：本次檢查沒有新增提交。上次已推送 $stamp，${summary#*] }（${tip:0:7}）。"
fi
bash "$scripts/tg-send.sh" chinese <<< "$msg"
echo "$tip" > "$state_dir/last"
# Allow one ordinary, same-line wake per stalled commit. A stopped or exhausted
# worker must not accumulate a queue of repeated wake requests.
if [[ "$old" == "$tip" && "$(cat "$state_dir/woken" 2>/dev/null || true)" != "$tip" ]]; then
  ssh -o BatchMode=yes -o ConnectTimeout=8 tony@192.168.1.154 'test "$(cat ~/.claude/channels/telegram-chinese/engine)" = codex-neutral && bash ~/TelegramClaude/claude-shared/machines/claudebot500/tg-sessions/tg-wake-line.sh chinese'
  echo "$tip" > "$state_dir/woken"
fi

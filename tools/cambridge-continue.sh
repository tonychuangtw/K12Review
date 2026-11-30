#!/usr/bin/env bash
# The chinese dispatcher admits an ordinary wake only if its queue is empty.
set -euo pipefail
line_dir="$HOME/TelegramClaude/chinese"
head -1 "$line_dir/PROGRESS.md" | grep -qx 'STATUS: in-progress' || exit 0
grep -q '^OBJECTIVE: .*LanExamMock' "$line_dir/PROGRESS.md" || exit 0
ssh -o BatchMode=yes -o ConnectTimeout=8 tony@192.168.1.154 'bash -s' <<'REMOTE'
set -euo pipefail
channel="$HOME/.claude/channels/telegram-chinese"
[[ $(cat "$channel/engine") == codex-neutral ]] || exit 0
systemctl --user is-active --quiet tg-neutral@chinese || exit 0
if [[ -s "$channel/neutral/quota-until" ]]; then
  quota_until=$(cat "$channel/neutral/quota-until")
  if [[ "$quota_until" =~ ^[0-9]+$ ]] && (( quota_until >= $(date -r "$channel/neutral/codex-since" +%s) * 1000 && quota_until > $(date +%s) * 1000 )); then exit 0; fi
fi
python3 - "$channel/neutral" <<'PY' || exit $?
import json, pathlib, sys
root = pathlib.Path(sys.argv[1])
for path in (root / 'jobs').glob('*.json'):
    if json.loads(path.read_text()).get('state') in ('queued','running'):
        print('busy')
        sys.exit(10)
if any((root / 'inject').glob('*.json')):
    print('pending')
    sys.exit(10)
PY
bash "$HOME/TelegramClaude/claude-shared/machines/claudebot500/tg-sessions/tg-wake-line.sh" chinese
REMOTE

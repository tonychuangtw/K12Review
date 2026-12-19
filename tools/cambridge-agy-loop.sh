#!/usr/bin/env bash
# 劍橋英檢擴題主循環：用 runner 的 agy（Claude Opus 5.5 Medium）一輪接一輪擴充 FCE／CAE／CPE，直到週額度用完。
# 由 systemd-run --user --unit=chinese-agy-expand 啟動，確保不受 60 分鐘對話逾時限制。
set -uo pipefail

# 依 2026-12-19 11:49 Tony 指示：擴題一律等 Tony 當次明確指示才開始，不可自動啟動。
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

CHINESE_DIR="/home/tonychuangtw/TelegramClaude/chinese"
LAN="/home/tonychuangtw/TelegramClaude/LanExamMock"
HANDOFF="$CHINESE_DIR/handoff"
OUT="$HANDOFF/lanes"
STATE_FILE="$HANDOFF/agy-expand.state"
LOCK_FILE="$HANDOFF/agy-expand.lock"
STOP_FILE="$HANDOFF/agy-expand.stop"
TG_SEND="$HOME/TelegramClaude/claude-shared/machines/claudebot500/tg-sessions/tg-send.sh"
LANE_SCRIPT="$CHINESE_DIR/tools/cambridge-agy-lane.sh"
INT_SCRIPT="$CHINESE_DIR/tools/cambridge-agy-integrate.sh"

mkdir -p "$OUT"
exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  echo "已有另一支 cambridge-agy-loop.sh 在執行，離開。"
  exit 0
fi

cleanup() {
  trap - EXIT TERM INT
  local p
  for p in $(jobs -pr); do
    kill "$p" 2>/dev/null || true
  done
}
trap cleanup EXIT
trap 'cleanup; exit 143' TERM
trap 'cleanup; exit 130' INT

send_tg() {
  bash "$TG_SEND" chinese >/dev/null 2>&1 || true
}

# 解析 agy usage 中「Claude and GPT models」的剩餘額度與重置時間
parse_agy_quota() {
  local raw parsed
  raw=$(agy usage </dev/null 2>&1 || true)
  parsed=$(python3 - "$raw" <<'PY'
import re, sys

raw = re.sub(r'\x1b\[[0-9;]*[A-Za-z]', '', sys.argv[1])
raw = raw.replace('\r', '\n')
w_rem, f_rem = -1, -1
w_rst, f_rst = "", ""

for line in raw.splitlines():
    s = line.strip()
    if not s or not re.search(r'claude.*gpt', s, re.I):
        continue
    m_pct = re.search(r'(\d+)%', s)
    if not m_pct:
        continue
    pct = int(m_pct.group(1))
    m_ts = re.search(r'(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z|\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}\s+UTC)', s)
    ts = m_ts.group(1) if m_ts else ""
    if re.search(r'weekly', s, re.I):
        w_rem = pct
        w_rst = ts
    elif re.search(r'five\s*hour|5\s*hour', s, re.I):
        f_rem = pct
        f_rst = ts

print(f"WEEKLY_REM={w_rem}")
print(f"FIVEH_REM={f_rem}")
print(f"WEEKLY_RESET_UTC={w_rst!r}")
print(f"FIVEH_RESET_UTC={f_rst!r}")
PY
)
  eval "$parsed"
}

save_state() {
  cat > "$STATE_FILE.tmp" <<EOF
ROUND=$ROUND
GROUP=$GROUP
ROUNDS_DONE=$ROUNDS_DONE
EOF
  mv -f "$STATE_FILE.tmp" "$STATE_FILE"
}

pause_progress_md() {
  local note="$1"
  local now_tpe
  now_tpe=$(TZ=Asia/Taipei date '+%Y-%m-%d %H:%M')
  python3 - "$CHINESE_DIR/PROGRESS.md" "$now_tpe" "$note" <<'PY'
import pathlib, re, sys
p = pathlib.Path(sys.argv[1])
now_tpe, note = sys.argv[2], sys.argv[3]
lines = p.read_text(encoding='utf-8').splitlines()
out = []
done_keys = set()
for i, ln in enumerate(lines):
    if i < 12:
        if ln.startswith('STATUS:') and 'STATUS' not in done_keys:
            out.append('STATUS: paused'); done_keys.add('STATUS'); continue
        if ln.startswith('OBJECTIVE:') and 'OBJECTIVE' not in done_keys:
            if '；' in ln:
                tail = ln.split('；', 1)[1]
                out.append(f'OBJECTIVE: {note}；{tail}')
            else:
                out.append(f'OBJECTIVE: {note}')
            done_keys.add('OBJECTIVE'); continue
        if ln.startswith('UPDATED:') and 'UPDATED' not in done_keys:
            out.append(f'UPDATED: {now_tpe} 台北（{note}）'); done_keys.add('UPDATED'); continue
    out.append(ln)
p.write_text('\n'.join(out) + '\n', encoding='utf-8')
PY
  git -C "$CHINESE_DIR" pull --rebase --autostash >/dev/null 2>&1 || true
  git -C "$CHINESE_DIR" add PROGRESS.md
  git -C "$CHINESE_DIR" commit -m "[chinese/gemini] PROGRESS：$note" >/dev/null 2>&1 || true
  git -C "$CHINESE_DIR" push >/dev/null 2>&1 || true
}

wait_for_5h_reset() {
  local target_epoch now_epoch wait_secs tpe_str
  now_epoch=$(date -u +%s)
  wait_secs=1800
  tpe_str="約 30 分鐘後"
  if [[ -n "${FIVEH_RESET_UTC:-}" ]]; then
    if target_epoch=$(date -u -d "$FIVEH_RESET_UTC" +%s 2>/dev/null); then
      wait_secs=$(( target_epoch - now_epoch + 120 ))
      (( wait_secs < 600 )) && wait_secs=600
      (( wait_secs > 20000 )) && wait_secs=20000
      tpe_str=$(TZ=Asia/Taipei date -d "$FIVEH_RESET_UTC" '+%m/%d %H:%M' 2>/dev/null || echo "$FIVEH_RESET_UTC")
    fi
  fi
  send_tg <<MSG
英檢擴題進度：agy 的 Claude/GPT 5 小時額度暫時用完（週額度尚餘 ${WEEKLY_REM}%），預計台北 ${tpe_str} 重置後自動繼續第 ${ROUND} 輪 ${GROUP} 組。
MSG
  local elapsed=0
  while (( elapsed < wait_secs )); do
    if [[ -e "$STOP_FILE" ]]; then
      return 1
    fi
    sleep 60
    elapsed=$((elapsed + 60))
  done
  parse_agy_quota
  return 0
}

next_wave() {
  local n
  n=$(git -C "$LAN" ls-tree --name-only origin/main "js/levels/$1/banks/" | sed -nE "s#.*/$2-w([0-9]+)\.js#\1#p" | sort -n | tail -1)
  echo $(( ${n:-0} + 1 ))
}

if [[ -f "$STATE_FILE" ]]; then
  # shellcheck disable=SC1090
  source "$STATE_FILE"
else
  ROUND=88
  GROUP=A
  ROUNDS_DONE=0
  save_state
fi

while :; do
  if [[ -e "$STOP_FILE" ]]; then
    pause_progress_md "agy Claude 擴題收到停止指令（第 $ROUND 輪停下，已完成 $ROUNDS_DONE 整輪）"
    send_tg <<MSG
已依指示停止英檢擴題（停在第 ${ROUND} 輪 ${GROUP} 組前，本次共完成 ${ROUNDS_DONE} 輪）。
MSG
    exit 0
  fi

  parse_agy_quota
  if [[ "${WEEKLY_REM:- -1}" == "0" ]]; then
    pause_progress_md "agy Claude 週額度已用完（第 $ROUND 輪停下，已完成 $ROUNDS_DONE 整輪）"
    send_tg <<MSG
agy 的 Claude/GPT 週額度已用完（剩 0%），劍橋英檢擴題自動結束，本次共完成 ${ROUNDS_DONE} 輪，目前已停在第 ${ROUND} 輪之前。
MSG
    exit 0
  fi

  if [[ "${FIVEH_REM:- -1}" == "0" ]] && (( WEEKLY_REM > 0 )); then
    wait_for_5h_reset || continue
    continue
  fi

  git -C "$LAN" fetch -q origin

  declare -A LANE_FILES=()
  for L in fce cae cpe; do
    UL=${L^^}
    case "$L" in fce) LV=B2;; cae) LV=C1;; cpe) LV=C2;; esac
    WT="/home/tonychuangtw/TelegramClaude/LanExamMock-wt-r$ROUND-$L"
    if [[ ! -d "$WT" ]]; then
      git -C "$LAN" worktree add -q -B "chinese/r$ROUND-$L" "$WT" origin/main
    fi

    EXPECTED_CSV=""
    if [[ -s "$OUT/r$ROUND-$L.files" ]]; then
      raw_csv=$(cat "$OUT/r$ROUND-$L.files")
      IFS=',' read -ra EF_RAW <<< "$raw_csv"
      KEPT=()
      for f in "${EF_RAW[@]}"; do
        [[ -n "$f" ]] || continue
        if ! git -C "$LAN" cat-file -e "origin/main:$f" 2>/dev/null; then
          KEPT+=("$f")
        fi
      done
      if (( ${#KEPT[@]} == ${#EF_RAW[@]} && ${#KEPT[@]} > 0 )); then
        EXPECTED_CSV="$raw_csv"
        EF=("${KEPT[@]}")
        if [[ "$GROUP" == "A" ]]; then
          TASK="1. 段落填句 ${EF[0]}：8 組（格數照該級既有檔），每組用 tools/showgap.js 還原全文讀一遍。
2. 段落標題配對 ${EF[1]}：6 組。
3. True/False/Not Given ${EF[2]}：6 組。
4. Use of English Part 1 ${EF[3]} 與 Part 2 ${EF[4]}：各 40 題（Part 2 每格只能有一個正解字，把答案填回整句讀一遍）；兩檔 commit 前跑 node tools/showuoe.js <檔>，標「~」的逐筆讀，跟舊題同句型或同笑話就換；Part 2 至少一半的格子考功能詞，工具印 ✗ 就要改到過。"
        else
          TASK="1. 多篇配對 ${EF[0]}：4 組。
2. 聽力 ${EF[1]}：8 組（獨白、對話各 4 組，格式照該級最新聽力檔）。
3. 閱讀選擇 ${EF[2]}：6 篇。"
        fi
      fi
    fi
    if [[ -z "$EXPECTED_CSV" ]]; then
      if [[ "$GROUP" == "A" ]]; then
        f1="js/levels/$L/banks/reading-gap-w$(next_wave "$L" reading-gap).js"
        f2="js/levels/$L/banks/reading-head-w$(next_wave "$L" reading-head).js"
        f3="js/levels/$L/banks/reading-tfng-w$(next_wave "$L" reading-tfng).js"
        f4="js/levels/$L/banks/p1-w$(next_wave "$L" p1).js"
        f5="js/levels/$L/banks/p2-w$(next_wave "$L" p2).js"
        EXPECTED_CSV="$f1,$f2,$f3,$f4,$f5"
        TASK="1. 段落填句 $f1：8 組（格數照該級既有檔），每組用 tools/showgap.js 還原全文讀一遍。
2. 段落標題配對 $f2：6 組。
3. True/False/Not Given $f3：6 組。
4. Use of English Part 1 $f4 與 Part 2 $f5：各 40 題（Part 2 每格只能有一個正解字，把答案填回整句讀一遍）；兩檔 commit 前跑 node tools/showuoe.js <檔>，標「~」的逐筆讀，跟舊題同句型或同笑話就換；Part 2 至少一半的格子考功能詞，工具印 ✗ 就要改到過。"
      else
        f1="js/levels/$L/banks/reading-match-w$(next_wave "$L" reading-match).js"
        f2="js/levels/$L/banks/listening-w$(next_wave "$L" listening).js"
        f3="js/levels/$L/banks/reading-mc-w$(next_wave "$L" reading-mc).js"
        EXPECTED_CSV="$f1,$f2,$f3"
        TASK="1. 多篇配對 $f1：4 組。
2. 聽力 $f2：8 組（獨白、對話各 4 組，格式照該級最新聽力檔）。
3. 閱讀選擇 $f3：6 篇。"
      fi
      echo "$EXPECTED_CSV" > "$OUT/r$ROUND-$L.files"
    fi
    LANE_FILES[$L]="$EXPECTED_CSV"

    cat > "$OUT/r$ROUND-$L.txt" <<EOF
你是劍橋英檢擴題第 $ROUND 輪（$GROUP 組）的 $UL 線（程度 $LV）。工作目錄：$WT（分支 chinese/r$ROUND-$L）。

先完整讀 docs/expansion-brief.md 與 docs/authoring-pitfalls.md，照裡面所有規則做：
- 逐題手寫原創，不抄劍橋官方題或網路文章，不寫程式模板量產。
- 每個主題動筆前先跑 node tools/topic-check.js "主題詞" "同義詞" 查重（會同時查五級與同輪其他 worktree），有 CLASH 就換；有 minor 須打開該篇確認不是同點子。
- 每個閱讀／聽力檔寫完 commit 前跑 node tools/similar-check.js <檔>，逐筆查看 CHECK／TITLE，同點子就整組換。
- 真人真事與年份逐項上網查證，查不到就刪掉或柔化細節，回報列出查了哪些。
- 解析必須從原文複製引句，說明為何對與為何最接近誘答錯；至少 20 字，全英文、禁中文。
- 答案位置打散：草稿先把正解寫在選項第一個（索引 0），由腳本搬到目標位置並同時寫 answer，不要手打數字索引；聽力與閱讀選擇 commit 前跑 node tools/showkey.js <檔> 逐題確認 KEY 與解析一致。
- 新檔登記到 js/loader.js 的 LEVEL_EXTRA_BANKS.$L 末尾。
- 每檔跑 node test/test.js（lane 階段不改 js/bank-hash.js，除 "FAIL: js/bank-hash.js is up to date (run: node tools/stamp-banks.js)" 一條外不得有任何 FAIL）與 git diff --check，一個題型一個 commit（開頭 [chinese/gemini] ），commit 後 git push -u origin chinese/r$ROUND-$L，並更新 LANE-PROGRESS.md（不 commit）。

本線只做 $UL 這一級：
$TASK
格式、長度、解析寫法照同題型最新的既有檔。全部題型連續做完，不要做完一個就收工。
⛔ 不要動 js/versions.js、js/bank-hash.js、index.html，不要 merge main、不要部署、不要發 Telegram、不要再開子代理。暫存檔與小腳本檔名一律帶 r$ROUND-$L（例 /tmp/r$ROUND-$L-xxx）。
最後回報：每題型幾組幾題、commit 清單、可疑或沒做完的地方。
EOF
  done

  declare -A LANE_PIDS=()
  declare -A LANE_RCS=()
  for L in fce cae cpe; do
    if [[ -e "$OUT/r$ROUND-$L.done" ]]; then
      LANE_RCS[$L]=0
      continue
    fi
    bash "$LANE_SCRIPT" "$ROUND" "$GROUP" "$L" "$OUT/r$ROUND-$L" "${LANE_FILES[$L]}" &
    LANE_PIDS[$L]=$!
  done

  last_report=$(date +%s)
  while :; do
    alive=0
    for L in "${!LANE_PIDS[@]}"; do
      pid=${LANE_PIDS[$L]}
      if kill -0 "$pid" 2>/dev/null; then
        alive=1
      fi
    done
    (( alive == 0 )) && break

    if [[ -e "$STOP_FILE" ]]; then
      for L in "${!LANE_PIDS[@]}"; do
        kill "${LANE_PIDS[$L]}" 2>/dev/null || true
      done
      wait || true
      pause_progress_md "agy Claude 擴題收到停止指令（第 $ROUND 輪中途，已完成 $ROUNDS_DONE 輪）"
      send_tg <<MSG
已依指示停止英檢擴題（第 ${ROUND} 輪 ${GROUP} 組進行中已中止，工作目錄保留供接續；本次共完成 ${ROUNDS_DONE} 輪）。
MSG
      exit 0
    fi

    now_s=$(date +%s)
    if (( now_s - last_report >= 900 )); then
      last_report=$now_s
      parse_agy_quota
      status_lines=""
      for L in fce cae cpe; do
        WT="/home/tonychuangtw/TelegramClaude/LanExamMock-wt-r$ROUND-$L"
        cnt=$(git -C "$WT" rev-list --count origin/main..HEAD 2>/dev/null || echo 0)
        last_sub=$(git -C "$WT" log -1 --format=%s origin/main..HEAD 2>/dev/null || true)
        if [[ -e "$OUT/r$ROUND-$L.done" ]]; then
          st="已完成"
        elif [[ -n "${LANE_PIDS[$L]:-}" ]] && kill -0 "${LANE_PIDS[$L]}" 2>/dev/null; then
          st="進行中"
        else
          st="已結束待彙整"
        fi
        status_lines+="${L^^}：${st}（${cnt} 筆 commit${last_sub:+，最新 ${last_sub}}）"$'\n'
      done
      send_tg <<MSG
英檢擴題進度（第 ${ROUND} 輪 ${GROUP} 組，已完成 ${ROUNDS_DONE} 輪）：
${status_lines}目前 agy Claude/GPT 剩餘額度：5 小時 ${FIVEH_REM}%、週額度 ${WEEKLY_REM}%。
MSG
    fi
    sleep 60
  done

  for L in "${!LANE_PIDS[@]}"; do
    wait "${LANE_PIDS[$L]}"
    LANE_RCS[$L]=$?
  done

  hit_quota=0
  hit_err=""
  for L in fce cae cpe; do
    rc=${LANE_RCS[$L]:-1}
    if (( rc == 42 )); then
      hit_quota=1
    elif (( rc != 0 )); then
      hit_err+="${L^^}(rc=$rc) "
    fi
  done

  if (( hit_quota == 1 )); then
    parse_agy_quota
    if [[ "${WEEKLY_REM:- -1}" == "0" ]]; then
      has_commits=0
      for L in fce cae cpe; do
        WT="/home/tonychuangtw/TelegramClaude/LanExamMock-wt-r$ROUND-$L"
        c=$(git -C "$WT" rev-list --count origin/main..HEAD 2>/dev/null || echo 0)
        (( c > 0 )) && has_commits=1
      done
      if (( has_commits == 1 )); then
        ssh -o BatchMode=yes -o ConnectTimeout=10 tony@192.168.1.154 \
          "bash ~/TelegramClaude/claude-shared/machines/claudebot500/tg-sessions/tg-wake-line.sh chinese --say '第 ${ROUND} 輪部分完成但 agy Claude/GPT 週額度已用完，請檢視 LanExamMock-wt-r${ROUND}-* 並決定整合或收尾'" >/dev/null 2>&1 || true
      fi
      pause_progress_md "agy Claude 週額度已用完（第 $ROUND 輪部分完成，已完成 $ROUNDS_DONE 整輪）"
      send_tg <<MSG
agy 的 Claude/GPT 週額度已用完（剩 0%），第 ${ROUND} 輪部分完成已停下並通知檢視 worktree，本次共完成並發布 ${ROUNDS_DONE} 輪。
MSG
      exit 0
    fi
    wait_for_5h_reset || continue
    continue
  fi

  if [[ -n "$hit_err" ]]; then
    err_detail=""
    for L in fce cae cpe; do
      rc=${LANE_RCS[$L]:-0}
      if (( rc != 0 )); then
        tail_msg=$(tail -n 5 "$OUT/r$ROUND-$L.err" "$OUT/r$ROUND-$L.fatal" 2>/dev/null | tr '\n' ' ' | cut -c1-240)
        err_detail+="${L^^} 失敗(rc=$rc)：${tail_msg}"$'\n'
      fi
    done
    pause_progress_md "第 $ROUND 輪出題線異常停止（$hit_err）"
    send_tg <<MSG
英檢擴題第 ${ROUND} 輪 ${GROUP} 組異常停止，請檢查：
${err_detail}（本次已完成 ${ROUNDS_DONE} 輪）
MSG
    exit 1
  fi

  # 三線全部完成，進入整合與發布
  while :; do
    if [[ -e "$STOP_FILE" ]]; then
      pause_progress_md "agy Claude 擴題收到停止指令（第 $ROUND 輪三線已完成待整合）"
      send_tg <<MSG
已依指示停止英檢擴題（第 ${ROUND} 輪 ${GROUP} 組三線已完成，尚未執行整合發布；本次已完成 ${ROUNDS_DONE} 輪）。
MSG
      exit 0
    fi

    bash "$INT_SCRIPT" "$ROUND" "$GROUP"
    int_rc=$?
    if (( int_rc == 0 )); then
      break
    elif (( int_rc == 42 )); then
      parse_agy_quota
      if [[ "${WEEKLY_REM:- -1}" == "0" ]]; then
        ssh -o BatchMode=yes -o ConnectTimeout=10 tony@192.168.1.154 \
          "bash ~/TelegramClaude/claude-shared/machines/claudebot500/tg-sessions/tg-wake-line.sh chinese --say '第 ${ROUND} 輪三線已完成但整合時 agy Claude/GPT 週額度已用完，請接手合併 LanExamMock-wt-r${ROUND}-* 與發布'" >/dev/null 2>&1 || true
        pause_progress_md "agy Claude 週額度已用完（第 $ROUND 輪三線已完成待整合，已完成 $ROUNDS_DONE 整輪）"
        send_tg <<MSG
第 ${ROUND} 輪三線已完成，但整合發布時 agy Claude/GPT 週額度已用完（剩 0%），已轉請主線接手合併與發布；本次已完成 ${ROUNDS_DONE} 輪。
MSG
        exit 0
      fi
      wait_for_5h_reset || continue
      continue
    else
      tail_msg=$(tail -n 6 "$OUT/r$ROUND-integrate.err" 2>/dev/null | tr '\n' ' ' | cut -c1-300)
      pause_progress_md "第 $ROUND 輪整合發布失敗（rc=$int_rc）"
      send_tg <<MSG
英檢擴題第 ${ROUND} 輪 ${GROUP} 組整合發布失敗（rc=${int_rc}）：${tail_msg}
MSG
      exit 1
    fi
  done

  ROUNDS_DONE=$((ROUNDS_DONE + 1))
  PUBLISHED_VER=$(cat "$OUT/r$ROUND.ver" 2>/dev/null || echo "?")
  parse_agy_quota
  send_tg <<MSG
英檢擴題第 ${ROUND} 輪 ${GROUP} 組已完成並上線（LanExamMock v${PUBLISHED_VER}），測試與 browser-smoke 全過、正式站已驗證，維護記錄與 PROGRESS 已更新。
目前 agy Claude/GPT 剩餘額度：5 小時 ${FIVEH_REM}%、週額度 ${WEEKLY_REM}%。接著自動開第 $((ROUND + 1)) 輪。
MSG

  ROUND=$((ROUND + 1))
  if [[ "$GROUP" == "A" ]]; then GROUP="B"; else GROUP="A"; fi
  save_state
done

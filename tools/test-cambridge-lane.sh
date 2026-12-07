#!/usr/bin/env bash
# cambridge-lane.sh 的測試：假 claude，0 token。
set -uo pipefail
D=$(mktemp -d); trap 'rm -rf "$D"' EXIT; L=$(dirname "$(realpath "$0")")/cambridge-lane.sh
cat > "$D/claude" <<'C'
#!/usr/bin/env bash
cat > /dev/null; n=$(($(cat "$D/n" 2>/dev/null || echo 0)+1)); echo $n > "$D/n"; echo "$*" >> "$D/args"
line=$(sed -n "${n}p" "$D/script"); echo "${line#* }"; exit "${line%% *}"
C
chmod +x "$D/claude"; export D PATH="$D:$PATH" LANE_WAITS="0 0"; fail=0
t() { # 名稱 預期rc 預期次數 預期done 模式 回應…
  local name=$1 rc=$2 n=$3 done=$4 mode=$5; shift 5; rm -f "$D"/{n,args,p.*}; echo task > "$D/p.txt"; printf '%s\n' "$@" > "$D/script"
  bash "$L" "$D/p" "$mode"; local r=$? d=0; [[ -e $D/p.done ]] && d=1
  if [[ $r == "$rc" && $(cat "$D/n") == "$n" && $d == "$done" ]]; then echo "ok $name"; else echo "FAIL $name rc=$r n=$(cat "$D/n") done=$d"; fail=1; fi; }
t 一次做完 0 1 1 fresh "0 done"
t 529後接續 0 2 1 fresh "1 API Error: 529 Overloaded. x" "0 done"
grep -q -- --continue <(sed -n 2p "$D/args") || { echo "FAIL 重試沒帶 --continue"; fail=1; }
t 500後接續 0 2 1 fresh "1 API Error: 500 Internal server error" "0 done"
t 重試用完 1 3 0 fresh "1 API Error: 529 O" "1 API Error: 529 O" "1 API Error: 529 O"
t 額度不重試 1 1 0 fresh "1 You've hit your weekly limit"
t 登入不重試 1 1 0 fresh "1 API Error: 401 authentication"
t 沒有舊對話改重開 0 2 1 resume "1 No conversation found to continue" "0 done"
exit $fail

# all.sh name... : lettering once, then every film and its checks, side by side. Needs TAKES CARD FONT PY OUT
set -u; cd "$(dirname "$0")"; mkdir -p "$OUT"; export PYTHONDONTWRITEBYTECODE=1
"$PY" art.py "$@" || exit 1
for w in "$@"; do rm -f "$OUT/$w.mp4"; ("$PY" tale.py $w "$OUT/$w.mp4" ${WORKERS:-4} > "$OUT/log-$w.txt" 2>&1; bash check.sh $w) & done; wait
for w in "$@"; do cat "$OUT/log-$w.txt" "$OUT/check-$w.txt"; done

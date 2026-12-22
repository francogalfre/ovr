# Smoke test of a published site. Usage: bash .github/scripts/smoke.sh <address>
set -euo pipefail

address=${1:?address of the site}
attempts=${SMOKE_ATTEMPTS:-10}
pause_in_seconds=${SMOKE_PAUSE_IN_SECONDS:-6}
workspace=$(mktemp -d)
trap 'rm -rf "$workspace"' EXIT

fetch() {
  curl --silent --show-error --fail --max-time 10 --user-agent ovr-smoke \
    --dump-header "$workspace/headers" --output "$workspace/body" "$address$1"
}

has_header() {
  grep -qiE "^$1: .*$2" "$workspace/headers" || { echo "$3: missing header $1 $2"; return 1; }
}

has_body() {
  grep -qF "$1" "$workspace/body" || { echo "$2: body does not contain $1"; return 1; }
}

check_health() {
  fetch /api/health && has_body '"status":"ok"' /api/health
}

check_page() {
  fetch "$1" && has_header content-type text/html "$1" && has_body '<div id="root">' "$1"
}

check_worker() {
  fetch /sw.js && has_header cache-control no-cache /sw.js
}

check_site() {
  check_health &&
    check_page / &&
    has_header content-security-policy "default-src 'self'" / &&
    check_page /session &&
    check_worker
}

for attempt in $(seq "$attempts"); do
  if check_site; then
    echo "$address passed the smoke test"
    exit 0
  fi
  echo "attempt $attempt of $attempts failed"
  sleep "$pause_in_seconds"
done

echo "$address failed the smoke test"
exit 1

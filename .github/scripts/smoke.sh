# Checks that a site serves the files of the local build. Usage: bash .github/scripts/smoke.sh <address>
set -euo pipefail

address=${1:?address of the site}
build=${SMOKE_BUILD:-applications/web/dist}
attempts=${SMOKE_ATTEMPTS:-15}
pause_in_seconds=${SMOKE_PAUSE_IN_SECONDS:-8}
workspace=$(mktemp -d)
trap 'rm -rf "$workspace"' EXIT

fetch() {
  curl --silent --show-error --fail --max-time 10 --user-agent ovr-smoke \
    --dump-header "$workspace/headers" --output "$workspace/body" "$address$1"
}

has_header() {
  grep -qiE "^$1: .*$2" "$workspace/headers" || { echo "$3: missing header $1 $2"; return 1; }
}

is_built_file() {
  cmp -s "$workspace/body" "$build/$1" || { echo "$2: not the file of this build"; return 1; }
}

check_health() {
  fetch /api/health && grep -qF '"status":"ok"' "$workspace/body"
}

check_page() {
  fetch "$1" && has_header content-type text/html "$1" && is_built_file index.html "$1" &&
    has_header content-security-policy "default-src 'self'" "$1"
}

check_worker() {
  fetch /sw.js && has_header content-type javascript /sw.js &&
    has_header cache-control no-cache /sw.js && is_built_file sw.js /sw.js
}

check_script() {
  fetch "$script" && has_header content-type javascript "$script" && is_built_file "$script" "$script"
}

check_site() {
  check_health && check_page / && check_page /session && check_worker && check_script
}

script=$(grep -oE '/assets/[A-Za-z0-9_.-]+\.js' "$build/index.html" | head -n 1)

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

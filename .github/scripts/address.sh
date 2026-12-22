# Prints the workers.dev address of the last deploy. Usage: bash .github/scripts/address.sh <wrangler output file>
set -euo pipefail

output=${1:?wrangler output file}
filter='select(.type == "deploy") | .targets[]? | select(test("^(https://)?[a-z0-9.-]+\\.workers\\.dev$")) | sub("^https://"; "")'
host=$(jq -r "$filter" "$output" | tail -n 1)

if [ -z "$host" ]; then
  echo "wrangler reported no workers.dev address" >&2
  jq -c 'select(.type == "deploy") | .targets' "$output" >&2
  exit 1
fi

echo "https://$host"

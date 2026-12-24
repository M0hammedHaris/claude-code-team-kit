#!/usr/bin/env bash
# Stop: block the first attempt to finish while tests fail. Exit 2 keeps Claude working and shows it the failures.
set -uo pipefail
input="$(cat)"
# If this stop was already blocked once, let it end, so a broken test can't trap the session in a loop.
active="$(printf '%s' "$input" | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{try{process.stdout.write(String(JSON.parse(d).stop_hook_active===true))}catch{process.stdout.write("false")}})')"
[ "$active" = "true" ] && exit 0
cd "${CLAUDE_PROJECT_DIR:-.}"
# Only verify when something changed.
git diff --quiet HEAD -- . 2>/dev/null && [ -z "$(git ls-files --others --exclude-standard)" ] && exit 0
for d in . example; do
  if [ -f "$d/package.json" ] && grep -q '"test"' "$d/package.json"; then
    if ! out="$(cd "$d" && npm test --silent 2>&1)"; then
      echo "Tests fail in $d. Fix them (never skip or delete a test) before finishing:" >&2
      printf '%s\n' "$out" | tail -40 >&2
      exit 2
    fi
  fi
done
exit 0

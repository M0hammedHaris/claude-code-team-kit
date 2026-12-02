#!/usr/bin/env bash
# PostToolUse: lint the file Claude just edited. Exit 2 feeds the errors back so Claude fixes them now,
# instead of at the end. Adjust the commands for your stack.
set -uo pipefail
input="$(cat)"
path="$(printf '%s' "$input" | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{try{const j=JSON.parse(d);process.stdout.write(j.tool_input?.file_path||"")}catch{}})')"
case "$path" in
  *.ts|*.tsx|*.js|*.jsx) ;;
  *) exit 0 ;;
esac
# Run from the nearest folder that has a package.json.
dir="$(dirname "$path")"
while [ "$dir" != "/" ] && [ ! -f "$dir/package.json" ]; do dir="$(dirname "$dir")"; done
[ -f "$dir/package.json" ] || exit 0
cd "$dir"
if ! out="$(npx --no-install eslint --no-warn-ignored "$path" 2>&1)"; then
  echo "Lint errors in $path. Fix them before moving on:" >&2
  echo "$out" >&2
  exit 2
fi
exit 0

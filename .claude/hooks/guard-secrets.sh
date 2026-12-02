#!/usr/bin/env bash
# PreToolUse: refuse edits to secrets. Exit 2 blocks the tool call and shows stderr to Claude.
set -euo pipefail
input="$(cat)"
path="$(printf '%s' "$input" | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{try{const j=JSON.parse(d);process.stdout.write(j.tool_input?.file_path||"")}catch{}})')"
[ -z "$path" ] && exit 0
name="$(basename "$path")"
case "$name" in
  .env|.env.*|*.pem|*.key|id_rsa*|credentials*.json|*.p12|*.keystore)
    echo "Blocked: $name holds secrets. Ask a human to change it, or use an .env.example instead." >&2
    exit 2 ;;
esac
exit 0

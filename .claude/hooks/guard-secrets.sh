#!/usr/bin/env bash
# PreToolUse: refuse edits and common shell writes to secrets. Exit 2 blocks the tool call and shows
# stderr to Claude.
set -euo pipefail
targets="$(node "$(dirname "$0")/shell-write-targets.mjs")"
while IFS= read -r path; do
  name="${path##*/}"
  case "$name" in
    .env|.env.*|*.pem|*.key|id_rsa*|credentials*.json|*.p12|*.keystore)
      echo "Blocked: $name holds secrets. Ask a human to change it, or use an .env.example instead." >&2
      exit 2 ;;
  esac
done <<< "$targets"
exit 0

#!/usr/bin/env bash
# Copy the kit into another repo without overwriting anything that already exists.
set -euo pipefail
target="${1:?usage: install.sh /path/to/repo}"
src="$(cd "$(dirname "$0")/.." && pwd)"
copy() {
  local rel="$1"
  if [ -e "$target/$rel" ]; then echo "skip   $rel (exists)"; return; fi
  mkdir -p "$(dirname "$target/$rel")"
  cp -R "$src/$rel" "$target/$rel"
  echo "added  $rel"
}
for rel in .claude/settings.json .claude/hooks .claude/skills .claude/agents \
           .github/pull_request_template.md .github/workflows/claude-review.yml; do
  copy "$rel"
done
[ -e "$target/CLAUDE.md" ] || cp "$src/CLAUDE.md" "$target/CLAUDE.md.template"
echo
echo "Next: open Claude Code in $target and run /onboard-repo, then adjust .claude/hooks/*.sh to your stack."

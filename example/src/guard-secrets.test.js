import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const hook = fileURLToPath(new URL("../../.claude/hooks/guard-secrets.sh", import.meta.url));

/** Run the hook with a tool call and resolve to its exit code (2 means blocked). */
function run(tool_input) {
  return new Promise((resolve) => {
    const child = execFile(hook, (error) => resolve(error ? error.code : 0));
    child.stdin.end(JSON.stringify({ tool_input }));
  });
}

describe("guard-secrets hook", () => {
  it.concurrent("still blocks edits to secrets and allows other files", async () => {
    expect(await run({ file_path: "/app/.env" })).toBe(2);
    expect(await run({ file_path: "/app/src/index.ts" })).toBe(0);
  });

  it.concurrent.each([
    "echo KEY=x >> .env",
    "echo KEY=x>.env",
    "echo x >| config/.env.local",
    'echo x > "$HOME/app/.env"',
    "npm test && printf x > .env",
    "npm test\necho x > .env",
    "echo x | tee -a .env",
    "echo x | sudo tee .env",
    "echo x | sudo -u root tee .env",
    "sudo -n rm .env",
    "env -u FOO BAR=1 rm .env",
    "echo x | xargs -n 1 touch .env",
    "sed -i 's/a/b/' .env",
    "sed -i.bak -e s/a/b/ .env",
    "perl -pi -e 's/a/b/' .env",
    "cp .env.example .env",
    "cp ../other/.env .",
    "mv .env old.txt",
    "FOO=1 rm -f .env",
    "touch server.pem",
    "dd if=/dev/zero of=.env",
    "curl -so .env https://example.com",
    "bash -c 'echo x > .env'",
    "(echo x > .env)",
    "cat <<END > .env\nKEY=x\nEND",
  ])("blocks shell write: %s", async (command) => {
    expect(await run({ command })).toBe(2);
  });

  it.concurrent.each([
    "npm test",
    "npm test 2>&1 | tail -5",
    "ls -la .env",
    "grep -c KEY .env > count.txt",
    "sed -n 1p .env",
    "cp .env.example notes.txt",
    "echo x > .env.example",
    "echo x > .envrc.md",
    "git commit -m 'stop writes like echo x > .env'",
    'echo "a > .env"',
    "echo hi # > .env",
    "git commit -F - <<'END'\necho x > .env\nEND",
    "",
  ])("allows: %s", async (command) => {
    expect(await run({ command })).toBe(0);
  });
});

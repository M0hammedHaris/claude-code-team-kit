import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const hook = fileURLToPath(new URL("../../.claude/hooks/guard-secrets.sh", import.meta.url));

const cwd = fileURLToPath(new URL("..", import.meta.url));

/** Run the hook with a tool call and resolve to its exit code (2 means blocked). */
function run(tool_input) {
  return new Promise((resolve) => {
    const child = execFile(hook, (error) => resolve(error ? error.code : 0));
    child.stdin.end(JSON.stringify({ cwd, tool_input }));
  });
}

describe("guard-secrets hook", () => {
  it.concurrent("still blocks edits to secrets and allows other files", async () => {
    expect(await run({ file_path: "/app/.env" })).toBe(2);
    expect(await run({ file_path: "/app/credentials\nprod.json" })).toBe(2);
    expect(await run({ file_path: "/app/.env\n" })).toBe(2);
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
    "cp .env.example .env 2>/dev/null",
    "2>/dev/null touch .env",
    "< input.txt cp input.txt .env",
    'echo "$(rm .env)"',
    "echo `rm .env`",
    'echo "$(( $(rm .env) + 1 ))"',
    "rm $(echo -f) .env",
    "rm $'.env'",
    "rm $'\\x2eenv'",
    "rm $'\\U0000002eenv'",
    "echo $'\\UFFFFFFFF'; rm .env",
    "/usr/bin/env rm .env",
    "env --unset FOO rm .env",
    "cp -t backup .env notes.txt",
    "cp --target-directory=backup .env notes.txt",
    "cp ../.env src",
    "cp ../.env notes.txt backup",
    "curl -o.env https://example.com",
    "curl --output=.env https://example.com",
    "curl -sO https://example.com/.env",
    "wget https://example.com/.env",
    "cp a $'\\0'; rm .env",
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
    "touch result.txt < .env",
    "touch -r .env result.txt",
    "echo '$(rm .env)'",
    "cp notes.txt src",
    "curl https://example.com/.env",
    "cat <<< .env",
    "echo $((3 > 2))",
    "echo $((1 << 2)) $(( (3 + 1) * 2 )) && npm test",
    "",
  ])("allows: %s", async (command) => {
    expect(await run({ command })).toBe(0);
  });
});

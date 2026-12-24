// Reads a hook's JSON input on stdin and prints the file each tool call would write, one per line.
// For shell commands it knows redirects and common writers (tee, sed -i, cp, rm...). It is a guard
// against accidents, not a sandbox: a script or an unusual command can still write a file unseen.
import { readFileSync } from "node:fs";
import process from "node:process";

const SEPARATORS = /^(?:&&|\|\||\|&|;;|[;|&()\n])/;
const REDIRECT = /^(?:&>>|&>|>>|>\||>&|<>|>)/;
const PREFIXES = new Set(["sudo", "env", "command", "exec", "time", "nohup", "xargs", "then", "do", "else", "if", "while", "!", "{"]);
// Prefix options that take a value, so `sudo -u root rm x` is read as rm and not root.
const PREFIX_VALUE_FLAGS = { sudo: /^-[ughpC]$/, env: /^-[uC]$/, xargs: /^-[InPLsd]$/ };
const WRITES_EVERY_ARG = new Set(["rm", "unlink", "shred", "touch", "truncate", "tee", "mv"]);
const WRITES_LAST_ARG = new Set(["cp", "install", "ln", "rsync", "scp"]);

/** Split a command line into simple commands, each with its words and redirect targets. */
function parse(line) {
  const commands = [];
  let current = { words: [], targets: [] };
  let redirect = false;
  let heredocs = [];
  let i = 0;
  const endCommand = () => {
    commands.push(current);
    current = { words: [], targets: [] };
    redirect = false;
  };
  const readWord = () => {
    let word = "";
    while (i < line.length && !/[\s;|&()<>]/.test(line[i])) {
      const char = line[i++];
      if (char === "\\") {
        const next = line[i++] ?? "";
        if (next !== "\n") word += next;
      } else if (char === "'") {
        while (i < line.length && line[i] !== "'") word += line[i++];
        i++;
      } else if (char === '"') {
        while (i < line.length && line[i] !== '"') {
          if (line[i] === "\\" && /["\\$`]/.test(line[i + 1] ?? "")) i++;
          word += line[i++];
        }
        i++;
      } else word += char;
    }
    return word;
  };
  const skipHeredocs = () => {
    for (const { tag, tabs } of heredocs) {
      while (i < line.length) {
        const end = line.indexOf("\n", i);
        const text = line.slice(i, end < 0 ? line.length : end);
        i = end < 0 ? line.length : end + 1;
        if ((tabs ? text.replace(/^\t+/, "") : text) === tag) break;
      }
    }
    heredocs = [];
  };

  while (i < line.length) {
    const rest = line.slice(i, i + 3);
    const redirectOp = REDIRECT.exec(rest)?.[0];
    const separator = SEPARATORS.exec(rest)?.[0];
    if (redirectOp) {
      i += redirectOp.length;
      redirect = true;
    } else if (rest === "<<<") i += 3;
    else if (rest.startsWith("<<")) {
      i += 2;
      const tabs = line[i] === "-";
      if (tabs) i++;
      while (line[i] === " " || line[i] === "\t") i++;
      heredocs.push({ tag: readWord(), tabs });
    } else if (separator) {
      i += separator.length;
      endCommand();
      if (separator === "\n") skipHeredocs();
    } else if (line[i] === "<" || /\s/.test(line[i])) i++;
    else if (line[i] === "#") while (i < line.length && line[i] !== "\n") i++;
    else {
      const word = readWord();
      if (redirect) current.targets.push(word);
      else current.words.push(word);
      redirect = false;
    }
  }
  endCommand();
  return commands;
}

/** List the paths a shell command line would write, move or delete. */
function shellTargets(line) {
  return parse(line).flatMap(({ words, targets }) => {
    let start = 0;
    while (PREFIXES.has(words[start]) || /^\w+=/.test(words[start] ?? "")) {
      const prefix = words[start++];
      while (PREFIXES.has(prefix) && words[start]?.startsWith("-")) {
        start += PREFIX_VALUE_FLAGS[prefix]?.test(words[start]) ? 2 : 1;
      }
    }
    const name = (words[start] ?? "").split("/").pop();
    const args = words.slice(start + 1);
    const files = args.filter((arg) => !arg.startsWith("-"));

    if (WRITES_EVERY_ARG.has(name)) return [...targets, ...files];
    if (WRITES_LAST_ARG.has(name)) {
      const last = files.at(-1) ?? "";
      // Copying into a folder keeps the source's name, so `cp ../.env .` writes .env here.
      return [...targets, ...(/(^|\/)\.{0,2}$/.test(last) ? files : [last])];
    }
    if (name === "sed" || name === "perl") {
      const inPlace = args.some((arg) => /^(-[a-zA-Z]*i|--in-place)/.test(arg));
      return inPlace ? [...targets, ...files] : targets;
    }
    if (name === "dd") return [...targets, ...args.filter((arg) => arg.startsWith("of=")).map((arg) => arg.slice(3))];
    if (name === "curl" || name === "wget") {
      const flag = name === "curl" ? /^(-[a-zA-Z]*o|--output)$/ : /^(-[a-zA-Z]*O|--output-document)$/;
      return [...targets, ...args.filter((_, n) => flag.test(args[n - 1] ?? ""))];
    }
    if (/^(ba|z|da|k)?sh$/.test(name)) {
      const flag = args.findIndex((arg) => /^-[a-z]*c$/.test(arg));
      return flag < 0 ? targets : [...targets, ...shellTargets(args[flag + 1] ?? "")];
    }
    return targets;
  });
}

let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8")).tool_input ?? {};
} catch {
  // Not a tool call we understand: nothing to check.
}
const targets = input.file_path ? [input.file_path] : [];
// .env.example is a template meant to be committed, so shell commands may write it.
if (input.command) targets.push(...shellTargets(input.command).filter((path) => !/(^|\/)\.env\.example$/.test(path)));
process.stdout.write(targets.map((path) => `${path}\n`).join(""));

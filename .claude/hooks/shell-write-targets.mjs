// Reads a hook's JSON input on stdin and prints the file each tool call would write, one per line.
// For shell commands it knows redirects and common writers (tee, sed -i, cp, rm...). It is a guard
// against accidents, not a sandbox: a script or an unusual command can still write a file unseen.
import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";

const SEPARATORS = /^(?:&&|\|\||\|&|;;|[;|&()\n])/;
const REDIRECT = /^(?:&>>|&>|>>|>\||>&|<>|>)/;
const PREFIXES = new Set(["sudo", "env", "command", "exec", "time", "nohup", "xargs", "then", "do", "else", "if", "while", "!", "{"]);
const WRITES_EVERY_ARG = new Set(["rm", "unlink", "shred", "touch", "truncate", "tee", "mv"]);
const WRITES_LAST_ARG = new Set(["cp", "install", "ln", "rsync", "scp"]);
const ESCAPES = { n: "\n", t: "\t", r: "\r", a: "\x07", b: "\b", e: "\x1b", f: "\f", v: "\v" };

// Options whose value is the next word, so `sudo -u root rm x` runs rm and `touch -r a b` writes only b.
const TARGET_DIR = /^(-[a-zA-Z]*t|--target-directory)$/;
const VALUE_FLAGS = {
  sudo: /^(-[a-zA-Z]*[ughpCDRTU]|--(user|group|host|prompt|chdir|chroot|other-user))$/,
  env: /^(-[uC]|--(unset|chdir))$/,
  xargs: /^(-[InPLsdEa]|--(max-args|max-procs|max-lines|max-chars|delimiter|arg-file))$/,
  touch: /^(-[a-zA-Z]*[rdt]|--(reference|date|time))$/,
  truncate: /^(-[a-zA-Z]*[sr]|--(size|reference))$/,
  shred: /^(-[a-zA-Z]*[ns]|--(iterations|size))$/,
  cp: /^(-[a-zA-Z]*[St]|--(suffix|target-directory))$/,
  mv: /^(-[a-zA-Z]*[St]|--(suffix|target-directory))$/,
  ln: /^(-[a-zA-Z]*[St]|--(suffix|target-directory))$/,
  install: /^(-[a-zA-Z]*[mogSt]|--(mode|owner|group|suffix|target-directory))$/,
  scp: /^-[a-zA-Z]*[iPoFlcJS]$/,
  rsync: /^(-[a-zA-Z]*[ef]|--(rsh|filter|exclude|include|exclude-from|include-from|files-from))$/,
  sed: /^(-[a-zA-Z]*[ef]|--(expression|file))$/,
  perl: /^-[a-zA-Z]*[eE]$/,
};

/** Find where the `$(` body starting at `from` ends, skipping quotes and nested parentheses. */
function closingParen(line, from) {
  let depth = 1;
  for (let i = from; i < line.length; i++) {
    const char = line[i];
    if (char === "\\") i++;
    else if (char === "'" || char === '"') {
      for (i++; i < line.length && line[i] !== char; i++) if (char === '"' && line[i] === "\\") i++;
    } else if (char === "(") depth++;
    else if (char === ")" && --depth === 0) return i;
  }
  return line.length;
}

/** Split a command line into simple commands (words and redirect targets) plus `$(...)` bodies. */
function parse(line) {
  const commands = [];
  const nested = [];
  let current = { words: [], targets: [] };
  let redirect = "";
  let heredocs = [];
  let i = 0;
  const endCommand = () => {
    commands.push(current);
    current = { words: [], targets: [] };
    redirect = "";
  };
  // Step over a command substitution at i and keep its body to check as a command of its own.
  const skipSubstitution = () => {
    if (line.startsWith("$(", i)) {
      const end = closingParen(line, i + 2);
      nested.push(line.slice(i + 2, end));
      i = end + 1;
      return true;
    }
    if (line[i] !== "`") return false;
    let body = "";
    for (i++; i < line.length && line[i] !== "`"; i++) {
      if (line[i] === "\\" && /[`\\$]/.test(line[i + 1] ?? "")) i++;
      body += line[i];
    }
    i++;
    nested.push(body);
    return true;
  };
  const readAnsiQuoted = () => {
    let text = "";
    for (i += 2; i < line.length && line[i] !== "'"; ) {
      const code = /^\\(?:x([\da-fA-F]{1,2})|u([\da-fA-F]{1,4})|U([\da-fA-F]{1,8})|([0-7]{1,3}))/.exec(line.slice(i, i + 10));
      if (code) {
        const value = code[4] ? parseInt(code[4], 8) : parseInt(code[1] ?? code[2] ?? code[3], 16);
        text += value <= 0x10ffff ? String.fromCodePoint(value) : "";
        i += code[0].length;
      } else if (line[i] === "\\") {
        const next = line[i + 1] ?? "";
        text += ESCAPES[next] ?? next;
        i += 2;
      } else text += line[i++];
    }
    i++;
    return text;
  };
  const readWord = () => {
    let word = "";
    while (i < line.length && (line.startsWith("$(", i) || !/[\s;|&()<>]/.test(line[i]))) {
      if (skipSubstitution()) word += "$()";
      else if (line.startsWith("$'", i)) word += readAnsiQuoted();
      else if (line[i] === "\\") {
        const next = line[i + 1] ?? "";
        if (next !== "\n") word += next;
        i += 2;
      } else if (line[i] === "'") {
        for (i++; i < line.length && line[i] !== "'"; i++) word += line[i];
        i++;
      } else if (line[i] === '"') {
        i++;
        while (i < line.length && line[i] !== '"') {
          if (skipSubstitution()) {
            word += "$()";
            continue;
          }
          if (line[i] === "\\" && /["\\$`]/.test(line[i + 1] ?? "")) i++;
          word += line[i++];
        }
        i++;
      } else word += line[i++];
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
      redirect = "out";
    } else if (rest === "<<<") {
      i += 3;
      redirect = "in";
    } else if (rest.startsWith("<<")) {
      i += 2;
      const tabs = line[i] === "-";
      if (tabs) i++;
      while (line[i] === " " || line[i] === "\t") i++;
      heredocs.push({ tag: readWord(), tabs });
    } else if (separator) {
      i += separator.length;
      endCommand();
      if (separator === "\n") skipHeredocs();
    } else if (line[i] === "<") {
      i += rest.startsWith("<&") ? 2 : 1;
      redirect = line[i] === "(" ? "" : "in";
    } else if (/\s/.test(line[i])) i++;
    else if (line[i] === "#") while (i < line.length && line[i] !== "\n") i++;
    else {
      const start = i;
      const word = readWord();
      // Digits touching a redirect are its file descriptor, as in `2>/dev/null`.
      if (/^\d+$/.test(line.slice(start, i)) && /[<>]/.test(line[i] ?? "")) continue;
      if (redirect === "out") current.targets.push(word);
      else if (!redirect) current.words.push(word);
      redirect = "";
    }
  }
  endCommand();
  return { commands, nested };
}

/** Split a command's arguments into its options and its files, dropping option values. */
function splitArgs(name, args) {
  const options = [];
  const files = [];
  for (let n = 0; n < args.length; n++) {
    if (!args[n].startsWith("-") || args[n] === "-") files.push(args[n]);
    else {
      options.push(args[n]);
      if (VALUE_FLAGS[name]?.test(args[n])) n++;
    }
  }
  return { options, files };
}

/** List the files a curl or wget command saves to. */
function downloadTargets(name, args) {
  const [short, long] = name === "curl" ? ["o", "output"] : ["O", "output-document"];
  const attached = new RegExp(`^(?:-[a-zA-Z]*?${short}|--${long}=)(.+)$`);
  const separate = new RegExp(`^(?:-[a-zA-Z]*${short}|--${long})$`);
  const saved = args.flatMap((arg, n) => (separate.test(args[n - 1] ?? "") ? [arg] : (attached.exec(arg)?.slice(1) ?? [])));
  const usesUrlName = name === "wget" ? saved.length === 0 : args.some((arg) => /^(-[a-zA-Z]*O[a-zA-Z]*|--remote-name(-all)?)$/.test(arg));
  return usesUrlName ? [...saved, ...args.filter((arg) => !arg.startsWith("-")).map((arg) => arg.replace(/[?#].*$/, ""))] : saved;
}

/** Say whether a path is an existing folder; a path that can't be read counts as no. */
function isDirectory(path) {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

/** List the files a single command writes, moves or deletes, apart from its redirects. */
function writtenBy(words, cwd) {
  const base = (word) => (word ?? "").split("/").pop();
  let start = 0;
  while (PREFIXES.has(base(words[start])) || /^\w+=/.test(words[start] ?? "")) {
    const prefix = base(words[start++]);
    while (PREFIXES.has(prefix) && words[start]?.startsWith("-")) {
      start += VALUE_FLAGS[prefix]?.test(words[start]) ? 2 : 1;
    }
  }
  const name = base(words[start]);
  const args = words.slice(start + 1);
  const { options, files } = splitArgs(name, args);

  if (WRITES_EVERY_ARG.has(name)) return files;
  if (WRITES_LAST_ARG.has(name)) {
    const last = files.at(-1) ?? "";
    const isFolder = /(^|\/)\.{0,2}$/.test(last) || isDirectory(resolve(cwd, last));
    const hasTargetDir = !/^(scp|rsync)$/.test(name) && options.some((arg) => TARGET_DIR.test(arg) || /^(-t.|--target-directory=)/.test(arg));
    // Copying into a folder keeps the source's name, so `cp ../.env .` writes .env here.
    return hasTargetDir || isFolder || files.length > 2 ? files : [last];
  }
  if (name === "sed" || name === "perl") return options.some((arg) => /^(-[a-zA-Z]*i|--in-place)/.test(arg)) ? files : [];
  if (name === "dd") return args.filter((arg) => arg.startsWith("of=")).map((arg) => arg.slice(3));
  if (name === "curl" || name === "wget") return downloadTargets(name, args);
  if (/^(ba|z|da|k)?sh$/.test(name)) {
    const flag = args.findIndex((arg) => /^-[a-z]*c$/.test(arg));
    return flag < 0 ? [] : shellTargets(args[flag + 1] ?? "", cwd);
  }
  return [];
}

/** List the paths a shell command line would write, move or delete. */
function shellTargets(line, cwd) {
  const { commands, nested } = parse(line);
  return [
    ...commands.flatMap(({ words, targets }) => [...targets, ...writtenBy(words, cwd)]),
    ...nested.flatMap((body) => shellTargets(body, cwd)),
  ];
}

let call = {};
try {
  call = JSON.parse(readFileSync(0, "utf8")) ?? {};
} catch {
  // Not a tool call we understand: nothing to check.
}
const { file_path, command } = call.tool_input ?? {};
const targets = file_path ? [file_path] : [];
// .env.example is a template meant to be committed, so shell commands may write it.
if (command) targets.push(...shellTargets(command, call.cwd ?? ".").filter((path) => !/(^|\/)\.env\.example$/.test(path)));
// A line break inside a file name would split it in two, so print it as a space and drop any at the end.
process.stdout.write(targets.map((path) => `${path.replace(/\n+$/, "").replaceAll("\n", " ")}\n`).join(""));

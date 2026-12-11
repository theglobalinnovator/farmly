// scripts/phase1b.mjs
// Run once from the project root:  node scripts/phase1b.mjs
// 1) renames auth → login, consumer → account, vendor → sell
// 2) rewrites quoted route strings ("/auth" → "/login", etc.) everywhere in src
// 3) lists every leftover full-page reload you still have to fix by hand
import fs from "node:fs";
import path from "node:path";

const app = path.join("src", "app");
const renames = [["auth", "login"], ["consumer", "account"], ["vendor", "sell"]];

for (const [from, to] of renames) {
  const a = path.join(app, from);
  const b = path.join(app, to);
  if (fs.existsSync(a) && !fs.existsSync(b)) {
    fs.renameSync(a, b);
    console.log(`renamed  ${a} → ${b}`);
  } else if (fs.existsSync(a)) {
    console.log(`SKIPPED  ${a} (${b} already exists, merge by hand)`);
  }
}

// "/vendor" → "/sell" only when the path sits right after a quote or backtick,
// so "/api/vendor..." is never touched.
const routeMap = [["auth", "login"], ["consumer", "account"], ["vendor", "sell"]];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(tsx?|jsx?|mjs)$/.test(e.name)) out.push(p);
  }
  return out;
}

const leftovers = [];
for (const file of walk("src")) {
  let text = fs.readFileSync(file, "utf8");
  const before = text;
  for (const [from, to] of routeMap) {
    text = text.replace(new RegExp("([\"'`])/" + from + "(?=[/?#\"'`])", "g"), `$1/${to}`);
  }
  if (text !== before) {
    fs.writeFileSync(file, text);
    console.log(`updated  ${file}`);
  }
  text.split("\n").forEach((line, i) => {
    if (/window\.location\.(href|assign|replace|reload)|location\.href/.test(line)) {
      leftovers.push(`${file}:${i + 1}  ${line.trim()}`);
    }
  });
}

console.log("\n──── Still to fix by hand (full page reloads) ────");
console.log(leftovers.length ? leftovers.join("\n") : "None 🎉");
console.log("\nReplace each with router.push(...) (add `const router = useRouter()` from next/navigation).");
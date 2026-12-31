import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = realpathSync(dirname(fileURLToPath(import.meta.url)));
const output = join(root, "dist");
if (existsSync(output) && realpathSync(output) !== output) {
  throw new Error("The generated dist directory must be inside the project.");
}
rmSync(output, { recursive: true, force: true });
mkdirSync(output);

for (const name of [
  "_redirects", "CREDITS.md", "app.js", "index.html", "preview.png", "sky.js",
  "style.css", "sw.js", "time.js", "tv.js", "tv-basic.html", "tv-basic.js", "tv-usb.html", "assets"
]) {
  cpSync(join(root, name), join(output, name), { recursive: true });
}

// Some Russian providers cut kuranty.party connections off after about 25 KB
// (Cloudflare throttling). The site keeps only its small pages there and loads
// everything else from jsDelivr, pinned to this commit. Push before deploying.
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
if (git("status", "--porcelain")) throw new Error("Commit and push the changes before building.");
const commit = git("rev-parse", "HEAD");
const cdn = `https://cdn.jsdelivr.net/gh/andrmillerjr/NEW_YEAR_KURANTY@${commit}/`;
const raw = `https://raw.githubusercontent.com/andrmillerjr/NEW_YEAR_KURANTY/${commit}/`;

function rewrite(name, pattern, replacement) {
  const path = join(output, name);
  const before = readFileSync(path, "utf8");
  const after = before.replace(pattern, replacement);
  if (after === before) throw new Error("Nothing to rewrite in " + name);
  writeFileSync(path, after);
}
rewrite("index.html", /(href|src)="((?:style\.css|(?:time|tv|app|sky)\.js|assets\/[^"]+))"/g, `$1="${cdn}$2"`);
rewrite("tv-basic.html", 'src="/live-time.js"', `src="${cdn}time.js"`);
rewrite("tv-basic.html", 'src="/tv-basic.js?v=2"', `src="${cdn}tv-basic.js"`);
rewrite("sw.js", 'const release = "";', `const release = "${cdn}";`);
// GitHub serves these as plain downloads, which is what the USB page needs.
rewrite("tv-usb.html", /href="\/(assets\/[^"]+)"/g, `href="${raw}$1"`);

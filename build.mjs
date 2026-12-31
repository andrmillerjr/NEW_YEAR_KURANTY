import { cpSync, existsSync, mkdirSync, realpathSync, rmSync } from "node:fs";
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

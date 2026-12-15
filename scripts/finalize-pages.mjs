import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const client = join(root, "dist/client");
const server = await import(pathToFileURL(join(root, "dist/server/server.js")).href);

async function render(pathname) {
  const response = await server.default.fetch(new Request(`http://localhost${pathname}`));
  if (!response.ok) {
    throw new Error(`Pages render ${pathname} returned ${response.status}`);
  }
  return (await response.text()).replaceAll("\u0000", "");
}

function write(relativePath, html) {
  const dest = join(client, relativePath);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, html);
}

const home = await render("/The-Pink-Margin/");
const shelf = await render("/The-Pink-Margin/shelf");
write("index.html", home);
write("404.html", home);
write("shelf/index.html", shelf);
writeFileSync(join(client, ".nojekyll"), "");
console.log("[pages] wrote index.html, 404.html, shelf/index.html, and .nojekyll");

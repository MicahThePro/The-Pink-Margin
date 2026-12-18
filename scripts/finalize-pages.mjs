import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const client = join(root, "dist/client");
const pagesBase = "/The-Pink-Margin/";
const server = await import(pathToFileURL(join(root, "dist/server/server.js")).href);

// TanStack encodes each "/" in a hydrated match id as NUL. Browsers replace a
// NUL in a script with U+FFFD, and the client already reads that character
// back as "/". Write the replacement up front so the static file keeps the
// slashes and nothing requests a broken id.
function repairPagesHtml(html) {
  return html.replaceAll("\u0000", "\uFFFD");
}

async function render(pathname) {
  const response = await server.default.fetch(new Request(`http://localhost${pathname}`));
  if (!response.ok) {
    throw new Error(`Pages render ${pathname} returned ${response.status}`);
  }
  return repairPagesHtml(await response.text());
}

function write(relativePath, html) {
  const dest = join(client, relativePath);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, html);
}

const home = await render("/The-Pink-Margin/");
const shelf = await render("/The-Pink-Margin/shelf");
const admin = await render("/The-Pink-Margin/admin");
write("index.html", home);
write("404.html", home);
write("shelf/index.html", shelf);
write("admin/index.html", admin);
writeFileSync(join(client, ".nojekyll"), "");
mkdirSync(join(client, "__grok"), { recursive: true });
writeFileSync(
  join(client, "__grok/manifest.webmanifest"),
  `${JSON.stringify(
    {
      name: "Natsuki notes",
      short_name: "Natsuki notes",
      id: pagesBase,
      start_url: pagesBase,
      scope: pagesBase,
      display: "standalone",
      background_color: "#f3ecdf",
      theme_color: "#f3ecdf",
      icons: [
        {
          src: `${pagesBase}__grok/icon-180.png`,
          sizes: "180x180",
          type: "image/png",
        },
      ],
    },
    null,
    2,
  )}\n`,
);
console.log("[pages] wrote index.html, 404.html, shelf/index.html, admin/index.html, .nojekyll, and the manifest");

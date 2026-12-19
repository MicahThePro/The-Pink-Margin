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

const pages = [
  ["/", "index.html"],
  ["/natsuki", "natsuki/index.html"],
  ["/natsuki/shelf", "natsuki/shelf/index.html"],
  ["/natsuki/admin", "natsuki/admin/index.html"],
  ["/gojo", "gojo/index.html"],
  ["/gojo/shelf", "gojo/shelf/index.html"],
  ["/gojo/admin", "gojo/admin/index.html"],
  ["/shelf", "shelf/index.html"],
  ["/admin", "admin/index.html"],
];

const rendered = {};
for (const [path, file] of pages) {
  const pathname = path === "/" ? pagesBase : `${pagesBase.replace(/\/$/, "")}${path}`;
  rendered[file] = await render(pathname);
  write(file, rendered[file]);
}
write("404.html", rendered["index.html"]);
writeFileSync(join(client, ".nojekyll"), "");
mkdirSync(join(client, "__grok"), { recursive: true });
writeFileSync(
  join(client, "__grok/manifest.webmanifest"),
  `${JSON.stringify(
    {
      name: "Fanart notes",
      short_name: "Fanart notes",
      id: pagesBase,
      start_url: pagesBase,
      scope: pagesBase,
      display: "standalone",
      background_color: "#f3ecdf",
      theme_color: "#f3ecdf",
      icons: [
        {
          src: `${pagesBase}icon-192.png`,
          sizes: "192x192",
          type: "image/png",
          purpose: "any",
        },
        {
          src: `${pagesBase}icon-512.png`,
          sizes: "512x512",
          type: "image/png",
          purpose: "any",
        },
        {
          src: `${pagesBase}icon-180.png`,
          sizes: "180x180",
          type: "image/png",
        },
      ],
    },
    null,
    2,
  )}\n`,
);
console.log(
  "[pages] wrote index.html, 404.html, character feeds, shelves, admin pages, .nojekyll, and the manifest",
);

import { execFileSync } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const buildDir = path.join(root, ".build");
const bundlePath = path.join(buildDir, "app.bundle.js");
const outputPath = process.env.TREE_OUTPUT ? path.resolve(process.env.TREE_OUTPUT) : path.join(root, "圣诞树-单文件.html");

await mkdir(buildDir, { recursive: true });

const npx = "npx";
execFileSync(
  npx,
  [
    "--yes",
    "esbuild@0.25.12",
    "app.js",
    "--bundle",
    "--format=iife",
    "--target=es2020",
    "--minify",
    "--legal-comments=inline",
    "--alias:three=./assets/vendor/three.module.js",
    `--outfile=${bundlePath}`,
  ],
  { cwd: root, stdio: "inherit", shell: process.platform === "win32" },
);

const [html, css, bundle, font, audio] = await Promise.all([
  readFile(path.join(root, "index.html"), "utf8"),
  readFile(path.join(root, "style.css"), "utf8"),
  readFile(bundlePath, "utf8"),
  readFile(path.join(root, "assets", "fonts", "GreatVibes-Regular.ttf")),
  readFile(path.join(root, "assets", "audio", "christmas.mp3")),
]);

const embeddedCss = css.replace(
  /url\("assets\/fonts\/GreatVibes-Regular\.ttf"\)/,
  `url("data:font/ttf;base64,${font.toString("base64")}")`,
);
const safeBundle = bundle.replaceAll("</script>", "<\\/script>");

let output = html
  .replace('src="assets/audio/christmas.mp3"', `src="data:audio/mpeg;base64,${audio.toString("base64")}"`)
  .replace(
    /<link rel="stylesheet" href="style\.css\?v=\d+" \/>/,
    () => `<style>\n${embeddedCss}\n</style>`,
  )
  .replace(/<script type="importmap">[\s\S]*?<\/script>\s*/, "")
  .replace(
    /<script type="module" src="app\.js\?v=\d+"[^>]*><\/script>/,
    () => `<script>\n${safeBundle}\n</script>`,
  );

output = output.replace(
  "<title>星光圣诞树</title>",
  '<title>星光圣诞树</title>\n    <meta name="description" content="一封可以亲手转动、编辑称呼并分享的星光圣诞祝福。" />',
);

await writeFile(outputPath, output, "utf8");
await rm(buildDir, { recursive: true, force: true });

const sizeInMb = (Buffer.byteLength(output) / 1024 / 1024).toFixed(2);
console.log(`Built ${outputPath} (${sizeInMb} MB)`);

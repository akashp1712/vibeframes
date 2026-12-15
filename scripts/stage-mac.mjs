import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  realpathSync,
  rmSync,
  writeFileSync,
  chmodSync,
} from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { bundle } from "@remotion/bundler";
import { ensureBrowser } from "@remotion/renderer";
import { createRequire } from "node:module";

const stage = resolve(".next/mac-runtime");
const standalone = resolve(".next/standalone");
const mac = process.platform === "darwin";
if (!existsSync(join(standalone, "server.js"))) throw Error("Build with VF_PACKAGE=1 first.");
rmSync(stage, { recursive: true, force: true });
const copy = (from, to = from) =>
  cpSync(from, join(stage, to), { recursive: true, verbatimSymlinks: true });
for (const file of ["package.json", ".next", "node_modules"]) copy(join(standalone, file), file);
copy(".next/static");
copy("node_modules/next/dist/compiled/next-server/app-route-turbo.runtime.prod.js");
// Only tracked media may ship, even after footage was imported into a working checkout.
for (const f of execFileSync("git", ["ls-files", "-z", "public", "src/harness/director/skills"], {
  encoding: "utf8",
})
  .split("\0")
  .filter(Boolean))
  copy(f);
const config = join(stage, ".next/required-server-files.json");
const compiled = JSON.parse(readFileSync(config, "utf8"));
compiled.config.env = {};
writeFileSync(config, JSON.stringify(compiled));

// Next traces only metadata for external packages. Follow pnpm's locked runtime
// closure, preserving relative links and optional architecture-specific binaries.
const seen = new Set();
const store = resolve("node_modules/.pnpm");
function external(path) {
  const real = realpathSync(path);
  if (seen.has(real)) return;
  seen.add(real);
  const key = relative(store, real).split("/")[0];
  if (key === ".." || !key) throw Error("Use pnpm isolated installs.");
  const dir = join(store, key);
  rmSync(join(stage, relative(process.cwd(), dir)), { recursive: true, force: true });
  copy(dir, relative(process.cwd(), dir));
  function links(folder) {
    for (const item of readdirSync(folder, { withFileTypes: true })) {
      const full = join(folder, item.name);
      if (item.isSymbolicLink()) {
        if (readlinkSync(full).startsWith("/")) throw Error("Non-portable dependency link");
        if (existsSync(full)) external(full);
      } else if (item.name.startsWith("@") && item.isDirectory()) links(full);
    }
  }
  links(join(dir, "node_modules"));
}
for (const pkg of ["@remotion/renderer", "@mastra/libsql"]) external("node_modules/" + pkg);
console.log("Staged", seen.size, "external packages");
for (const [name, entry] of [
  ["studio", "src/remotion/index.ts"],
  ["workflow", "src/features/films/remotion-entry.tsx"],
]) {
  const outDir = join(stage, "renders", name);
  await bundle({
    entryPoint: resolve(entry),
    outDir,
    enableCaching: false,
    publicDir: join(stage, "public"),
  });
}
if (mac) {
  const arch = process.arch;
  if (!["arm64", "x64"].includes(arch)) throw Error("Build on Apple Silicon or Intel.");
  const browser = await ensureBrowser();
  if (!browser.path) throw Error("Could not stage Chrome Headless Shell.");
  copy(dirname(browser.path), "browser");
  writeFileSync(join(stage, "browser-name"), basename(browser.path));
  const tmp = resolve(".next/mac-tools");
  const bins = {
    ffmpeg: arch === "arm64" ? "4.1.5" : "4.1.0",
    ffprobe: arch === "arm64" ? "5.0.1" : "5.1.0",
  };
  const pkg = (tool) => "@" + tool + "-installer/darwin-" + arch;
  execFileSync(
    "npm",
    [
      "install",
      "--prefix",
      tmp,
      "--no-save",
      "--no-audit",
      "--ignore-scripts",
      ...Object.entries(bins).map(([name, v]) => pkg(name) + "@" + v),
    ],
    { stdio: "inherit" },
  );
  for (const tool of Object.keys(bins)) {
    const base = join(tmp, "node_modules", pkg(tool));
    copy(base, "tools/" + tool + "-package");
    const folder = join(stage, "tools");
    const path = join(folder, tool);
    const { renameSync } = await import("node:fs");
    renameSync(join(folder, tool + "-package", tool), path);
    chmodSync(path, 0o755);
    execFileSync(path, ["-version"]);
  }
  const sharp = createRequire(createRequire(import.meta.url).resolve("next/package.json"))("sharp");
  const icons = resolve(".next/VibeFrames.iconset");
  mkdirSync(icons, { recursive: true });
  for (const px of [16, 32, 128, 256, 512])
    for (const ratio of [1, 2]) {
      await sharp("mac/icon.svg", { density: 144 })
        .resize(px * ratio)
        .png()
        .toFile(join(icons, "icon_" + px + "x" + px + (ratio === 2 ? "@2x" : "") + ".png"));
    }
  execFileSync("iconutil", ["-c", "icns", icons, "-o", resolve(".next/VibeFrames.icns")]);
}
console.log("Staged Studio runtime for", process.platform, process.arch);

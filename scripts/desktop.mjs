import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { resolve, join } from "node:path";
import { createRequire } from "node:module";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const port = Number(process.env.VIBEFRAMES_PORT || 3188);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw Error("Set VIBEFRAMES_PORT between 1024 and 65535.");
const host = "127.0.0.1";
const url = "http://" + host + ":" + port;
const headless = process.argv.includes("--server-only");
const apps = ["/Applications", join(homedir(), "Applications")];
const browser = [
  process.env.CHROME_PATH,
  ...apps.flatMap((root) =>
    ["Google Chrome", "Chromium", "Microsoft Edge", "Brave Browser"].map((name) =>
      join(root, name + ".app", "Contents", "MacOS", name),
    ),
  ),
  ...[process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"], process.env.LOCALAPPDATA]
    .filter(Boolean)
    .flatMap((root) => [
      join(root, "Google", "Chrome", "Application", "chrome.exe"),
      join(root, "Microsoft", "Edge", "Application", "msedge.exe"),
    ]),
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/snap/bin/chromium",
].find((path) => path && existsSync(path));
if (browser) process.env.CHROME_PATH = browser;
if (!existsSync(".next/BUILD_ID") || process.argv.includes("--rebuild")) {
  const build = spawn(process.execPath, [next, "build"], { stdio: "inherit" });
  const [code] = await once(build, "exit");
  if (code !== 0) process.exit(1);
}
// A stable origin keeps brand presets and recent projects available on the next launch.
const server = spawn(
  process.execPath,
  [next, "start", "--hostname", host, "--port", String(port)],
  { stdio: "inherit" },
);
let windowProcess,
  closing = false;
function close() {
  if (closing) return;
  closing = true;
  windowProcess?.kill();
  server.kill();
}
process.on("SIGINT", close);
process.on("SIGTERM", close);
server.on("exit", (code) => {
  if (!closing) {
    process.exitCode = code ?? 1;
    close();
  }
});
try {
  for (let i = 0; !closing; i++) {
    if (i >= 100) throw Error("Studio failed to start.");
    await wait(200);
    try {
      if ((await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(2000) })).ok) break;
    } catch {
      /* Start-up in progress. */
    }
  }
  if (!closing) {
    console.log("VibeFrames Studio · " + url + "/studio");
    if (!headless && browser) {
      windowProcess = spawn(
        browser,
        [
          "--app=" + url + "/studio",
          "--user-data-dir=" + resolve(".data", "studio-profile"),
          "--no-first-run",
          "--no-default-browser-check",
          "--disable-background-mode",
        ],
        { stdio: "inherit" },
      );
      const [code] = await once(windowProcess, "exit");
      if (code) process.exitCode = code;
      close();
    } else console.log("Open the local URL above. Press Ctrl+C to quit.");
  }
} catch (error) {
  close();
  throw error;
}

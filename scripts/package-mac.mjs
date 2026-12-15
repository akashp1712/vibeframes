import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const run = (bin, args, opts = {}) => execFileSync(bin, args, { stdio: "inherit", ...opts });
if (process.platform !== "darwin") throw Error("Use a Mac or run the macOS build workflow.");
const { build } = JSON.parse(readFileSync("mac/package.json", "utf8"));
run("pnpm", ["build"], { env: { ...process.env, VF_PACKAGE: "1", NEXT_TELEMETRY_DISABLED: "1" } });
run(process.execPath, ["scripts/stage-mac.mjs"]);
if (process.argv.includes("--dev")) {
  run("pnpm", ["dlx", "electron@" + build.electronVersion, "mac"]);
} else {
  run(
    "pnpm",
    ["dlx", "electron-builder@26.18.0", "--mac", "--" + process.arch, "--publish", "never"],
    { cwd: "mac" },
  );
}

/* eslint-disable @typescript-eslint/no-require-imports */
const { cpSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
module.exports = async function afterPack({ appOutDir }) {
  const resources = join(appOutDir, "VibeFrames.app", "Contents", "Resources");
  // Preserve pnpm's relative symlinks and the native renderer outside ASAR.
  cpSync(join(__dirname, "../.next/mac-runtime"), join(resources, "studio"), {
    recursive: true,
    verbatimSymlinks: true,
  });
  if (process.env.VF_SIGNED_RELEASE === "1") {
    if (!process.env.CSC_LINK) throw Error("A signed release needs a Developer ID certificate.");
    writeFileSync(join(resources, "release-updates"), "enabled");
  }
};

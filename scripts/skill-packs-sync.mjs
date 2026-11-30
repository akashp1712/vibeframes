#!/usr/bin/env node
// Fetch each pinned skill pack into .skill-packs/<id> (gitignored). Checks the pinned commit and that a LICENSE file exists.
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

const { packs } = JSON.parse(readFileSync(new URL("../skill-packs/packs.json", import.meta.url)));
const only = process.argv.slice(2);
mkdirSync(".skill-packs", { recursive: true });
let bad = 0;
for (const p of packs) {
  if (only.length && !only.includes(p.id)) continue;
  const dir = `.skill-packs/${p.id}`;
  try {
    if (!existsSync(dir)) {
      execFileSync("git", ["init", "-q", dir]);
      execFileSync("git", ["-C", dir, "remote", "add", "origin", `https://github.com/${p.repo}.git`]);
    }
    execFileSync("git", ["-C", dir, "fetch", "-q", "--depth", "1", "origin", p.commit]);
    execFileSync("git", ["-C", dir, "checkout", "-q", "--detach", p.commit]);
    if (!["LICENSE", "LICENSE.md", "LICENSE.txt"].some((f) => existsSync(`${dir}/${f}`))) throw new Error("no LICENSE file in pack");
    if (!existsSync(`${dir}/${p.entry}`)) throw new Error(`entry ${p.entry} missing`);
    console.log(`ok   ${p.id} @ ${p.commit.slice(0, 7)} (${p.licence})`);
  } catch (e) {
    bad++;
    console.error(`FAIL ${p.id}: ${e.message}`);
  }
}
process.exit(bad ? 1 : 0);

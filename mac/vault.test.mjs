import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { it, expect } from "vitest";
import { vault } from "./vault.cjs";
it("remembers only an explicit model, refuses a locked vault and clears on disconnect", () => {
  const dir = mkdtempSync(join(tmpdir(), "vibe-vault-"));
  try {
    const saved = { model: "model", provider: "Gemini", fast: "", key: "fixture-key" };
    const adapter = {
      isEncryptionAvailable: () => true,
      encryptString: (s) => Buffer.from(s).reverse(),
      decryptString: (b) => b.reverse().toString(),
    };
    const store = vault(dir, adapter);
    expect(store.load()).toBeNull();
    expect(() => store.store({ ...saved, provider: "other" })).toThrow();
    store.store({ ...saved, extra: "ignore" });
    const file = join(dir, "director.enc");
    expect(readFileSync(file).toString()).not.toContain(saved.key);
    expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(store.load()).toEqual(saved);
    adapter.isEncryptionAvailable = () => false;
    expect(() => store.store(saved)).toThrow();
    store.store(null);
    expect(store.load()).toBeNull();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

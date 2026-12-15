/* eslint-disable @typescript-eslint/no-require-imports */
const { writeFileSync, readFileSync, rmSync, renameSync } = require("node:fs");
const { join } = require("node:path");
const { randomUUID } = require("node:crypto");

function settings(value) {
  const { provider, model, fast, key } = value;
  if (
    !["OpenAI", "Anthropic", "Grok", "Gemini"].includes(provider) ||
    ![model, fast].every((id) => typeof id === "string" && /^[\w.:-]{0,100}$/.test(id)) ||
    !model ||
    typeof key !== "string" ||
    !key.trim() ||
    key.length > 512
  )
    throw Error("Invalid model configuration.");
  return { provider, model, fast, key };
}
function vault(folder, crypto) {
  const file = join(folder, "director.enc");
  return {
    load() {
      try {
        return settings(JSON.parse(crypto.decryptString(readFileSync(file))));
      } catch (e) {
        if (e.code === "ENOENT") return null;
        throw Error("Unlock your login keychain to use the saved model.");
      }
    },
    store(value) {
      if (value === null) {
        rmSync(file, { force: true });
        return;
      }
      if (!crypto.isEncryptionAvailable()) throw Error("Keychain unavailable.");
      const encrypted = crypto.encryptString(JSON.stringify(settings(value)));
      const tmp = file + "." + randomUUID();
      writeFileSync(tmp, encrypted, { flag: "wx", mode: 0o600 });
      renameSync(tmp, file);
    },
  };
}
module.exports = { vault };

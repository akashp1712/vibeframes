/* eslint-disable @typescript-eslint/no-require-imports */
// The utility process has a read-only runtime and a separate, writable project directory.
const { createServer } = require("node:http");
const { createRequire } = require("node:module");
const { join } = require("node:path");
const { readFileSync } = require("node:fs");

async function serve({ token, port, home }) {
  const root = process.cwd();
  const load = createRequire(join(root, "package.json"));
  const config = load("./.next/required-server-files.json").config;
  config.distDir = "./.next";
  config.turbopack = { root };
  config.outputFileTracingRoot = root;
  const host = "127.0.0.1";
  Object.assign(process.env, {
    NODE_ENV: "production",
    NEXT_TELEMETRY_DISABLED: "1",
    __NEXT_PRIVATE_STANDALONE_CONFIG: JSON.stringify(config),
    VIBEFRAMES_DATA_DIR: join(home, "Projects"),
    VIBEFRAMES_DB_URL: "file:" + join(home, "memory.db"),
    VF_STUDIO_BUNDLE: join(root, "renders/studio"),
    VF_WORKFLOW_BUNDLE: join(root, "renders/workflow"),
    PATH: [join(root, "tools"), "/opt/homebrew/bin", "/usr/local/bin", process.env.PATH].join(":"),
  });
  if (process.platform === "darwin") {
    process.env.CHROME_PATH = join(
      root,
      "browser",
      readFileSync(join(root, "browser-name"), "utf8").trim(),
    );
  }
  const next = load("next");
  const app = next({ dev: false, dir: root, hostname: host, port, conf: config });
  await app.prepare();
  const handle = app.getRequestHandler();
  const server = createServer((req, res) => {
    const address = host + ":" + server.address().port;
    if (
      !token ||
      req.headers.host !== address ||
      req.headers["x-vf-window"] !== token ||
      (req.method !== "GET" && req.method !== "HEAD" && req.headers.origin !== "http://" + address)
    ) {
      res.writeHead(403);
      res.end();
      return;
    }
    delete req.headers["x-vf-window"];
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self' blob: data:; font-src 'self' data:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    );
    handle(req, res);
  });
  await new Promise((resolve, reject) => server.once("error", reject).listen(port, host, resolve));
  return {
    port: server.address().port,
    close: async () => {
      server.closeAllConnections();
      server.close();
      await app.close();
    },
  };
}
module.exports = { serve };
if (process.parentPort)
  process.parentPort.once("message", async ({ data }) => {
    try {
      const runtime = await serve(data);
      process.parentPort.postMessage({ port: runtime.port });
    } catch (error) {
      console.error(error);
      process.exit(1);
    }
  });

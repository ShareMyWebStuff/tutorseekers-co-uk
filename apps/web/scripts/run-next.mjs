#!/usr/bin/env node
import net from "node:net";
import { spawn } from "node:child_process";

const command = process.argv[2];
if (!command || !["dev", "start"].includes(command)) {
  console.error("Usage: node scripts/run-next.mjs <dev|start>");
  process.exit(1);
}

const defaultPort = process.env.PORT ? Number.parseInt(process.env.PORT, 10) : 3000;
const host = process.env.HOSTNAME || "0.0.0.0";

function isPortAvailable(port, hostName) {
  return new Promise((resolve) => {
    const tester = net
      .createServer()
      .once("error", () => resolve(false))
      .once("listening", () => {
        tester.close(() => resolve(true));
      })
      .listen(port, hostName);
  });
}

async function resolvePort() {
  if (command !== "dev" || process.env.PORT) {
    return defaultPort;
  }

  for (let port = defaultPort; port < defaultPort + 20; port += 1) {
    // eslint-disable-next-line no-await-in-loop
    if (await isPortAvailable(port, host)) {
      return port;
    }
  }

  throw new Error(
    `Unable to find a free port between ${defaultPort} and ${defaultPort + 19}.`
  );
}

async function main() {
  const port = await resolvePort();
  if (!process.env.PORT && port !== defaultPort) {
    console.warn(
      `[web dev] Port ${defaultPort} is in use. Starting on ${port} instead.`
    );
  }

  const nextCommand = `npx next ${command} --hostname ${host} --port ${port}`;
  const child = spawn(nextCommand, {
    stdio: "inherit",
    env: process.env,
    shell: true
  });

  child.on("exit", (code) => {
    process.exit(code ?? 0);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

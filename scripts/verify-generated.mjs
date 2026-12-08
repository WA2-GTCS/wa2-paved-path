import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import net from "node:net";

const root = process.cwd();
const temporaryRoot = await mkdtemp(path.join(tmpdir(), "paved-path-integration-"));
let service;

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: "inherit", env: process.env });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(command + " " + args.join(" ") + " failed with exit code " + result.status);
}
async function availablePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Could not allocate a local test port.");
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return address.port;
}

try {
  run(process.execPath, [path.join(root, "dist/index.js"), "create", "integration-api", "--template", "node-api", "--directory", temporaryRoot], root);
  const generated = path.join(temporaryRoot, "integration-api");
  run("pnpm", ["install", "--no-frozen-lockfile"], generated);
  run("pnpm", ["test"], generated);
  run("pnpm", ["build"], generated);

  const port = await availablePort();
  service = spawn(process.execPath, ["dist/index.js"], { cwd: generated, env: { ...process.env, PORT: String(port) }, stdio: "inherit" });
  let health;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (service.exitCode !== null) throw new Error("Generated service exited before becoming healthy.");
    try {
      const response = await fetch("http://127.0.0.1:" + port + "/healthz");
      if (response.ok) { health = await response.json(); break; }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.deepEqual(health, { status: "ok" }, "Health endpoint must return status=ok.");
  const home = await fetch("http://127.0.0.1:" + port + "/");
  assert.equal(home.status, 200);
  assert.deepEqual(await home.json(), { service: "integration-api", message: "Service is running" });
  console.log("Generated-project integration verification passed.");
} finally {
  if (service && service.exitCode === null) {
    service.kill("SIGTERM");
    await new Promise((resolve) => service.once("exit", resolve));
  }
  await rm(temporaryRoot, { recursive: true, force: true });
}

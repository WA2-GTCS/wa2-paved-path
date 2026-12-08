import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const root = process.cwd();
const sandbox = await mkdtemp(path.join(tmpdir(), "paved-path-package-"));
function run(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, encoding: "utf8", stdio: "pipe", env: process.env });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error([command, ...args].join(" ") + " failed:\n" + result.stdout + "\n" + result.stderr);
  return result.stdout.trim();
}
try {
  const packOutput = run("npm", ["pack", "--json", "--pack-destination", sandbox]);
  const pack = JSON.parse(packOutput)[0];
  assert.equal(pack.name, "@wa2/paved-path");
  assert.equal(pack.version, "0.2.0");
  assert.ok(pack.files.some((file) => file.path === "LICENSE"), "MIT license must be in the package tarball");
  assert.ok(pack.files.some((file) => file.path === "dist/index.js"), "compiled CLI must be in the package tarball");

  const installPrefix = path.join(sandbox, "consumer");
  run("npm", ["install", "--prefix", installPrefix, "--ignore-scripts", path.join(sandbox, pack.filename)]);
  const cli = path.join(installPrefix, "node_modules", "@wa2", "paved-path", "dist", "index.js");

  assert.equal(run(process.execPath, [cli, "--version"]), "0.2.0");
  assert.match(run(process.execPath, [cli, "list"]), /node-api/);

  const generatedRoot = path.join(sandbox, "consumer-output");
  run(process.execPath, [cli, "create", "release-smoke-api", "--template", "node-api", "--directory", generatedRoot]);
  const generated = path.join(generatedRoot, "release-smoke-api");
  const metadata = JSON.parse(await readFile(path.join(generated, "package.json"), "utf8"));
  assert.equal(metadata.name, "release-smoke-api");
  assert.ok((await readFile(path.join(generated, "src", "index.ts"), "utf8")).includes("/healthz"));
  console.log("Packed 0.2.0 installed into a clean consumer prefix; CLI and generated-service smoke checks passed.");
} finally {
  await rm(sandbox, { recursive: true, force: true });
}

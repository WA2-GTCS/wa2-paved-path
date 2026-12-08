import { mkdir, lstat, realpath, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { getTemplate } from "./templates.mjs";
export function validateProjectName(name) {
  if (typeof name !== "string" || !/^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/.test(name)) throw new Error("Project name must be 1–50 lowercase letters/numbers with internal hyphens.");
}
function validateManifest(files) {
  const seen = new Set();
  for (const file of files) {
    if (!file || typeof file.path !== "string" || typeof file.content !== "string") throw new Error("Invalid template manifest entry.");
    const normalized = file.path.replaceAll("\\", "/");
    if (normalized.startsWith("/") || /^[A-Za-z]:/.test(normalized) || normalized.split("/").some(p => !p || p === "." || p === "..")) throw new Error("Unsafe template path: " + file.path);
    if (seen.has(normalized)) throw new Error("Duplicate template path: " + normalized);
    seen.add(normalized);
  }
}
async function statOrNull(p) { try { return await lstat(p); } catch (e) { if (e.code === "ENOENT") return null; throw e; } }
export async function generateProject({ name, template: templateId = "node-api", directory = ".", dryRun = false, force = false }) {
  validateProjectName(name);
  const template = getTemplate(templateId);
  if (!template) throw new Error('Unknown template "' + templateId + '". Run paved-path list.');
  const files = template.files(name); validateManifest(files);
  const requestedRoot = path.resolve(directory); await mkdir(requestedRoot, { recursive: true });
  const root = await realpath(requestedRoot), target = path.join(root, name);
  if (path.dirname(target) !== root) throw new Error("Resolved output path escapes selected directory.");
  const existing = await statOrNull(target);
  if (existing && !force) throw new Error("Destination already exists. Use --force to replace it.");
  if (existing && (existing.isSymbolicLink() || !existing.isDirectory())) throw new Error("Refusing to replace a symlink or non-directory destination.");
  if (dryRun) return { target, files: files.map(f => f.path), written: false };
  const nonce = randomUUID(), staging = path.join(root, ".paved-path-stage-" + nonce), backup = path.join(root, ".paved-path-backup-" + nonce);
  let movedExisting = false, published = false;
  try {
    await mkdir(staging, { mode: 0o700 });
    for (const file of files) {
      const destination = path.resolve(staging, file.path);
      if (!destination.startsWith(staging + path.sep)) throw new Error("Unsafe template path: " + file.path);
      const parts = path.relative(staging, destination).split(path.sep); let current = staging;
      for (const segment of parts.slice(0, -1)) {
        current = path.join(current, segment); await mkdir(current, { recursive: true, mode: 0o700 });
        const info = await lstat(current); if (info.isSymbolicLink() || !info.isDirectory()) throw new Error("Unsafe staging path.");
      }
      await writeFile(destination, file.content, { encoding: "utf8", flag: "wx", mode: 0o600 });
    }
    const latest = await statOrNull(target);
    if (latest && (latest.isSymbolicLink() || !latest.isDirectory())) throw new Error("Destination changed to a symlink or non-directory during generation.");
    if (latest && !force) throw new Error("Destination appeared during generation; refusing to overwrite.");
    if (latest) { await rename(target, backup); movedExisting = true; }
    try { await rename(staging, target); published = true; }
    catch (error) { if (movedExisting) { await rename(backup, target); movedExisting = false; } throw error; }
    if (movedExisting) { await rm(backup, { recursive: true, force: true }); movedExisting = false; }
    return { target, files: files.map(f => f.path), written: true };
  } finally {
    if (!published) await rm(staging, { recursive: true, force: true });
    if (movedExisting) {
      const targetNow = await statOrNull(target);
      if (!published && !targetNow) {
        // If rollback itself fails, leave the backup untouched for manual recovery.
        await rename(backup, target);
        movedExisting = false;
      } else if (published) {
        await rm(backup, { recursive: true, force: true });
        movedExisting = false;
      }
    }
  }
}

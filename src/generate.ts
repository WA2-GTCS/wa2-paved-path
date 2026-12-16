import { lstat, mkdir, mkdtemp, realpath, rename, rm, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { getTemplate, type TemplateFile } from "./templates.js";

export interface GenerateOptions { name: string; template: string; directory: string; dryRun?: boolean; force?: boolean }

export function validateProjectName(name: string): void {
  if (!/^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/.test(name)) {
    throw new Error("Use a 1–50 character lowercase package name with internal hyphens only.");
  }
}

export function validateTemplateFiles(files: TemplateFile[]): void {
  const paths = new Set<string>();
  for (const file of files) {
    if (!file.path || file.path.includes("\\") || path.posix.isAbsolute(file.path)) {
      throw new Error("Unsafe template path: " + file.path);
    }
    const parts = file.path.split("/");
    if (parts.some((part) => !part || part === "." || part === "..")) {
      throw new Error("Unsafe template path: " + file.path);
    }
    const normalized = path.posix.normalize(file.path);
    if (normalized !== file.path || paths.has(normalized)) {
      throw new Error("Duplicate or non-canonical template path: " + file.path);
    }
    paths.add(normalized);
  }
  for (const filePath of paths) {
    const parts = filePath.split("/");
    for (let i = 1; i < parts.length; i += 1) {
      const parent = parts.slice(0, i).join("/");
      if (paths.has(parent)) throw new Error("Template file/directory collision: " + parent);
    }
  }
}

async function inspectDestination(target: string): Promise<boolean> {
  try {
    const info = await lstat(target);
    if (info.isSymbolicLink()) throw new Error("Destination is a symbolic link; refusing to write through or replace it.");
    if (!info.isDirectory()) throw new Error("Destination exists and is not a directory.");
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Destination")) throw error;
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}

/** Stage all files before promotion; preserve recovery data if rollback fails. */
export async function generateProject(options: GenerateOptions) {
  validateProjectName(options.name);
  const template = getTemplate(options.template);
  if (!template) throw new Error("Unknown template. Run paved-path list.");

  const requestedRoot = path.resolve(options.directory);
  const requestedTarget = path.join(requestedRoot, options.name);
  const files = template.files(options.name);
  validateTemplateFiles(files);

  // Dry-run must be read-only, including when its output parent does not exist.
  if (options.dryRun) {
    const exists = await inspectDestination(requestedTarget);
    if (exists && !options.force) throw new Error("Destination exists; pass --force to replace it.");
    return { target: requestedTarget, files: files.map((file) => file.path), written: false };
  }

  await mkdir(requestedRoot, { recursive: true });
  const root = await realpath(requestedRoot);
  const target = path.join(root, options.name);
  if (path.dirname(target) !== root) throw new Error("Output path escapes selected directory.");

  const exists = await inspectDestination(target);
  if (exists && !options.force) throw new Error("Destination exists; pass --force to replace it.");

  const staging = await mkdtemp(path.join(root, "." + options.name + ".paved-path-"));
  let backup: string | undefined;
  let committed = false;
  let cleanupWarning: string | undefined;

  try {
    for (const file of files) {
      const destination = path.resolve(staging, ...file.path.split("/"));
      if (!destination.startsWith(staging + path.sep)) throw new Error("Unsafe template path: " + file.path);
      await mkdir(path.dirname(destination), { recursive: true });
      await writeFile(destination, file.content, { encoding: "utf8", flag: "wx" });
    }

    if (exists) {
      backup = path.join(root, "." + options.name + ".backup-" + randomUUID());
      await rename(target, backup);
    }

    try {
      await rename(staging, target);
      committed = true;
    } catch (promotionError) {
      if (backup) {
        try {
          await rename(backup, target);
          backup = undefined;
        } catch (rollbackError) {
          throw new AggregateError(
            [promotionError, rollbackError],
            "Promotion failed and rollback could not restore the previous project. Recovery backup retained at: " + backup
          );
        }
      }
      throw promotionError;
    }

    if (backup) {
      try {
        await rm(backup, { recursive: true });
        backup = undefined;
      } catch {
        cleanupWarning = "Project created, but the previous backup could not be removed: " + backup;
      }
    }

    return {
      target,
      files: files.map((file) => file.path),
      written: true,
      ...(cleanupWarning ? { cleanupWarning } : {})
    };
  } finally {
    if (!committed) await rm(staging, { recursive: true, force: true });
    // Do not remove a backup after failed rollback: it is recovery data.
  }
}

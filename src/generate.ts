import { access, lstat, mkdir, mkdtemp, realpath, rename, rm, writeFile } from "node:fs/promises";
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

/** Stage all files first, then promote the complete tree by same-filesystem rename. */
export async function generateProject(options: GenerateOptions) {
  validateProjectName(options.name);
  const template = getTemplate(options.template);
  if (!template) throw new Error("Unknown template. Run paved-path list.");

  await mkdir(options.directory, { recursive: true });
  const root = await realpath(options.directory);
  const target = path.join(root, options.name);
  if (path.dirname(target) !== root) throw new Error("Output path escapes selected directory.");

  const exists = await inspectDestination(target);
  if (exists && !options.force) throw new Error("Destination exists; pass --force to replace it.");

  const files = template.files(options.name);
  validateTemplateFiles(files);
  if (options.dryRun) return { target, files: files.map((file) => file.path), written: false };

  const staging = await mkdtemp(path.join(root, "." + options.name + ".paved-path-"));
  let backup: string | undefined;
  let committed = false;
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
    } catch (error) {
      if (backup) await rename(backup, target);
      backup = undefined;
      throw error;
    }
    if (backup) {
      await rm(backup, { recursive: true, force: true });
      backup = undefined;
    }
    return { target, files: files.map((file) => file.path), written: true };
  } finally {
    if (!committed) await rm(staging, { recursive: true, force: true });
    // If cleanup itself fails, preserve the backup for manual recovery.
    if (backup) void access(backup);
  }
}

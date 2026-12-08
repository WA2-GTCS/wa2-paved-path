import { describe, it, expect } from "vitest";
import { mkdtemp, mkdir, rm, symlink, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { generateProject, validateProjectName, validateTemplateFiles } from "./generate.js";

describe("project-name validation", () => {
  it("accepts lowercase kebab case", () => expect(() => validateProjectName("orders-api")).not.toThrow());
  it("rejects traversal, uppercase, and invalid punctuation", () => {
    expect(() => validateProjectName("../escape")).toThrow();
    expect(() => validateProjectName("Orders_API")).toThrow();
    expect(() => validateProjectName("-leading")).toThrow();
  });
});

describe("template manifest validation", () => {
  it("rejects traversal and Windows separator paths", () => {
    expect(() => validateTemplateFiles([{ path: "../outside", content: "x" }])).toThrow("Unsafe");
    expect(() => validateTemplateFiles([{ path: "src\\escape", content: "x" }])).toThrow("Unsafe");
  });
  it("rejects duplicate paths and file/directory collisions", () => {
    expect(() => validateTemplateFiles([{ path: "a.txt", content: "x" }, { path: "a.txt", content: "y" }])).toThrow("Duplicate");
    expect(() => validateTemplateFiles([{ path: "src", content: "x" }, { path: "src/index.ts", content: "y" }])).toThrow("collision");
  });
});

describe("project generation", () => {
  it("previews without creating a destination", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "paved-path-"));
    try {
      const result = await generateProject({ name: "demo-api", template: "node-api", directory: root, dryRun: true });
      expect(result.written).toBe(false);
      expect(result.files).toContain("src/index.ts");
      await expect(readFile(path.join(root, "demo-api", "package.json"))).rejects.toMatchObject({ code: "ENOENT" });
    } finally { await rm(root, { recursive: true, force: true }); }
  });

  it("refuses an existing destination unless force is explicit", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "paved-path-"));
    try {
      await mkdir(path.join(root, "demo-api"));
      await expect(generateProject({ name: "demo-api", template: "node-api", directory: root })).rejects.toThrow("pass --force");
    } finally { await rm(root, { recursive: true, force: true }); }
  });

  it("refuses a destination symlink even with force", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "paved-path-"));
    const outside = await mkdtemp(path.join(tmpdir(), "paved-outside-"));
    try {
      await symlink(outside, path.join(root, "demo-api"), "dir");
      await expect(generateProject({ name: "demo-api", template: "node-api", directory: root, force: true })).rejects.toThrow("symbolic link");
      await expect(readFile(path.join(outside, "package.json"))).rejects.toMatchObject({ code: "ENOENT" });
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(outside, { recursive: true, force: true });
    }
  });

  it("replaces an existing directory after staging is complete", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "paved-path-"));
    try {
      const target = path.join(root, "demo-api");
      await mkdir(target);
      await writeFile(path.join(target, "old.txt"), "old");
      const result = await generateProject({ name: "demo-api", template: "node-api", directory: root, force: true });
      expect(result.written).toBe(true);
      await expect(readFile(path.join(target, "old.txt"))).rejects.toMatchObject({ code: "ENOENT" });
      expect(await readFile(path.join(target, "package.json"), "utf8")).toContain('"name": "demo-api"');
    } finally { await rm(root, { recursive: true, force: true }); }
  });
});

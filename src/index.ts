#!/usr/bin/env node
import { Command } from "commander";
import * as p from "@clack/prompts";
import { templates } from "./templates.js";
import { generateProject } from "./generate.js";

const cli = new Command()
  .name("paved-path")
  .description("WA² secure-by-default service scaffolding")
  .version("0.2.0");

cli.command("list")
  .description("List available templates")
  .action(() => templates.forEach((template) =>
    console.log(template.id.padEnd(12), template.title, "—", template.description)
  ));

cli.command("create")
  .description("Generate a service")
  .argument("[name]")
  .option("-t, --template <id>", "template", "node-api")
  .option("-d, --directory <path>", "output parent", ".")
  .option("--dry-run", "preview without writing")
  .option("--force", "replace an existing destination")
  .action(async (name, options) => {
    let projectName = name;
    if (!projectName) {
      const answer = await p.text({
        message: "Service name",
        placeholder: "orders-api",
        validate: (value) => /^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/.test(value)
          ? undefined
          : "Use lowercase letters, numbers and internal hyphens."
      });
      if (p.isCancel(answer)) {
        p.cancel("Cancelled");
        process.exitCode = 1;
        return;
      }
      projectName = answer;
    }
    try {
      const result = await generateProject({
        name: projectName,
        template: options.template,
        directory: options.directory,
        dryRun: options.dryRun,
        force: options.force
      });
      console.log(options.dryRun ? "Preview:" : "Created:", result.target);
      result.files.forEach((file) => console.log(" -", file));
    } catch (error) {
      p.log.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    }
  });

await cli.parseAsync();

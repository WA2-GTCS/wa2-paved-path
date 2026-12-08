#!/usr/bin/env node
import { templates } from "./templates.mjs";
import { generateProject } from "./generator.mjs";
const args=process.argv.slice(2), command=args.shift();
function option(flag,fallback){const i=args.indexOf(flag);if(i<0)return fallback;const value=args[i+1];if(!value||value.startsWith("-"))throw new Error("Expected value after "+flag);args.splice(i,2);return value;}
async function main(){
 if(command==="--version"||command==="-v"){console.log("0.1.0");return;}
 if(command==="list"){for(const t of templates)console.log(t.id.padEnd(12),t.title,"—",t.description,"(v"+t.version+")");return;}
 if(command!=="create")throw new Error("Usage: paved-path list | create <name> [--template <id>] [--directory <path>] [--dry-run] [--force]");
 const name=args.shift(),template=option("--template","node-api"),directory=option("--directory",".");
 const dryRun=args.includes("--dry-run"),force=args.includes("--force"),unknown=args.filter(a=>a!=="--dry-run"&&a!=="--force");
 if(unknown.length)throw new Error("Unknown arguments: "+unknown.join(" "));
 if(!name)throw new Error("A project name is required.");
 const result=await generateProject({name,template,directory,dryRun,force});
 console.log(dryRun?"Preview:":"Created:",result.target);for(const file of result.files)console.log("  •",file);
}
main().catch(e=>{console.error("paved-path: "+e.message);process.exitCode=1;});

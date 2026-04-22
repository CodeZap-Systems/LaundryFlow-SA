#!/usr/bin/env node
const { spawnSync } = require("child_process");

const checks = [];

function runCheck(name, command, args) {
  const result = spawnSync(command, args, { stdio: "pipe", shell: true, encoding: "utf-8" });
  const passed = result.status === 0;
  checks.push({ name, passed, code: result.status, stdout: result.stdout || "", stderr: result.stderr || "" });
}

function printSummary() {
  console.log("\nLaunch Gate Summary");
  console.log("===================");
  for (const c of checks) {
    console.log(`${c.passed ? "PASS" : "FAIL"} - ${c.name}`);
    if (!c.passed) {
      const detail = (c.stderr || c.stdout || "").trim();
      if (detail) {
        console.log(detail.split("\n").slice(0, 12).join("\n"));
      }
      console.log("---");
    }
  }

  const failed = checks.filter((c) => !c.passed);
  if (failed.length > 0) {
    console.log("NO-GO: unresolved launch blockers remain");
    process.exit(1);
  }

  console.log("GO: launch gate checks passed");
  process.exit(0);
}

runCheck("Environment validation", "npm", ["run", "validate:env"]);
runCheck("Build", "npm", ["run", "build"]);
runCheck("Baseline smoke", "npm", ["run", "smoke"]);
runCheck("Authenticated smoke", "npm", ["run", "smoke:auth"]);
runCheck("Admin login smoke", "npm", ["run", "smoke:admin"]);
runCheck("Backup restore verification", "npm", ["run", "backup:verify"]);

printSummary();

#!/usr/bin/env node

const { spawn, spawnSync } = require("child_process");
const path = require("path");

const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const projectRoot = path.join(__dirname, "..");
const nodeCommand = process.execPath;
const port = String(process.env.TEST_PORT || process.env.PORT || "3016");
const baseUrl = process.env.BASE_URL || `http://127.0.0.1:${port}`;
const checks = [];

function record(name, ok, details = "") {
  checks.push({ name, ok, details });
  return ok;
}

function runNpmScript(scriptName, env = {}) {
  const result = spawnSync(npmCommand, ["run", scriptName], {
    cwd: projectRoot,
    env: { ...process.env, ...env },
    stdio: "pipe",
    encoding: "utf-8",
  });

  const ok = result.status === 0;
  const details = (result.stderr || result.stdout || "").trim();
  record(scriptName, ok, ok ? "" : details.split("\n").slice(0, 10).join("\n"));
  return ok;
}

function runNodeScript(checkName, scriptFile, env = {}) {
  const result = spawnSync(nodeCommand, [path.join(projectRoot, "scripts", scriptFile)], {
    cwd: projectRoot,
    env: { ...process.env, ...env },
    stdio: "pipe",
    encoding: "utf-8",
  });

  const ok = result.status === 0;
  const details = (result.stderr || result.stdout || "").trim();
  record(checkName, ok, ok ? "" : details.split("\n").slice(0, 14).join("\n"));
  return ok;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServer(url, timeoutMs = 20000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const res = await fetch(`${url}/health`);
      if (res.ok) return true;
    } catch {
      // keep polling
    }
    await wait(500);
  }
  return false;
}

function printSummary() {
  console.log("\nAlternate Port Test Summary");
  console.log("===========================");
  for (const c of checks) {
    console.log(`${c.ok ? "PASS" : "FAIL"} - ${c.name}`);
    if (!c.ok && c.details) {
      console.log(c.details);
      console.log("---");
    }
  }

  const failed = checks.filter((c) => !c.ok);
  if (failed.length > 0) {
    console.log("\nResult: FAIL");
    process.exit(1);
  }

  console.log("\nResult: PASS");
  process.exit(0);
}

async function main() {
  const serverPath = path.join(projectRoot, "dist", "server.js");

  const server = spawn("node", [serverPath], {
    cwd: projectRoot,
    env: {
      ...process.env,
      PORT: port,
    },
    stdio: "pipe",
  });

  let startupOutput = "";
  server.stdout.on("data", (d) => {
    startupOutput += d.toString();
  });
  server.stderr.on("data", (d) => {
    startupOutput += d.toString();
  });

  try {
    const started = await waitForServer(baseUrl);
    record("server startup", started, started ? "" : startupOutput || "server did not become healthy in time");

    if (!started) {
      printSummary();
      return;
    }

    runNodeScript("smoke", "smoke.js", { BASE_URL: baseUrl, SMOKE_USER: "", SMOKE_PASS: "" });
    runNodeScript("smoke:auth", "smoke-auth.js", { BASE_URL: baseUrl });

    const derivedAdminEmail = process.env.ADMIN_EMAIL || "";
    const derivedAdminPassword = process.env.ADMIN_PASSWORD || "";
    const hasAdminCreds = Boolean((process.env.ADMIN_PHONE || derivedAdminEmail) && derivedAdminPassword);
    if (hasAdminCreds) {
      runNodeScript("smoke:admin", "smoke-admin-login.js", {
        BASE_URL: baseUrl,
        ADMIN_EMAIL: derivedAdminEmail,
        ADMIN_PASSWORD: derivedAdminPassword,
      });
    } else {
      record("smoke:admin", true, "skipped (set explicit ADMIN_PHONE/ADMIN_EMAIL with ADMIN_PASSWORD)");
    }
  } finally {
    if (!server.killed) {
      server.kill();
      await wait(500);
    }
  }

  printSummary();
}

main().catch((error) => {
  console.error("run-tests-on-port failed", error);
  process.exit(1);
});

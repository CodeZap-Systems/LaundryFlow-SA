#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const { spawn, spawnSync } = require("child_process");

const checks = [];
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";

function record(label, ok, details = "") {
  checks.push({ label, ok, details });
  return ok;
}

function runNpmScript(label, scriptName, extraEnv = {}) {
  const result = spawnSync(npmCommand, ["run", scriptName], {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, ...extraEnv },
    encoding: "utf-8",
    stdio: "pipe",
    shell: true,
  });

  if (result.status === 0) {
    return record(label, true);
  }

  return record(label, false, (result.stderr || result.stdout || "").trim());
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServer(baseUrl, timeoutMs = 15000) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) {
        return true;
      }
    } catch {
      // keep polling until timeout
    }

    await wait(500);
  }

  return false;
}

function summarize() {
  console.log("\nProduction Gate Summary");
  console.log("=======================");

  for (const check of checks) {
    console.log(`${check.ok ? "PASS" : "FAIL"} - ${check.label}`);
    if (!check.ok && check.details) {
      console.log(check.details.split("\n").slice(0, 12).join("\n"));
      console.log("---");
    }
  }

  const failed = checks.filter((check) => !check.ok);
  if (failed.length > 0) {
    console.log("NO-GO: production blockers remain");
    process.exit(1);
  }

  console.log("GO: production launch gate checks passed");
  process.exit(0);
}

async function main() {
  const projectRoot = path.join(__dirname, "..");
  const distServerPath = path.join(projectRoot, "dist", "server.js");
  const envFilePath = path.join(projectRoot, ".env");
  const baseUrl = process.env.BASE_URL || "http://127.0.0.1:3014";
  const port = new URL(baseUrl).port || "3014";

  runNpmScript("Environment validation", "validate:env");
  runNpmScript("Build", "build");
  record(
    "Compiled server artifact exists",
    fs.existsSync(distServerPath),
    distServerPath,
  );

  if (process.env.DATABASE_URL) {
    runNpmScript("Azure PostgreSQL connection test", "test:db");
  }

  const jwtSecret = process.env.JWT_SECRET || "";
  record(
    "JWT secret length is at least 32 characters",
    jwtSecret.length >= 32,
    `JWT_SECRET length=${jwtSecret.length}`,
  );

  if (fs.existsSync(envFilePath)) {
    const envContent = fs.readFileSync(envFilePath, "utf-8").toLowerCase();
    const placeholders = ["replace_with_", "changeme", "example", "your_"];
    const foundPlaceholder = placeholders.find((entry) =>
      envContent.includes(entry),
    );
    record(
      "Environment file has no placeholder values",
      !foundPlaceholder,
      foundPlaceholder ? `Found placeholder token: ${foundPlaceholder}` : "",
    );
  }

  const serverProcess = spawn("node", [distServerPath], {
    cwd: projectRoot,
    env: {
      ...process.env,
      PORT: port,
      LOG_LEVEL: process.env.LOG_LEVEL || "error",
    },
    stdio: "pipe",
  });

  let serverOutput = "";
  serverProcess.stdout.on("data", (chunk) => {
    serverOutput += chunk.toString();
  });
  serverProcess.stderr.on("data", (chunk) => {
    serverOutput += chunk.toString();
  });

  try {
    const started = await waitForServer(baseUrl);
    record(
      "Server boots successfully for smoke checks",
      started,
      started ? "" : serverOutput.trim(),
    );

    if (started) {
      runNpmScript("Baseline smoke", "smoke", { BASE_URL: baseUrl });
      runNpmScript("Authenticated smoke", "smoke:auth", { BASE_URL: baseUrl });
      runNpmScript("Admin login smoke", "smoke:admin", { BASE_URL: baseUrl });
    }
  } finally {
    if (!serverProcess.killed) {
      serverProcess.kill();
      await wait(500);
    }
  }

  const pgRestoreCommand = process.platform === "win32" ? "where" : "which";
  const pgRestoreCheck = spawnSync(pgRestoreCommand, ["pg_restore"], {
    cwd: projectRoot,
    encoding: "utf-8",
    stdio: "pipe",
    shell: false,
  });
  record(
    "pg_restore available for backup verification",
    pgRestoreCheck.status === 0,
    (
      pgRestoreCheck.stderr ||
      pgRestoreCheck.stdout ||
      "pg_restore not found"
    ).trim(),
  );

  record(
    "Production deployment checklist exists",
    fs.existsSync(path.join(__dirname, "PRODUCTION-DEPLOYMENT.md")),
    "scripts/PRODUCTION-DEPLOYMENT.md",
  );
  record(
    "ISO 27001 evidence checklist exists",
    fs.existsSync(path.join(__dirname, "iso27001-evidence-checklist.md")),
    "scripts/iso27001-evidence-checklist.md",
  );

  summarize();
}

main().catch((error) => {
  console.error("Production gate execution failed", error);
  process.exit(1);
});

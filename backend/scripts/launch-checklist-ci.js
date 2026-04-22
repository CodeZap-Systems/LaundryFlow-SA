#!/usr/bin/env node

const { spawnSync } = require("child_process");
const path = require("path");

const rootDir = path.join(__dirname, "..");
const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
const npxCmd = process.platform === "win32" ? "npx.cmd" : "npx";

function parseArgs(argv) {
  const args = {};
  for (const arg of argv) {
    if (!arg.startsWith("--")) continue;
    const [key, value] = arg.slice(2).split("=");
    args[key] = value === undefined ? "true" : value;
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const product = String(args.product || "all").toLowerCase();
const includeShared =
  String(args["include-shared"] || "false").toLowerCase() === "true";
const json = String(args.json || "false").toLowerCase() === "true";

const checks = {
  shared: [
    {
      id: "build",
      label: "Backend build",
      runner: npmCmd,
      command: ["run", "build"],
    },
    {
      id: "integration",
      label: "Full integration suite",
      runner: npxCmd,
      command: ["jest", "tests/integration", "--runInBand"],
    },
  ],
  laundryflow: [
    {
      id: "orders",
      label: "Orders integration",
      runner: npxCmd,
      command: [
        "jest",
        "tests/integration/orders.integration.test.js",
        "--runInBand",
      ],
    },
    {
      id: "payments",
      label: "Payments integration",
      runner: npxCmd,
      command: [
        "jest",
        "tests/integration/payments.integration.test.js",
        "--runInBand",
      ],
    },
    {
      id: "dropoff-payment",
      label: "Dropoff payment integration",
      runner: npxCmd,
      command: [
        "jest",
        "tests/integration/dropoff-payment.integration.test.js",
        "--runInBand",
      ],
    },
    {
      id: "smoke-auth",
      label: "Authenticated smoke",
      runner: npmCmd,
      command: ["run", "smoke:auth"],
    },
    {
      id: "smoke-admin",
      label: "Admin login smoke",
      runner: npmCmd,
      command: ["run", "smoke:admin"],
    },
  ],
  beautyflow: [
    {
      id: "idor",
      label: "Cross-tenant IDOR suite",
      runner: npxCmd,
      command: [
        "jest",
        "tests/integration/verticals-idor.integration.test.js",
        "--runInBand",
      ],
    },
    {
      id: "smoke",
      label: "Vertical auth smoke",
      runner: npxCmd,
      command: [
        "jest",
        "tests/integration/verticals-smoke.integration.test.js",
        "--runInBand",
      ],
    },
  ],
  serviceflow: [
    {
      id: "idor",
      label: "Cross-tenant IDOR suite",
      runner: npxCmd,
      command: [
        "jest",
        "tests/integration/verticals-idor.integration.test.js",
        "--runInBand",
      ],
    },
    {
      id: "smoke",
      label: "Vertical auth smoke",
      runner: npxCmd,
      command: [
        "jest",
        "tests/integration/verticals-smoke.integration.test.js",
        "--runInBand",
      ],
    },
  ],
  washflow: [
    {
      id: "queue",
      label: "Washflow queue integration",
      runner: npxCmd,
      command: [
        "jest",
        "tests/integration/washflow-queue.integration.test.js",
        "--runInBand",
      ],
    },
    {
      id: "extended",
      label: "Washflow extended integration",
      runner: npxCmd,
      command: [
        "jest",
        "tests/integration/washflow-extended.integration.test.js",
        "--runInBand",
      ],
    },
    {
      id: "idor",
      label: "Cross-tenant IDOR suite",
      runner: npxCmd,
      command: [
        "jest",
        "tests/integration/verticals-idor.integration.test.js",
        "--runInBand",
      ],
    },
  ],
  estateflow: [
    {
      id: "smoke",
      label: "Vertical auth smoke",
      runner: npxCmd,
      command: [
        "jest",
        "tests/integration/verticals-smoke.integration.test.js",
        "--runInBand",
      ],
    },
    {
      id: "tenant-isolation",
      label: "EstateFlow tenant isolation & IDOR",
      runner: npxCmd,
      command: [
        "jest",
        "tests/integration/estateflow-idor-tenant.integration.test.js",
        "--runInBand",
      ],
    },
  ],
  sigadoc: [
    {
      id: "idor",
      label: "SigaDoc cross-tenant protection",
      runner: npxCmd,
      command: [
        "jest",
        "tests/integration/verticals-idor.integration.test.js",
        "--runInBand",
      ],
    },
    {
      id: "e2e-signing",
      label: "SigaDoc E2E signing workflow",
      runner: npxCmd,
      command: [
        "jest",
        "tests/integration/sigadoc-e2e.integration.test.js",
        "--runInBand",
      ],
    },
  ],
};

function selectedProducts() {
  if (product === "all") {
    return [
      "laundryflow",
      "beautyflow",
      "serviceflow",
      "washflow",
      "estateflow",
      "sigadoc",
    ];
  }

  if (!checks[product]) {
    console.error(`Unknown product: ${product}`);
    process.exit(2);
  }

  return [product];
}

function runCheck(productName, check) {
  const result = spawnSync(check.runner, check.command, {
    cwd: rootDir,
    encoding: "utf-8",
    stdio: "pipe",
    shell: true,
    env: process.env,
  });

  const ok = result.status === 0;
  const output = (
    result.error?.message ||
    result.stderr ||
    result.stdout ||
    ""
  ).trim();
  return {
    product: productName,
    id: check.id,
    label: check.label,
    status: ok ? "PASS" : "FAIL",
    exitCode: result.status,
    command: [check.runner, ...check.command].join(" "),
    detail: ok ? "" : output.split("\n").slice(0, 12).join("\n"),
  };
}

function printHuman(results) {
  console.log("\nLaunch Checklist CI Results");
  console.log("===========================");
  for (const row of results) {
    console.log(`${row.status} - ${row.product} - ${row.label}`);
    console.log(`  ${row.command}`);
    if (row.detail) {
      console.log(row.detail);
      console.log("---");
    }
  }

  const failed = results.filter((row) => row.status === "FAIL");
  console.log(`Executed: ${results.length}`);
  console.log(`Failed: ${failed.length}`);
}

function main() {
  const products = selectedProducts();
  const results = [];

  if (includeShared) {
    for (const check of checks.shared) {
      results.push(runCheck("shared", check));
    }
  }

  for (const productName of products) {
    for (const check of checks[productName]) {
      results.push(runCheck(productName, check));
    }
  }

  if (json) {
    console.log(JSON.stringify({ product, includeShared, results }, null, 2));
  } else {
    printHuman(results);
  }

  const failed = results.some((row) => row.status === "FAIL");
  process.exit(failed ? 1 : 0);
}

main();

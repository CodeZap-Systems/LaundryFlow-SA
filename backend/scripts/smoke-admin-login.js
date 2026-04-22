#!/usr/bin/env node

const prisma = require("../src/client");

(async () => {
  const base = process.env.BASE_URL || "http://localhost:3001";
  const api = `${base}/api`;

  const email =
    process.env.ADMIN_EMAIL ||
    (process.env.SMOKE_USER && process.env.SMOKE_USER.includes("@")
      ? process.env.SMOKE_USER
      : null);
  const password =
    process.env.ADMIN_PASSWORD || process.env.SMOKE_PASS || "admin123456";
  let phone =
    process.env.ADMIN_PHONE || process.env.SMOKE_ADMIN_PHONE || "+27100000000";

  if (!phone && email) {
    const userByEmail = await prisma.user
      .findUnique({ where: { email } })
      .catch(() => null);
    if (userByEmail && userByEmail.phone) {
      phone = userByEmail.phone;
    }
  }

  if (!phone || !password) {
    console.error(
      "Missing admin credentials. Provide ADMIN_PHONE + ADMIN_PASSWORD or ADMIN_EMAIL/SMOKE_USER + ADMIN_PASSWORD/SMOKE_PASS.",
    );
    process.exit(1);
  }

  const res = await fetch(`${api}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, password }),
  });

  const body = await res.json().catch(() => ({}));
  if (
    res.status !== 200 ||
    !body.token ||
    !body.user ||
    body.user.role !== "ADMIN"
  ) {
    console.error("Admin login smoke failed", { status: res.status, body });
    process.exit(1);
  }

  console.log("Admin login smoke passed");
})()
  .catch((error) => {
    console.error(
      "Admin login smoke failed",
      error && error.message ? error.message : error,
    );
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

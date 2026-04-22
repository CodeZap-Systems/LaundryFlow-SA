#!/usr/bin/env node
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const prisma = require("../src/client");

dotenv.config();

async function main() {
  const phone = process.env.ADMIN_PHONE;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || "Platform Admin";
  const email = process.env.ADMIN_EMAIL || null;

  if (!phone || !password) {
    console.error("Missing ADMIN_PHONE or ADMIN_PASSWORD");
    process.exit(1);
  }

  if (password.length < 8) {
    console.error("ADMIN_PASSWORD must be at least 8 characters");
    process.exit(1);
  }

  const hashed = await bcrypt.hash(
    password,
    Number(process.env.BCRYPT_ROUNDS || 10),
  );

  const existing = await prisma.user.findUnique({ where: { phone } });

  if (!existing) {
    const created = await prisma.user.create({
      data: {
        name,
        phone,
        email,
        password: hashed,
        role: "ADMIN",
      },
    });
    console.log(`Created admin user: ${created.id}`);
    return;
  }

  const updated = await prisma.user.update({
    where: { phone },
    data: {
      name,
      email: email || existing.email,
      password: hashed,
      role: "ADMIN",
    },
  });

  console.log(`Updated admin user: ${updated.id}`);
}

main()
  .catch((err) => {
    console.error("Failed to ensure admin user", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

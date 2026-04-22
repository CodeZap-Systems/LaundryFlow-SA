#!/usr/bin/env node
const path = require("path");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const prisma = require("../../src/client");

dotenv.config({ path: path.join(__dirname, "..", "..", ".env") });

const ADMIN_PHONE = process.env.SIGADOC_ADMIN_PHONE || "+27000000001";
const ADMIN_PASSWORD = process.env.SIGADOC_ADMIN_PASSWORD || "SigadocAdmin123!";
const ADMIN_NAME = process.env.SIGADOC_ADMIN_NAME || "SigaDoc Test Admin";
const ADMIN_EMAIL =
  process.env.SIGADOC_ADMIN_EMAIL || "sigadoc-admin@example.com";
const BUSINESS_NAME =
  process.env.SIGADOC_BUSINESS_NAME || "SigaDoc Sandbox Business";

async function ensureUser() {
  const hashedPassword = await bcrypt.hash(
    ADMIN_PASSWORD,
    Number(process.env.BCRYPT_ROUNDS || 10),
  );
  const existing = await prisma.user.findUnique({
    where: { phone: ADMIN_PHONE },
  });

  if (!existing) {
    return prisma.user.create({
      data: {
        name: ADMIN_NAME,
        phone: ADMIN_PHONE,
        email: ADMIN_EMAIL,
        password: hashedPassword,
        role: "ADMIN",
      },
    });
  }

  return prisma.user.update({
    where: { id: existing.id },
    data: {
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: hashedPassword,
      role: "ADMIN",
    },
  });
}

async function ensureBusinessWithUser(userId) {
  const existingBusiness = await prisma.business.findFirst({
    where: { name: BUSINESS_NAME },
    include: { users: { select: { id: true } } },
  });

  if (!existingBusiness) {
    return prisma.business.create({
      data: {
        name: BUSINESS_NAME,
        vertical: "sigadoc",
        users: { connect: [{ id: userId }] },
      },
      include: { users: { select: { id: true } } },
    });
  }

  const alreadyLinked = existingBusiness.users.some((u) => u.id === userId);
  if (!alreadyLinked) {
    await prisma.business.update({
      where: { id: existingBusiness.id },
      data: {
        users: { connect: [{ id: userId }] },
      },
    });
  }

  return prisma.business.findUnique({
    where: { id: existingBusiness.id },
    include: { users: { select: { id: true } } },
  });
}

async function main() {
  const user = await ensureUser();
  const business = await ensureBusinessWithUser(user.id);

  const output = {
    success: true,
    admin: {
      id: user.id,
      phone: ADMIN_PHONE,
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    },
    business: {
      id: business.id,
      name: business.name,
      userCount: business.users.length,
    },
  };

  console.log(JSON.stringify(output, null, 2));
}

main()
  .catch((error) => {
    console.error("[sigadoc:seed] failed", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

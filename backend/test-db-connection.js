const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  try {
    console.log("🔄 Testing database connection...");
    const result = await prisma.$queryRaw`SELECT 1 as connection_test`;
    console.log("✅ Database connected!", result);

    console.log("\n🔄 Checking business table...");
    const businesses = await prisma.business.findMany();
    console.log(`✅ Business table exists (${businesses.length} rows)`);

    console.log("\n🔄 Checking users table...");
    const users = await prisma.user.findMany({ take: 5 });
    console.log(`✅ Users table accessible (${users.length} sample rows)`);

    console.log("\n🔄 Checking vertical types...");
    const verticalTypes = await prisma.$queryRaw`
      SELECT enumlabel FROM pg_enum 
      WHERE enumtypid = 'vertical_type'::regtype;
    `;
    console.log(
      "✅ Vertical types:",
      verticalTypes.map((v) => v.enumlabel).join(", "),
    );

    console.log("\n🔄 Checking RLS policies...");
    const rlsPolicies = await prisma.$queryRaw`
      SELECT policyname, tablename 
      FROM pg_policies 
      LIMIT 5;
    `;
    console.log("✅ RLS policies found:", rlsPolicies.length);

    console.log("\n🎉 All checks passed! Database is ready.");
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();

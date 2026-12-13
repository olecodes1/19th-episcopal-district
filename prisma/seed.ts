/**
 * Database seed — run with:
 *   npx prisma db seed
 *
 * BetterAuth (Neon Managed Auth) owns user accounts. Users are created
 * through the sign-in UI at /auth/sign-in, not in this seed.
 *
 * After creating your first user via the UI, grant them superadmin by
 * inserting a row into app_users:
 *
 *   INSERT INTO app_users (id, role)
 *   VALUES ('<betterauth-user-uuid>', 'superadmin');
 *
 * Or use Neon's SQL editor in the console.
 *
 * This seed only sets up the base reference data the app needs to function.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // ── 1. Episcopal District ─────────────────────────────────────────────
  await prisma.episcopalDistrict.upsert({
    where: { districtId: 19 },
    update: {},
    create: { districtId: 19, districtName: "19th Episcopal District" },
  });
  console.log("✔  Episcopal District");

  // ── 2. Sample conference so the members form has something to pick ────
  const existing = await prisma.conference.findFirst({
    where: { conferenceName: "Sample Conference" },
  });
  if (!existing) {
    await prisma.conference.create({
      data: { conferenceName: "Sample Conference" },
    });
    console.log("✔  Sample Conference");
  } else {
    console.log("⏭   Sample Conference already exists");
  }

  console.log(
    "\n📋  Next step: sign up at /auth/sign-in, then run the SQL above to grant superadmin."
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

import { lstatSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Reject other URLs before importing a database client or opening a connection. */
export function securityFixtureDatabaseUrl(value) {
  if (typeof value !== "string" || !/^file:\/tmp\/sunshine-security-verify\.[A-Za-z0-9_-]+\/security\.db$/.test(value)) {
    throw new Error("An isolated /tmp/sunshine-security-verify.<id>/security.db fixture is required.");
  }
  const databasePath = value.slice("file:".length);
  const directory = path.dirname(databasePath);
  const directoryStat = lstatSync(directory);
  const physicalDirectory = path.join(realpathSync("/tmp"), path.basename(directory));
  if (directoryStat.isSymbolicLink() || !directoryStat.isDirectory() || realpathSync(directory) !== physicalDirectory) {
    throw new Error("Refusing a symlinked or unexpected fixture directory.");
  }
  const databaseStat = lstatSync(databasePath);
  if (databaseStat.isSymbolicLink() || !databaseStat.isFile() || databaseStat.nlink !== 1 || realpathSync(databasePath) !== path.join(physicalDirectory, "security.db")) {
    throw new Error("Refusing a linked or unexpected fixture database; migrate an isolated database first.");
  }
  return value;
}

export async function prepareSecurityFixture() {
  const databaseUrl = securityFixtureDatabaseUrl(process.env.DATABASE_URL);
  const [{ PrismaClient }, { default: bcrypt }] = await Promise.all([import("@prisma/client"), import("bcryptjs")]);
  // Pin the already-validated URL explicitly; never fall back to schema/.env data.
  const prisma = new PrismaClient({ datasourceUrl: databaseUrl, log: [], errorFormat: "minimal" });
  try {
    const email = "security-fixture@invalid.test";
    if (await prisma.user.count({ where: { email: { not: email } } })) {
      throw new Error("Refusing a fixture containing other user accounts.");
    }
    const passwordHash = await bcrypt.hash("SyntheticLocalOnly-2026!", 10);
    await prisma.user.upsert({
      where: { email },
      update: { passwordHash, name: "합성 보안 관리자", role: "ADMIN" },
      create: { email, passwordHash, name: "합성 보안 관리자", role: "ADMIN" },
      select: { id: true },
    });
    await prisma.chatLog.upsert({
      where: { id: "security-fixture-kst-chat" },
      update: {},
      create: {
        id: "security-fixture-kst-chat",
        sessionId: "security-fixture-kst-session",
        locale: "ko",
        question: "합성 시간 테스트",
        answer: "운영 데이터가 아닌 보안 검증용 합성 대화입니다.",
        status: "ok",
        model: "security-fixture",
        createdAt: new Date("2026-12-18T06:52:26.000Z"),
      },
      select: { id: true },
    });
  } finally {
    await prisma.$disconnect();
  }
}

async function runCli() {
  try {
    if (process.argv.length !== 2) throw new Error("No fixture target arguments are accepted.");
    await prepareSecurityFixture();
    console.log("Isolated synthetic security fixture ready: ADMIN account and KST chat log.");
  } catch {
    // Do not print URLs, credentials, hashes, or database/Prisma error payloads.
    console.error("Synthetic security fixture preparation failed; only a migrated isolated fixture database is permitted.");
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void runCli();
}

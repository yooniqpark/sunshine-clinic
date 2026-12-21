import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// This clinic deliberately grants console access to current ADMIN users only.
// Pin both the package and the upstream source; an upgrade needs a reviewed patch.
export const CORE_PACKAGE = "@yooniqpark/clinic-core";
export const SUPPORTED_CORE_VERSION = "0.2.4";
export const HARDENING_MARKER = "// BEGIN clinic-only ADMIN auth hardening v1";
const ORIGINAL_AUTH_SHA256 = "c02652fdfe56ac6bc74f28044c2f348c7fdc6e1f88759e88d1cc043312b1633b";

const sessionHelper = `
${HARDENING_MARKER}
type ClinicAdminSessionUser = {
  id: string;
  email: string;
  name: string | null;
  role: "ADMIN";
};

function setClinicAdminSessionUser<T extends { user?: unknown }>(
  session: T,
  user: ClinicAdminSessionUser | undefined
): T {
  // Keep an own undefined property: Auth.js server auth() merges a token user
  // before spreading this session. Deleting user would restore that fallback.
  const optionalUserSession: { user?: unknown } = session;
  optionalUserSession.user = user;
  return session;
}
// END clinic-only ADMIN auth hardening v1
`;

const originalSessionCallback = `    session({ session, token }) {
      if (session.user) {
        (session.user as { role?: string; id?: string }).role =
          (token.role as string | undefined) ?? "EDITOR";
        (session.user as { role?: string; id?: string }).id = token.uid as
          | string
          | undefined;
      }
      return session;
    },`;

const hardenedSessionCallback = `    async session({ session, token }) {
      const deny = () => {
        token.role = undefined;
        return setClinicAdminSessionUser(session, undefined);
      };
      if (typeof token.uid !== "string" || !token.uid) return deny();

      try {
        const user = await prisma.user.findUnique({
          where: { id: token.uid },
          select: { id: true, email: true, name: true, role: true },
        });
        if (!user || user.role !== "ADMIN") return deny();

        token.role = user.role;
        return setClinicAdminSessionUser(session, {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        });
      } catch {
        // A missing user, revoked role, or unavailable database cannot authorize.
        return deny();
      }
    },`;

const patches = [
  {
    label: "session helper",
    before: 'import { prisma } from "./lib/prisma";\n',
    after: 'import { prisma } from "./lib/prisma";\n' + sessionHelper,
  },
  {
    label: "credentials ADMIN check",
    before: "        if (!user) return null;\n",
    after: '        if (!user || user.role !== "ADMIN") return null;\n',
  },
  {
    label: "current database session check",
    before: originalSessionCallback,
    after: hardenedSessionCallback,
  },
];

function replaceOnce(source, before, after, label) {
  const start = source.indexOf(before);
  if (start < 0 || source.indexOf(before, start + before.length) >= 0) {
    throw new Error(`Unsupported Core auth source: ${label} anchor mismatch.`);
  }
  return source.slice(0, start) + after + source.slice(start + before.length);
}

function verifyOriginalSource(source) {
  const digest = createHash("sha256").update(source).digest("hex");
  if (digest !== ORIGINAL_AUTH_SHA256) {
    throw new Error("Unsupported Core auth source: reviewed 0.2.4 source required.");
  }
}

/** Pure transformation, also used by the regression tests. No files are touched. */
export function hardenCoreAuthSource(source, manifest) {
  if (manifest?.name !== CORE_PACKAGE || manifest?.version !== SUPPORTED_CORE_VERSION) {
    throw new Error("Unsupported Core package: exact @yooniqpark/clinic-core 0.2.4 required.");
  }
  if (typeof source !== "string") {
    throw new Error("Unsupported Core auth source: text required.");
  }

  if (source.includes(HARDENING_MARKER)) {
    // Do not trust a marker alone: reverse every exact patch, then verify the
    // complete upstream source. A partial or modified patch fails installation.
    let original = source;
    for (const patch of [...patches].reverse()) {
      original = replaceOnce(original, patch.after, patch.before, patch.label);
    }
    verifyOriginalSource(original);
    return source;
  }

  verifyOriginalSource(source);
  let hardened = source;
  for (const patch of patches) {
    hardened = replaceOnce(hardened, patch.before, patch.after, patch.label);
  }
  return hardened;
}

function optionalLstat(target) {
  try {
    return lstatSync(target);
  } catch (error) {
    if (error?.code === "ENOENT") return undefined;
    throw error;
  }
}

/** Invalidate only the generated cache inside a physically validated repo tree. */
export function invalidateNextBuildCache(repositoryRoot) {
  const physicalRoot = realpathSync(repositoryRoot);
  const nextDirectory = path.join(physicalRoot, ".next");
  const nextStat = optionalLstat(nextDirectory);
  if (!nextStat) return false;
  if (nextStat.isSymbolicLink() || !nextStat.isDirectory() || realpathSync(nextDirectory) !== nextDirectory) {
    throw new Error("Refusing an unexpected or symlinked .next directory.");
  }

  const cacheDirectory = path.join(nextDirectory, "cache");
  const cacheStat = optionalLstat(cacheDirectory);
  if (!cacheStat) return false;
  if (cacheStat.isSymbolicLink() || !cacheStat.isDirectory() || realpathSync(cacheDirectory) !== cacheDirectory) {
    throw new Error("Refusing an unexpected or symlinked .next/cache directory.");
  }

  // Webpack can otherwise reuse unpatched node_modules as an immutable package.
  // Invalidate on EVERY invocation, including an already-patched installation.
  // This exact generated directory can be recreated by the next Next.js build.
  rmSync(cacheDirectory, { recursive: true });
  return true;
}

/** Only this script's own repository installation is eligible for modification. */
export function installCoreAuthHardening() {
  const repositoryRoot = realpathSync(fileURLToPath(new URL("../", import.meta.url)));
  const repositoryManifest = JSON.parse(readFileSync(path.join(repositoryRoot, "package.json"), "utf8"));
  if (repositoryManifest.dependencies?.[CORE_PACKAGE] !== SUPPORTED_CORE_VERSION) {
    throw new Error("Clinic dependency must pin @yooniqpark/clinic-core to 0.2.4.");
  }

  const nodeModulesPath = path.join(repositoryRoot, "node_modules");
  if (realpathSync(nodeModulesPath) !== nodeModulesPath) {
    throw new Error("Refusing to patch a shared or symlinked node_modules directory.");
  }
  const coreDirectory = path.join(nodeModulesPath, "@yooniqpark", "clinic-core");
  if (realpathSync(coreDirectory) !== coreDirectory) {
    throw new Error("Refusing to patch a shared or symlinked Core package.");
  }
  const authPath = path.join(coreDirectory, "auth.ts");
  if (realpathSync(authPath) !== authPath) {
    throw new Error("Refusing to patch a symlinked Core auth file.");
  }
  const manifestPath = path.join(coreDirectory, "package.json");
  if (realpathSync(manifestPath) !== manifestPath) {
    throw new Error("Refusing a symlinked Core manifest.");
  }

  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const source = readFileSync(authPath, "utf8");
  const hardened = hardenCoreAuthSource(source, manifest);
  const changed = hardened !== source;
  if (changed) writeFileSync(authPath, hardened, "utf8");
  if (invalidateNextBuildCache(repositoryRoot)) {
    console.log("Discarded generated repository .next/cache; the next build will regenerate it.");
  }
  return changed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 2) throw new Error("No target paths or CLI options are accepted.");
    const changed = installCoreAuthHardening();
    console.log(`Clinic Core ADMIN auth hardening ${changed ? "applied" : "verified"} (0.2.4).`);
  } catch (error) {
    console.error(`Clinic Core ADMIN auth hardening failed: ${error instanceof Error ? error.message : "unknown error"}`);
    process.exitCode = 1;
  }
}

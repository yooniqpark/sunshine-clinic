import assert from "node:assert/strict";
import { existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";
import ts from "typescript";
import { CORE_PACKAGE, HARDENING_MARKER, SUPPORTED_CORE_VERSION, hardenCoreAuthSource, invalidateNextBuildCache } from "./harden-core-auth.mjs";
import { securityFixtureDatabaseUrl } from "./prepare-security-fixture.mjs";

const coreRoot = new URL("../node_modules/@yooniqpark/clinic-core/", import.meta.url);
const coreManifest = JSON.parse(readFileSync(new URL("package.json", coreRoot), "utf8"));
const installedSource = readFileSync(new URL("auth.ts", coreRoot), "utf8");
const patchedSource = hardenCoreAuthSource(installedSource, coreManifest);
const serverAuthSource = readFileSync(new URL("../node_modules/next-auth/src/lib/index.ts", import.meta.url), "utf8");

const originalSource = `import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./lib/prisma";

export const { handlers, signIn, signOut, auth } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/admin/login" },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "아이디", type: "text" },
        password: { label: "비밀번호", type: "password" },
      },
      async authorize(credentials) {
        const email = String(credentials?.email ?? "").trim().toLowerCase();
        const password = String(credentials?.password ?? "");
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return null;

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name ?? undefined,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = (user as { role?: string }).role;
        token.uid = (user as { id?: string }).id;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        (session.user as { role?: string; id?: string }).role =
          (token.role as string | undefined) ?? "EDITOR";
        (session.user as { role?: string; id?: string }).id = token.uid as
          | string
          | undefined;
      }
      return session;
    },
    authorized({ auth, request }) {
      const url = request.nextUrl;
      const isAdmin = url.pathname.startsWith("/admin");
      const isLogin = url.pathname === "/admin/login";
      if (!isAdmin) return true;
      if (isLogin) return true;
      return !!auth?.user;
    },
  },
});
`;

type Token = Record<string, unknown>;
type SessionUser = { id?: string; email?: string | null; name?: string | null; role?: string; [key: string]: unknown };
type Session = { expires: string; user?: SessionUser; [key: string]: unknown };
type DatabaseUser = { id: string; email: string; name: string | null; role?: string; passwordHash: string };
type SessionArgs = { session: Session; token: Token };
type AuthOptions = {
  session: { strategy: string };
  pages: { signIn: string };
  providers: Array<{ authorize(credentials: Record<string, unknown>): Promise<SessionUser | null> }>;
  callbacks: {
    jwt(args: { token: Token; user?: SessionUser }): Token;
    session(args: SessionArgs): Promise<Session>;
    authorized(args: { auth: Session | null; request: { nextUrl: { pathname: string } } }): boolean;
  };
};

/** Execute the real TypeScript modules with explicit, non-networking imports. */
function executeModule(source: string, filename: string, imports: Record<string, unknown>): Record<string, unknown> {
  const compiled = ts.transpileModule(source, {
    fileName: filename,
    reportDiagnostics: true,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  const errors = compiled.diagnostics?.filter(diagnostic => diagnostic.category === ts.DiagnosticCategory.Error) ?? [];
  assert.equal(errors.length, 0, errors.map(error => ts.flattenDiagnosticMessageText(error.messageText, "\n")).join("\n"));
  const compiledModule = { exports: {} as Record<string, unknown> };
  const requireStub = (name: string) => {
    if (!Object.hasOwn(imports, name)) throw new Error(`Unexpected test module import: ${name}`);
    return imports[name];
  };
  const factory = new Script(`(function (exports, require, module) {\n${compiled.outputText}\n})`, { filename }).runInThisContext();
  factory(compiledModule.exports, requireStub, compiledModule);
  return compiledModule.exports;
}

const admin: DatabaseUser = {
  id: "test-admin-id",
  email: "admin@example.test",
  name: "Current Admin",
  role: "ADMIN",
  passwordHash: "synthetic-private-password-hash",
};
const expiry = "2030-01-01T00:00:00.000Z";
const staleSession = (): Session => ({ expires: expiry, user: { id: "stale-id", email: "stale@example.test", name: "Stale Name", role: "ADMIN" } });

function authHarness() {
  const state = {
    user: { ...admin } as DatabaseUser | null,
    databaseError: false,
    passwordMatches: true,
    token: { uid: admin.id, role: "ADMIN", email: "old@example.test" } as Token,
    lookups: [] as Array<Record<string, unknown>>,
    passwordChecks: [] as Array<[string, string]>,
  };
  let options: AuthOptions | undefined;
  const serverAuth = executeModule(serverAuthSource, "next-auth-server.ts", {
    "@auth/core": {
      createActionURL: () => new URL("http://localhost:3000/api/auth/session"),
      Auth: async (_request: Request, config: AuthOptions) => {
        const session = await config.callbacks.session({ session: staleSession(), token: state.token });
        return Response.json(session);
      },
    },
    "next/headers": { headers: async () => new Headers() },
    "next/server": { NextResponse: {} },
    "./env.js": { reqWithEnvURL: (request: Request) => request },
  });
  const { auth } = executeModule(patchedSource, "clinic-core-auth.ts", {
    "next-auth": (config: AuthOptions) => {
      options = config;
      return {
        handlers: {},
        signIn: () => undefined,
        signOut: () => undefined,
        auth: (serverAuth.initAuth as (config: AuthOptions) => () => Promise<Session>)(config),
      };
    },
    "next-auth/providers/credentials": (provider: unknown) => provider,
    bcryptjs: {
      compare: async (password: string, hash: string) => {
        state.passwordChecks.push([password, hash]);
        return state.passwordMatches;
      },
    },
    "./lib/prisma": {
      prisma: {
        user: {
          findUnique: async (query: Record<string, unknown>) => {
            state.lookups.push(query);
            if (state.databaseError) throw new Error("Synthetic database failure");
            return state.user && { ...state.user };
          },
        },
      },
    },
  });
  assert.ok(options, "The actual Core module must configure NextAuth");
  return { state, options, auth: auth as () => Promise<Session> };
}

test("maintained patch matches installed Core, is idempotent, and preserves auth configuration", () => {
  const priorSecret = process.env.AUTH_SECRET;
  assert.equal(coreManifest.name, CORE_PACKAGE);
  assert.equal(coreManifest.version, SUPPORTED_CORE_VERSION);
  assert.ok(installedSource.includes(HARDENING_MARKER), "Run the postinstall hardening before testing");
  assert.equal(hardenCoreAuthSource(originalSource, coreManifest), installedSource);
  assert.equal(patchedSource, installedSource);
  assert.equal(hardenCoreAuthSource(patchedSource, coreManifest), patchedSource);
  assert.equal(process.env.AUTH_SECRET, priorSecret);
  const { options } = authHarness();
  assert.deepEqual(options.session, { strategy: "jwt" });
  assert.deepEqual(options.pages, { signIn: "/admin/login" });
  const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(manifest.scripts.postinstall, "clinic-core sync && node scripts/harden-core-auth.mjs");
});

test("patch refuses other versions, unexpected source, and altered or partial markers", () => {
  for (const version of ["0.2.3", "0.2.5", undefined]) {
    assert.throws(() => hardenCoreAuthSource(originalSource, { ...coreManifest, version }), /Unsupported Core package/);
  }
  assert.throws(() => hardenCoreAuthSource(originalSource, { ...coreManifest, name: "another-package" }), /Unsupported Core package/);
  assert.throws(() => hardenCoreAuthSource(originalSource + "\n", coreManifest), /Unsupported Core auth source/);
  assert.throws(() => hardenCoreAuthSource(originalSource.replace("if (!user)", "if (false)"), coreManifest), /Unsupported Core auth source/);
  assert.throws(() => hardenCoreAuthSource(originalSource + HARDENING_MARKER, coreManifest), /anchor mismatch/);
  assert.throws(() => hardenCoreAuthSource(patchedSource.replace('user.role !== "ADMIN"', 'user.role !== "EDITOR"'), coreManifest), /anchor mismatch/);
});

test("credentials reject missing and non-ADMIN users before password comparison", async () => {
  for (const user of [null, { ...admin, role: "EDITOR" }, { ...admin, role: undefined }, { ...admin, role: "admin" }]) {
    const { state, options } = authHarness();
    state.user = user;
    assert.equal(await options.providers[0].authorize({ email: "admin@example.test", password: "synthetic-password" }), null);
    assert.equal(state.passwordChecks.length, 0);
  }
});

test("credentials preserve normalized ADMIN login and never expose a password hash", async () => {
  const { state, options } = authHarness();
  const result = await options.providers[0].authorize({ email: "  ADMIN@EXAMPLE.TEST  ", password: " synthetic-password " });
  assert.deepEqual(state.lookups, [{ where: { email: "admin@example.test" } }]);
  assert.deepEqual(state.passwordChecks, [[" synthetic-password ", admin.passwordHash]]);
  assert.deepEqual(result, { id: admin.id, email: admin.email, name: admin.name, role: "ADMIN" });
  assert.ok(!JSON.stringify(result).includes(admin.passwordHash));
  assert.equal(Object.hasOwn(result!, "passwordHash"), false);
});

test("incorrect passwords, empty credentials, and login database failures cannot authenticate", async () => {
  const { state, options } = authHarness();
  state.passwordMatches = false;
  assert.equal(await options.providers[0].authorize({ email: admin.email, password: "wrong-synthetic-password" }), null);
  state.lookups.length = 0;
  for (const credentials of [{}, { email: admin.email }, { password: "synthetic-password" }]) {
    assert.equal(await options.providers[0].authorize(credentials), null);
  }
  assert.equal(state.lookups.length, 0);
  state.databaseError = true;
  await assert.rejects(options.providers[0].authorize({ email: admin.email, password: "synthetic-password" }), /Synthetic database failure/);
});

test("session uses current database identity and role rather than stale JWT or input user", async () => {
  const { state, options } = authHarness();
  const token = { uid: admin.id, role: "EDITOR", email: "stale-token@example.test", passwordHash: "not-session-data" };
  const session = staleSession();
  session.user!.passwordHash = "not-session-data";
  const result = await options.callbacks.session({ session, token });
  assert.strictEqual(result, session);
  assert.deepEqual(state.lookups, [{ where: { id: admin.id }, select: { id: true, email: true, name: true, role: true } }]);
  assert.deepEqual(result, { expires: expiry, user: { id: admin.id, email: admin.email, name: admin.name, role: "ADMIN" } });
  assert.equal(token.role, "ADMIN");
  assert.doesNotMatch(JSON.stringify(result), /passwordHash|synthetic-private-password-hash|not-session-data/);
  assert.equal(state.passwordChecks.length, 0);
});

test("missing or malformed verified uid denies sessions without database lookup", async () => {
  for (const uid of [undefined, null, "", 42, {}, []]) {
    const { state, options } = authHarness();
    const token = { uid, role: "ADMIN" };
    const result = await options.callbacks.session({ session: staleSession(), token });
    assert.equal(result.user, undefined);
    assert.equal(Object.hasOwn(result, "user"), true, "An own undefined property must suppress Auth.js token fallback");
    assert.equal(token.role, undefined);
    assert.equal(state.lookups.length, 0);
  }
});

test("deleted and demoted users fail closed despite a previously ADMIN JWT", async () => {
  for (const user of [null, { ...admin, role: "EDITOR" }, { ...admin, role: undefined }]) {
    const { state, options } = authHarness();
    state.user = user;
    const token = { uid: admin.id, role: "ADMIN" };
    const result = await options.callbacks.session({ session: staleSession(), token });
    assert.equal(result.user, undefined);
    assert.equal(Object.hasOwn(result, "user"), true);
    assert.equal(token.role, undefined);
    assert.equal(options.callbacks.authorized({ auth: result, request: { nextUrl: { pathname: "/admin/events" } } }), false);
  }
});

test("session database errors fail closed without throwing or exposing database details", async () => {
  const { state, options } = authHarness();
  state.databaseError = true;
  const result = await options.callbacks.session({ session: staleSession(), token: state.token });
  assert.equal(result.user, undefined);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), { expires: expiry });
  assert.equal(state.token.role, undefined);
});

test("actual installed Auth.js server wrapper cannot restore a revoked JWT user", async () => {
  for (const failure of ["deleted", "demoted", "database-error", "missing-uid"]) {
    const { state, options, auth } = authHarness();
    if (failure === "deleted") state.user = null;
    if (failure === "demoted") state.user!.role = "EDITOR";
    if (failure === "database-error") state.databaseError = true;
    if (failure === "missing-uid") delete state.token.uid;
    const result = await auth();
    assert.equal(result.user, undefined, failure);
    assert.equal(!!result?.user, false, "Core Server Actions use !session?.user");
    assert.equal(options.callbacks.authorized({ auth: result, request: { nextUrl: { pathname: "/admin/events" } } }), false);
  }
});

test("actual installed Auth.js server wrapper preserves valid ADMIN sessions and JWT identities", async () => {
  const { state, options, auth } = authHarness();
  const result = await auth();
  assert.deepEqual(result, { expires: expiry, user: { id: admin.id, email: admin.email, name: admin.name, role: "ADMIN" } });
  assert.equal(options.callbacks.authorized({ auth: result, request: { nextUrl: { pathname: "/admin" } } }), true);
  assert.equal(options.callbacks.authorized({ auth: null, request: { nextUrl: { pathname: "/admin/login" } } }), true);
  const token = options.callbacks.jwt({ token: {}, user: result.user });
  assert.deepEqual(token, { uid: admin.id, role: "ADMIN" });
  assert.equal(state.token.uid, admin.id);
});

test("installer is anchored to this repository and exposes no alternate patch target", () => {
  const source = readFileSync(new URL("./harden-core-auth.mjs", import.meta.url), "utf8");
  assert.match(source, /new URL\("\.\.\/", import\.meta\.url\)/);
  assert.match(source, /No target paths or CLI options are accepted/);
  assert.doesNotMatch(source, /process\.env|\.env\.local|process\.cwd/);
  assert.ok(fileURLToPath(coreRoot).includes("/node_modules/@yooniqpark/clinic-core/"));
});

test("every cache invalidation clears only generated cache, even with unchanged auth source", context => {
  const fixture = mkdtempSync(path.join(tmpdir(), "clinic-core-cache-test."));
  context.after(() => rmSync(fixture, { recursive: true, force: true }));
  const cache = path.join(fixture, ".next", "cache");
  const builtArtifact = path.join(fixture, ".next", "server", "preserved.js");
  mkdirSync(path.dirname(builtArtifact), { recursive: true });
  writeFileSync(builtArtifact, "preserve the existing build");
  assert.equal(hardenCoreAuthSource(patchedSource, coreManifest), patchedSource);
  for (let attempt = 0; attempt < 2; attempt++) {
    mkdirSync(path.join(cache, "webpack"), { recursive: true });
    writeFileSync(path.join(cache, "webpack", "stale.pack"), "unpatched immutable package cache");
    assert.equal(invalidateNextBuildCache(fixture), true);
    assert.equal(existsSync(cache), false);
    assert.equal(readFileSync(builtArtifact, "utf8"), "preserve the existing build");
  }
  assert.equal(invalidateNextBuildCache(fixture), false);
});

test("cache invalidation refuses symlinked parents and caches without touching their targets", context => {
  const fixture = mkdtempSync(path.join(tmpdir(), "clinic-core-cache-test."));
  const other = mkdtempSync(path.join(tmpdir(), "clinic-core-cache-target."));
  context.after(() => rmSync(fixture, { recursive: true, force: true }));
  context.after(() => rmSync(other, { recursive: true, force: true }));
  const next = path.join(fixture, ".next");
  const sentinel = path.join(other, "keep.txt");
  writeFileSync(sentinel, "never remove");
  symlinkSync(other, next, "dir");
  assert.throws(() => invalidateNextBuildCache(fixture), /symlinked \.next directory/);
  assert.equal(readFileSync(sentinel, "utf8"), "never remove");
  unlinkSync(next);
  mkdirSync(next);
  const cache = path.join(next, "cache");
  symlinkSync(other, cache, "dir");
  assert.throws(() => invalidateNextBuildCache(fixture), /symlinked \.next\/cache directory/);
  assert.equal(readFileSync(sentinel, "utf8"), "never remove");
  unlinkSync(cache);
  symlinkSync(path.join(other, "missing-target"), cache, "dir");
  assert.throws(() => invalidateNextBuildCache(fixture), /symlinked \.next\/cache directory/);
});

test("cache invalidation refuses regular files and accepts a repo without generated cache", context => {
  const fixture = mkdtempSync(path.join(tmpdir(), "clinic-core-cache-test."));
  context.after(() => rmSync(fixture, { recursive: true, force: true }));
  assert.equal(invalidateNextBuildCache(fixture), false);
  const next = path.join(fixture, ".next");
  writeFileSync(next, "not a generated directory");
  assert.throws(() => invalidateNextBuildCache(fixture), /unexpected or symlinked \.next directory/);
  unlinkSync(next);
  mkdirSync(next);
  writeFileSync(path.join(next, "cache"), "not a cache directory");
  assert.throws(() => invalidateNextBuildCache(fixture), /unexpected or symlinked \.next\/cache directory/);
});

test("security fixture refuses production URLs, traversal, URL options, and missing files", context => {
  for (const value of [undefined, "file:./production.db", "postgres://example.invalid/database", "file:/tmp/sunshine-security-verify.test/../../production.db", "file:/tmp/sunshine-security-verify.test/security.db?other=value"]) {
    assert.throws(() => securityFixtureDatabaseUrl(value), /isolated/);
  }
  const fixture = mkdtempSync("/tmp/sunshine-security-verify.");
  context.after(() => rmSync(fixture, { recursive: true, force: true }));
  const url = `file:${fixture}/security.db`;
  assert.throws(() => securityFixtureDatabaseUrl(url), /ENOENT/);
  writeFileSync(path.join(fixture, "security.db"), "synthetic fixture file");
  assert.equal(securityFixtureDatabaseUrl(url), url);
});

test("security fixture refuses symlinked and hard-linked database files", context => {
  const fixture = mkdtempSync("/tmp/sunshine-security-verify.");
  const other = mkdtempSync(path.join(tmpdir(), "clinic-core-fixture-target."));
  context.after(() => rmSync(fixture, { recursive: true, force: true }));
  context.after(() => rmSync(other, { recursive: true, force: true }));
  const database = path.join(fixture, "security.db");
  const target = path.join(other, "preserved.db");
  writeFileSync(target, "synthetic target, not production");
  symlinkSync(target, database);
  assert.throws(() => securityFixtureDatabaseUrl(`file:${database}`), /linked or unexpected fixture database/);
  unlinkSync(database);
  linkSync(target, database);
  assert.throws(() => securityFixtureDatabaseUrl(`file:${database}`), /linked or unexpected fixture database/);
  assert.equal(readFileSync(target, "utf8"), "synthetic target, not production");
});

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, symlinkSync, lstatSync, writeFileSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const installer = fileURLToPath(new URL("./install-nginx-security.py", import.meta.url));
const httpSource = fileURLToPath(new URL("../deployment/nginx-security.conf", import.meta.url));
const snippet = readFileSync(httpSource, "utf8");
const python = spawnSync("python3", ["-c", "import sys; print(sys.executable)"], { encoding: "utf8" });
assert.equal(python.status, 0, python.stderr);
const pythonBin = python.stdout.trim();

const redirects = `
server {
    listen 443 ssl;
    server_name www.mysunshineclinic.com;
    return 301 https://mysunshineclinic.com$request_uri;
}
server {
    listen 443 ssl;
    server_name 43-203-202-80.sslip.io;
    return 301 https://mysunshineclinic.com$request_uri;
}
server {
    listen 80 default_server;
    server_name _;
    return 301 https://mysunshineclinic.com$request_uri;
}
`;
const site = `# Braces in comments and quoted values must not confuse block matching: }
server {
    listen 443 ssl;
    server_name mysunshineclinic.com;
    ssl_certificate /etc/letsencrypt/live/mysunshineclinic.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/mysunshineclinic.com/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;
    error_page 502 /upstream-error.html;
    location ^~ /api/admin/blog {
        client_max_body_size 13m;
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_read_timeout 300s;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $http_x_real_ip;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        add_header X-Synthetic-Value "{ not a block }";
        add_header X-Synthetic-Closing "}";
    }
}
${redirects}`;

function fixture(source = site, existingSnippet) {
  const root = mkdtempSync(join(tmpdir(), "sunshine-nginx-security-"));
  const available = join(root, "sites-available");
  const enabled = join(root, "sites-enabled");
  const conf = join(root, "conf.d");
  for (const path of [available, enabled, conf]) mkdirSync(path);
  const target = join(available, "clinic");
  const link = join(enabled, "clinic");
  const destination = join(conf, "sunshine-security.conf");
  const log = join(root, "nginx-calls.jsonl");
  const backups = join(root, "backups");
  writeFileSync(target, source);
  chmodSync(target, 0o640);
  symlinkSync(target, link);
  if (existingSnippet !== undefined) writeFileSync(destination, existingSnippet);
  const fakeNginx = join(root, "nginx");
  writeFileSync(fakeNginx, `#!${pythonBin}
import json, os, pathlib, sys
with open(os.environ["NGINX_TEST_LOG"], "a") as log:
    log.write(json.dumps(sys.argv[1:]) + "\\n")
if sys.argv[1:] == ["-t"]:
    source = pathlib.Path(os.environ["NGINX_TEST_SNIPPET"]).read_text()
    if "INVALID_NGINX_DIRECTIVE" in source:
        print("synthetic nginx -t failure", file=sys.stderr)
        sys.exit(1)
elif sys.argv[1:] != ["-s", "reload"]:
    sys.exit(2)
`);
  chmodSync(fakeNginx, 0o755);
  return {
    root, target, link, destination, backups,
    run(extra = [], suppliedSource = httpSource) {
      return spawnSync(pythonBin, [installer, "--site", link,
        "--http-snippet", suppliedSource, "--http-destination", destination,
        "--backup-dir", backups, "--nginx", fakeNginx, ...extra], {
        encoding: "utf8",
        env: { ...process.env, NGINX_TEST_LOG: log, NGINX_TEST_SNIPPET: destination },
      });
    },
    calls: () => {
      try { return readFileSync(log, "utf8").trim().split("\n").map(JSON.parse); }
      catch (error) { if (error.code === "ENOENT") return []; throw error; }
    },
  };
}

test("shared HTTP zones account only normalized chat/credentials POST paths", () => {
  assert.match(snippet, /map "\$request_method:\$uri" \$sunshine_chat_rate_key/);
  assert.match(snippet, /~\^POST:\/api\/chat\/\?\$ \$binary_remote_addr;/);
  assert.match(snippet, /~\^POST:\/api\/auth\/callback\/credentials\/\?\$ \$binary_remote_addr;/);
  assert.equal((snippet.match(/default "";/g) ?? []).length, 2);
  assert.match(snippet, /zone=sunshine_chat:10m rate=10r\/m;/);
  assert.match(snippet, /zone=sunshine_login:10m rate=1r\/m;/);
  assert.match(snippet, /map \$uri \$sunshine_access_loggable/);
  assert.match(snippet, /"~\^\/staff-\[a-z0-9-\]\{24,80\}\/\?\$" 0;/);
  assert.doesNotMatch(snippet, /\$http_|\$proxy_add_x_forwarded_for|\$request_uri/);
});

test("edge 429 envelopes preserve generic chat errors and provide the absolute AuthJS login URL", () => {
  const responseMap = snippet.match(
    /map \$uri \$sunshine_rate_response \{\s*default '([^']+)';\s*(~\S+) '([^']+)';\s*\}/,
  );
  assert.ok(responseMap, "The response map must be keyed by normalized $uri");
  const [, genericJson, loginPattern, loginJson] = responseMap;
  const isLogin = new RegExp(loginPattern.slice(1));
  const responseFor = uri => JSON.parse(isLogin.test(uri) ? loginJson : genericJson);
  for (const uri of ["/api/auth/callback/credentials", "/api/auth/callback/credentials/"]) {
    const response = responseFor(uri);
    assert.deepEqual(response, {
      url: "https://mysunshineclinic.com/admin/login?error=too-many-attempts&retry=60&code=60",
      error: "too-many-attempts",
    });
    const url = new URL(response.url);
    assert.equal(url.origin, "https://mysunshineclinic.com");
    assert.equal(url.pathname, "/admin/login");
    assert.equal(url.searchParams.get("error"), "too-many-attempts");
    assert.equal(url.searchParams.get("retry"), "60");
    assert.equal(url.searchParams.get("code"), "60");
  }
  for (const uri of ["/api/chat", "/api/chat/", "/api/auth/callback/credentials-other", "/"]) {
    assert.deepEqual(responseFor(uri), { error: "Too many requests. Please wait." });
  }
});

test("installer preserves clinic routes, TLS, uploads, timeouts, redirects and the site symlink", () => {
  const state = fixture();
  const result = state.run();
  assert.equal(result.status, 0, result.stderr);
  assert.ok(lstatSync(state.link).isSymbolicLink());
  assert.equal(lstatSync(state.target).mode & 0o777, 0o640);
  const updated = readFileSync(state.target, "utf8");
  assert.ok(updated.endsWith(redirects));
  for (const preserved of ["location ^~ /api/admin/blog {", "client_max_body_size 13m;",
    "proxy_read_timeout 300s;", "ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;",
    "error_page 502 /upstream-error.html;"]) assert.ok(updated.includes(preserved));
  assert.equal((updated.match(/proxy_pass http:\/\/127\.0\.0\.1:3000;/g) ?? []).length, 2);
  assert.equal((updated.match(/proxy_set_header X-Forwarded-For \$remote_addr;/g) ?? []).length, 2);
  assert.equal((updated.match(/proxy_set_header X-Real-IP \$remote_addr;/g) ?? []).length, 2);
  assert.doesNotMatch(updated, /\$proxy_add_x_forwarded_for|\$http_x_real_ip/);
  assert.match(updated, /limit_req zone=sunshine_chat burst=9 nodelay;/);
  assert.match(updated, /limit_req zone=sunshine_login burst=4 nodelay;/);
  assert.match(updated, /limit_req_status 429;/);
  assert.match(updated, /limit_req_log_level warn;/);
  assert.match(updated, /access_log \/var\/log\/nginx\/access\.log combined if=\$sunshine_access_loggable;/);
  assert.match(updated, /add_header Retry-After 60 always;/);
  assert.match(updated, /add_header Cache-Control "no-store" always;/);
  assert.match(updated, /return 429 \$sunshine_rate_response;/);
  assert.equal(readFileSync(state.destination, "utf8"), snippet);
  assert.deepEqual(state.calls(), [["-t"]]);
  const backups = readdirSync(state.backups);
  assert.equal(backups.length, 1);
  assert.match(backups[0], /^clinic\.\d{8}T\d{6}\.\d+Z-\d+\.0\.bak$/);
  assert.equal(readFileSync(join(state.backups, backups[0]), "utf8"), site);
});

test("reinstallation is byte-identical and reload is explicit and follows nginx -t", () => {
  const state = fixture();
  assert.equal(state.run().status, 0);
  const installed = readFileSync(state.target, "utf8");
  const backupCount = readdirSync(state.backups).length;
  const repeated = state.run(["--reload"]);
  assert.equal(repeated.status, 0, repeated.stderr);
  assert.equal(readFileSync(state.target, "utf8"), installed);
  assert.equal(readdirSync(state.backups).length, backupCount);
  assert.equal((installed.match(/# BEGIN SUNSHINE SECURITY/g) ?? []).length, 1);
  assert.deepEqual(state.calls(), [["-t"], ["-t"], ["-s", "reload"]]);
});

test("missing or duplicate forwarded-IP directives become one trusted value per proxy context", () => {
  const source = site
    .replace("proxy_set_header X-Real-IP $remote_addr;", "")
    .replace("proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;",
      "proxy_set_header X-Forwarded-For $http_x_forwarded_for;\n        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;");
  const state = fixture(source);
  const result = state.run();
  assert.equal(result.status, 0, result.stderr);
  const updated = readFileSync(state.target, "utf8");
  assert.equal((updated.match(/proxy_set_header X-Forwarded-For \$remote_addr;/g) ?? []).length, 2);
  assert.equal((updated.match(/proxy_set_header X-Real-IP \$remote_addr;/g) ?? []).length, 2);
  assert.doesNotMatch(updated, /\$http_x_forwarded_for|\$proxy_add_x_forwarded_for|\$http_x_real_ip/);
  assert.equal(state.run().status, 0);
  assert.equal(readFileSync(state.target, "utf8"), updated);
});

test("a failed nginx -t restores the site and an existing HTTP snippet without reloading", () => {
  for (const previous of [undefined, "# Previous HTTP configuration\n"]) {
    const state = fixture(site, previous);
    const invalid = join(state.root, "invalid.conf");
    writeFileSync(invalid, "INVALID_NGINX_DIRECTIVE;\n");
    const result = state.run(["--reload"], invalid);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Restored changed files/);
    assert.equal(readFileSync(state.target, "utf8"), site);
    if (previous === undefined) {
      assert.throws(() => readFileSync(state.destination), { code: "ENOENT" });
    } else {
      assert.equal(readFileSync(state.destination, "utf8"), previous);
    }
    assert.deepEqual(state.calls(), [["-t"]]);
  }
});

test("ambiguous servers, conflicting limits/429 handlers and malformed blocks fail before writes", () => {
  for (const source of [site + site,
    site.replace("server_name mysunshineclinic.com;", "server_name other.example;"),
    site.replace("listen 443 ssl;", "listen 443 ssl; limit_req zone=custom;"),
    site.replace("error_page 502", "error_page 429 502"),
    site.replace("error_page 502", "access_log /var/log/clinic.log; error_page 502"),
    site.replace("proxy_read_timeout 300s;", "include proxy_params;"),
    site.slice(0, site.lastIndexOf("}")),
  ]) {
    const state = fixture(source);
    const result = state.run(["--reload"]);
    assert.notEqual(result.status, 0);
    assert.equal(readFileSync(state.target, "utf8"), source);
    assert.throws(() => readFileSync(state.destination), { code: "ENOENT" });
    assert.deepEqual(state.calls(), []);
  }
});

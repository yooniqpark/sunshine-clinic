import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { configureRuntimeSecurity } from './configure-runtime-security.mjs';

test('runtime setup preserves existing settings and generates server-only entry once', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'sunshine-runtime-test-'));
  try {
    const file = join(directory, '.env');
    await writeFile(file, '# Synthetic fixture\nQWEN_API_KEY=synthetic-fixture\nHOSTNAME=0.0.0.0\nTZ=UTC\n');
    await configureRuntimeSecurity(file);
    const first = await readFile(file, 'utf8');
    assert.match(first, /QWEN_API_KEY=synthetic-fixture/);
    assert.match(first, /ADMIN_ENTRY_PATH=\/staff-[a-f0-9]{32}\n/);
    assert.match(first, /ADMIN_GATE_SECRET=[A-Za-z0-9_-]{64}\n/);
    assert.match(first, /HOSTNAME=localhost\n/);
    assert.match(first, /NODE_OPTIONS=--dns-result-order=ipv4first\n/);
    assert.match(first, /TZ=Asia\/Seoul\n/);
    assert.equal((await stat(file)).mode & 0o777, 0o600);
    await configureRuntimeSecurity(file);
    assert.equal(await readFile(file, 'utf8'), first);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('invalid existing security settings fail without modifying the environment', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'sunshine-runtime-test-'));
  try {
    const file = join(directory, '.env');
    const before = 'ADMIN_ENTRY_PATH=/admin\nAUTH_SECRET=synthetic-existing-value\n';
    await writeFile(file, before);
    await assert.rejects(configureRuntimeSecurity(file), /Invalid administrator entry/);
    assert.equal(await readFile(file, 'utf8'), before);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('deployment explicitly starts Node on loopback in Korean time and installs edge limits', async () => {
  const source = await readFile(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');
  assert.equal([...source.matchAll(/HOSTNAME=localhost NODE_OPTIONS=--dns-result-order=ipv4first TZ=Asia\/Seoul pm2 start server\.js/g)].length, 2);
  assert.match(source, /HOSTNAME=localhost NODE_OPTIONS=--dns-result-order=ipv4first PORT=8097 node/);
  assert.match(source, /for path in \/ \/home \/en\/home \/ja\/home \/zh\/home \/journal; do/);
  assert.match(source, /configure-runtime-security\.mjs "\$HOME\/app\/\.env"/);
  assert.match(source, /install-nginx-security\.py/);
  assert.match(source, /--http-snippet deployment\/nginx-security\.conf --reload/);
});

test('runtime setup never overwrites unreviewed Node options', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'sunshine-runtime-test-'));
  try {
    const file = join(directory, '.env');
    const before = 'NODE_OPTIONS=--max-old-space-size=1024\nAUTH_SECRET=synthetic-existing-value\n';
    await writeFile(file, before);
    await assert.rejects(configureRuntimeSecurity(file), /Existing Node options require manual review/);
    assert.equal(await readFile(file, 'utf8'), before);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

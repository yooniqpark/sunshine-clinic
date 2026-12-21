import { randomBytes } from 'node:crypto';
import { readFile, writeFile, rename, chmod, rm } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Run on the clinic server. Never print generated secrets or the entry URL in CI.
export async function configureRuntimeSecurity(file) {
  const envPath = resolve(file);
  let text = await readFile(envPath, 'utf8');
  const read = name => {
    const lines = text.split(/\r?\n/).filter(value => value.startsWith(`${name}=`));
    if (lines.length > 1) throw new Error('Duplicate administrator security setting; refusing ambiguous configuration');
    return lines[0]?.slice(name.length + 1).trim().replace(/^(["'])(.*)\1$/, '$2');
  };
  const set = (name, value) => {
    text = text.split(/\r?\n/).filter(line => !line.startsWith(`${name}=`)).join('\n').replace(/\n*$/, '\n') + `${name}=${value}\n`;
  };
  const path = read('ADMIN_ENTRY_PATH');
  const secret = read('ADMIN_GATE_SECRET');
  const nodeOptions = read('NODE_OPTIONS');
  if (path && !/^\/staff-[a-z0-9-]{24,80}$/.test(path)) throw new Error('Invalid administrator entry configuration; refusing to change it automatically');
  if (secret && (secret.length < 32 || secret.length > 256)) throw new Error('Invalid administrator gate secret; refusing automatic rotation');
  if (nodeOptions && nodeOptions !== '--dns-result-order=ipv4first') throw new Error('Existing Node options require manual review; refusing to overwrite them');
  if (!path) set('ADMIN_ENTRY_PATH', `/staff-${randomBytes(16).toString('hex')}`);
  if (!secret) set('ADMIN_GATE_SECRET', randomBytes(48).toString('base64url'));
  // NextURL normalizes 127.0.0.1 to localhost. Using the same hostname for
  // the server avoids treating locale rewrites as external HTTPS requests.
  // IPv4-first resolution keeps this strictly on nginx's 127.0.0.1 upstream.
  set('HOSTNAME', 'localhost');
  set('NODE_OPTIONS', '--dns-result-order=ipv4first');
  set('TZ', 'Asia/Seoul');
  const temporary = `${dirname(envPath)}/.runtime-security-${randomBytes(8).toString('hex')}`;
  await writeFile(temporary, text, { mode: 0o600, flag: 'wx' });
  try {
    await rename(temporary, envPath);
    await chmod(envPath, 0o600);
  } finally { await rm(temporary, { force: true }); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error('A server-owned environment file path is required');
  await configureRuntimeSecurity(process.argv[2]);
  console.log('Administrator gate, loopback binding and Asia/Seoul timezone configured. Values omitted.');
}

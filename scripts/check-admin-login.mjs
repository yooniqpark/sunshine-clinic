import assert from 'node:assert/strict';

// Exercise the real built app without consuming production login attempts.
const origin = process.env.LOGIN_TEST_ORIGIN || 'http://127.0.0.1:8097';
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname), 'Local test server required');
const entryPath = process.env.ADMIN_ENTRY_PATH;
assert.ok(entryPath && /^\/staff-[a-z0-9-]{24,80}$/.test(entryPath), 'Local server ADMIN_ENTRY_PATH configuration required');
const cookies = new Map();
function collectCookies(response) {
  for (const header of response.headers.getSetCookie()) {
    const pair = header.split(';', 1)[0];
    const separator = pair.indexOf('=');
    if (separator > 0) cookies.set(pair.slice(0, separator), pair.slice(separator + 1));
  }
}
const cookieHeader = () => [...cookies].map(([name, value]) => `${name}=${value}`).join('; ');
const entryResponse = await fetch(`${origin}${entryPath}`, { redirect: 'manual' });
assert.equal(entryResponse.status, 303, 'Private entry should redirect to the existing login page');
assert.equal(new URL(entryResponse.headers.get('location'), origin).pathname, '/admin/login');
collectCookies(entryResponse);
assert.ok(cookies.has('sunshine-admin-entry'), 'Private entry must issue its gate cookie');

const csrfResponse = await fetch(`${origin}/api/auth/csrf`, { headers: { cookie: cookieHeader() } });
assert.equal(csrfResponse.status, 200);
const { csrfToken } = await csrfResponse.json();
assert.ok(typeof csrfToken === 'string' && csrfToken.length > 0, 'CSRF token required');
collectCookies(csrfResponse);

// Use one valid trusted-edge identity. Rotating an untrusted XFF value must not
// refill either Core's proxy bucket or the route-level defense-in-depth bucket.
let attemptNumber = 0;
const attempt = async (json = true) => {
  const response = await fetch(`${origin}/api/auth/callback/credentials`, {
    method: 'POST',
    redirect: 'manual',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      'x-real-ip': '198.51.100.44',
      'x-forwarded-for': `203.0.113.${++attemptNumber}`,
      cookie: cookieHeader(),
      ...(json ? { 'x-auth-return-redirect': '1' } : {}),
    },
    body: new URLSearchParams({
      email: 'nonexistent-regression-user@invalid.test',
      password: 'invalid-regression-password',
      csrfToken,
      callbackUrl: `${origin}/admin/blog`,
    }),
  });
  collectCookies(response);
  return response;
};

for (let i = 0; i < 5; i++) {
  const response = await attempt();
  assert.equal(response.status, 200);
  const { url } = await response.json();
  assert.equal(new URL(url).searchParams.get('error'), 'CredentialsSignin');
}

const blocked = await attempt();
assert.equal(blocked.status, 429);
assert.match(blocked.headers.get('content-type') ?? '', /application\/json/);
assert.ok(Number(blocked.headers.get('retry-after')) > 0);
assert.equal(blocked.headers.get('cache-control'), 'no-store');
const { url } = await blocked.json();
const destination = new URL(url);
assert.equal(destination.searchParams.get('error'), 'too-many-attempts');
assert.equal(destination.searchParams.get('code'), blocked.headers.get('retry-after'));

const form = await attempt(false);
assert.equal(form.status, 307, 'Ordinary form redirects stay compatible');
assert.match(form.headers.get('location') ?? '', /too-many-attempts/);
assert.equal((await fetch(`${origin}/api/auth/csrf`)).status, 200);
console.log('Admin login: private entry, trusted-IP limits, invalid credentials, retry time, and form fallback passed');

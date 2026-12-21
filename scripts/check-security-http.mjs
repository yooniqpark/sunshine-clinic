import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';

const origin = process.env.SECURITY_TEST_ORIGIN || 'http://localhost:8097';
assert.ok(['localhost','127.0.0.1','[::1]'].includes(new URL(origin).hostname), 'Isolated localhost server only');
assert.ok((process.env.DATABASE_URL || '').startsWith('file:/tmp/sunshine-security-verify.'), 'Isolated synthetic database required');
const entry = process.env.ADMIN_ENTRY_PATH;
assert.ok(entry && /^\/staff-[a-z0-9-]{24,80}$/.test(entry));
const cookies = new Map();
const ip = '198.51.100.45';
const remember = response => {
  for (const cookie of response.headers.getSetCookie()) {
    const item = cookie.split(';',1)[0], split = item.indexOf('=');
    const name = item.slice(0,split), value = item.slice(split+1);
    if (!value || /max-age=0(?:;|$)/i.test(cookie)) cookies.delete(name);
    else cookies.set(name,value);
  }
};
const request = async (path, options = {}, authenticated = true) => {
  const headers = new Headers(options.headers);
  headers.set('x-real-ip',ip);
  if (authenticated) headers.set('cookie',[...cookies].map(([k,v])=>`${k}=${v}`).join('; '));
  const response = await fetch(origin+path,{...options,headers,redirect:'manual'});
  if (authenticated) remember(response);
  return response;
};
// Emulate TLS termination: locale rewrites must remain internal even though
// the standalone server receives plain HTTP over a loopback socket.
for (const path of ['/', '/home', '/en/home', '/ja/home', '/zh/home', '/journal']) {
  const response = await fetch(origin+path, {
    headers: { host: 'mysunshineclinic.com', 'x-forwarded-proto': 'https' },
    redirect: 'manual',
  });
  assert.equal(response.status, 200, `Public locale route behind TLS edge: ${path}`);
  await response.arrayBuffer();
}
for (const path of ['/admin','/admin/login','/admin/chats','/api/admin/blog']) {
  assert.equal((await request(path,{},false)).status,404,`Private route without entry: ${path}`);
}
assert.equal((await request('/api/auth/callback/credentials',{method:'POST'},false)).status,404);
const granted = await request(entry);
assert.equal(granted.status,303);
assert.ok(cookies.has('sunshine-admin-entry'));
assert.match(granted.headers.get('referrer-policy') || '',/no-referrer/);
assert.equal((await request('/admin/login')).status,200);
const csrf = await (await request('/api/auth/csrf')).json();
const login = await request('/api/auth/callback/credentials',{
  method:'POST',headers:{'content-type':'application/x-www-form-urlencoded','x-auth-return-redirect':'1'},
  body:new URLSearchParams({email:'security-fixture@invalid.test',password:'SyntheticLocalOnly-2026!',csrfToken:csrf.csrfToken,callbackUrl:origin+'/admin/chats'}),
});
assert.equal(login.status,200);
const loginResult = await login.json();
assert.ok(!new URL(loginResult.url).searchParams.has('error'),'Synthetic administrator login must succeed');
const chats = await request('/admin/chats');
assert.equal(chats.status,200);
const html = await chats.text();
assert.ok(html.includes('합성 시간 테스트'));
assert.ok(/(?:오후|PM)\s*3:52:26/.test(html) || /15:52:26/.test(html),'Core chat time must display KST');
assert.ok((await request('/api/admin/blog')).status===200);
const db = new PrismaClient();
try {
  await db.user.update({where:{email:'security-fixture@invalid.test'},data:{role:'EDITOR'}});
  assert.equal((await request('/api/admin/blog')).status,401,'Demotion must revoke privileged API access');
  assert.equal((await request('/admin/chats')).status,303,'Demoted session must leave private data');
  await db.user.update({where:{email:'security-fixture@invalid.test'},data:{role:'ADMIN'}});
  assert.equal((await request('/admin/chats')).status,200);
} finally { await db.$disconnect(); }
const signoutCsrf = await (await request('/api/auth/csrf')).json();
await request('/api/auth/signout',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded','x-auth-return-redirect':'1'},body:new URLSearchParams({csrfToken:signoutCsrf.csrfToken,callbackUrl:origin+'/admin/login'})});
const session = await (await request('/api/auth/session')).json();
assert.ok(!session?.user,'Logout must clear administrator authentication');
assert.equal((await request('/admin/login')).status,200,'Refreshed entry must permit re-login');
assert.equal((await request('/admin/chats')).status,303);

// Invalid payloads exercise live route limits without invoking an AI provider.
for(let i=0;i<10;i++) {
  assert.equal((await fetch(origin+'/api/chat',{method:'POST',headers:{'content-type':'application/json','x-real-ip':'198.51.100.46','x-forwarded-for':`203.0.113.${i+1}`},body:'{}'})).status,400);
}
const chatBlocked = await fetch(origin+'/api/chat',{method:'POST',headers:{'content-type':'application/json','x-real-ip':'198.51.100.46','x-forwarded-for':'192.0.2.2'},body:'{}'});
assert.equal(chatBlocked.status,429);
assert.ok(Number(chatBlocked.headers.get('retry-after'))>0);
console.log('Isolated HTTP security passed: entry/auth/KST/current-role revocation/logout/chat429; no AI calls.');

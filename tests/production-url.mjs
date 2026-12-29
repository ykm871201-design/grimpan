// Verify the public Next.js client configuration. No keys, cookies or user data.
import { readFileSync } from 'node:fs';
const expected = readFileSync('CLAUDE.md', 'utf8').match(/프로젝트: .([a-z]{20})./)[1];
const base = new URL('https://grimpan.vercel.app');
const hosts = new Set(), assets = new Set();
for (const page of ['/', '/teacher/signup', '/join']) {
  const response = await fetch(new URL(page, base), { redirect: 'error',signal:AbortSignal.timeout(15000) });
  if (!response.ok) throw Error('Page status ' + response.status);
  const html = await response.text();
  for (const m of html.matchAll(/<script[^>]*\bsrc="([^"]+)"/gi)) {
    const u = new URL(m[1].replaceAll('&amp;', '&'),base);
    if (u.origin===base.origin && u.pathname.startsWith('/_next/static/') && u.pathname.endsWith('.js')) assets.add(u.href);
  }
}
console.log('Production JS files:',assets.size);
const queue = [...assets];
async function verify() {
  while(queue.length) {
    const r = await fetch(queue.pop(),{redirect:'error',signal:AbortSignal.timeout(20000)});
    if(!r.ok) throw Error('Asset status '+r.status);
    const js = await r.text();
    for(const m of js.matchAll(/https:\/\/([a-z0-9]{20})\.supabase\.co\b/gi)) hosts.add(m[1]);
  }
}
await Promise.all(Array.from({length:4}, verify));
console.log('Supabase project count:',hosts.size);
console.log('Current production endpoint matches documented project:',hosts.has(expected));
for (const ref of hosts) console.log('Project suffix:',ref.slice(-6));
if(!hosts.size) process.exitCode=1;

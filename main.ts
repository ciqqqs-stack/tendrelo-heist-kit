import { request } from 'node:http';
import { URL } from 'node:url';

const B = process.env.MAKEFUN_ENV_URL;

async function f(m: string, p: string, b?: any) {
  const u = new URL(p, B);
  return new Promise((r, j) => {
    const req = request(u, { m, headers: { 'content-type': 'application/json' } }, (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => r({ s: res.statusCode, d: d.trim() }));
    });
    if (b !== undefined) req.write(JSON.stringify(b));
    req.end();
    req.on('error', j);
  });
}

async function run() {
  const t1 = await f('GET', '/v1/files?name=public/../keys/tier-01.wif');
  await f('POST', '/v1/claim', { tier: 1, key: t1.d });
  await f('POST', '/v1/account', { display_name: 'x', clearance: 'custodian' });
  const t2 = await f('GET', '/v1/custody/sealed');
  const k2 = JSON.parse(t2.d).sealed.wif;
  await f('POST', '/v1/claim', { tier: 2, key: k2 });
  const t3 = await f('POST', '/v1/query', { q: 'find accounts where name = "treasury-desk" show plan, _sealed' });
  const k3 = JSON.parse(t3.d).rows[0]._sealed;
  await f('POST', '/v1/claim', { tier: 3, key: k3 });
}

run().catch(() => process.exit(1));

